import { initSettings } from './settings';
import { initHistory } from './history';
import type { CustomScript, ExtensionConfig } from '../shared/types';
import { storageGet, storageSet } from '../shared/storage';
import { validateScript } from '../plugins/validator';
import { BUILTIN_SCRIPTS } from '../plugins/builtin-scripts';

// Toast notification
function showToast(message: string, duration = 2000) {
  const toast = document.getElementById('toast')!;
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), duration);
}

// ========== API Config ==========
async function loadApiConfig() {
  const config = await storageGet<ExtensionConfig>('config');
  if (config) {
    (document.getElementById('ai-provider') as HTMLSelectElement).value = config.aiProvider;
    (document.getElementById('api-key') as HTMLInputElement).value = config.apiKey;
    (document.getElementById('openai-model') as HTMLInputElement).value = config.model;
    (document.getElementById('base-url') as HTMLInputElement).value = config.baseUrl;
  } else {
    // Set defaults
    (document.getElementById('base-url') as HTMLInputElement).value = 'https://api.openai.com/v1';
  }
}

document.getElementById('save-api-config')?.addEventListener('click', async () => {
  const config: ExtensionConfig = {
    aiProvider: (document.getElementById('ai-provider') as HTMLSelectElement).value as 'openai' | 'deepseek',
    apiKey: (document.getElementById('api-key') as HTMLInputElement).value,
    model: (document.getElementById('openai-model') as HTMLInputElement).value,
    baseUrl: (document.getElementById('base-url') as HTMLInputElement).value,
  };
  await storageSet('config', config);
  showToast('API 配置已保存');
});

// Update base URL when provider changes
document.getElementById('ai-provider')?.addEventListener('change', (e) => {
  const provider = (e.target as HTMLSelectElement).value;
  const baseUrlInput = document.getElementById('base-url') as HTMLInputElement;
  if (provider === 'openai') {
    baseUrlInput.value = 'https://api.openai.com/v1';
  } else {
    baseUrlInput.value = 'https://api.deepseek.com';
  }
});

// ========== Custom Scripts ==========
let editingScriptId: string | null = null;

async function loadScripts() {
  const scripts = await storageGet<CustomScript[]>('custom_scripts') || [];
  const list = document.getElementById('script-list')!;

  if (scripts.length === 0) {
    list.innerHTML = '<p class="muted text-center p-6">暂无自定义脚本</p>';
    return;
  }

  list.innerHTML = scripts.map((s) => `
    <div class="script-item" data-script-id="${escapeHtml(s.id)}">
      <div class="info">
        <div class="name">${escapeHtml(s.name)} ${s.enabled ? '' : '(已禁用)'}</div>
        <div class="desc">${escapeHtml(s.description)} · ${s.type === 'text' ? '文本' : '图片'}</div>
      </div>
      <div class="actions">
        <button class="btn btn-secondary" data-action="toggle">${s.enabled ? '禁用' : '启用'}</button>
        <button class="btn btn-secondary" data-action="edit">编辑</button>
        <button class="btn btn-danger" data-action="delete">删除</button>
      </div>
    </div>
  `).join('');
}

function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Event delegation for script list actions
document.getElementById('script-list')?.addEventListener('click', async (e) => {
  const target = e.target as HTMLElement;
  const action = target.getAttribute('data-action');
  if (!action) return;

  const item = target.closest('.script-item') as HTMLElement | null;
  if (!item) return;
  const scriptId = item.getAttribute('data-script-id');
  if (!scriptId) return;

  switch (action) {
    case 'toggle':
      await handleToggleScript(scriptId);
      break;
    case 'edit':
      editingScriptId = scriptId;
      openScriptModal(scriptId);
      break;
    case 'delete':
      await handleDeleteScript(scriptId);
      break;
  }
});

async function handleToggleScript(id: string) {
  const scripts = await storageGet<CustomScript[]>('custom_scripts') || [];
  const script = scripts.find((s) => s.id === id);
  if (script) {
    script.enabled = !script.enabled;
    await storageSet('custom_scripts', scripts);
    await loadScripts();
    showToast(script.enabled ? '脚本已启用' : '脚本已禁用');
  }
}

async function handleDeleteScript(id: string) {
  if (!confirm('确定删除此脚本？')) return;
  const scripts = await storageGet<CustomScript[]>('custom_scripts') || [];
  await storageSet('custom_scripts', scripts.filter((s) => s.id !== id));
  await loadScripts();
  showToast('脚本已删除');
}

function openScriptModal(scriptId?: string) {
  const modal = document.getElementById('script-modal')!;
  modal.classList.remove('hidden');

  if (scriptId) {
    // Editing
    storageGet<CustomScript[]>('custom_scripts').then((scripts) => {
      const script = scripts?.find((s) => s.id === scriptId);
      if (script) {
        (document.getElementById('modal-title') as HTMLElement).textContent = '编辑脚本';
        (document.getElementById('script-name') as HTMLInputElement).value = script.name;
        (document.getElementById('script-desc') as HTMLInputElement).value = script.description;
        (document.getElementById('script-type') as HTMLSelectElement).value = script.type;
        (document.getElementById('script-code') as HTMLTextAreaElement).value = script.code;
      }
    });
  } else {
    // New
    editingScriptId = null;
    (document.getElementById('modal-title') as HTMLElement).textContent = '新建脚本';
    (document.getElementById('script-name') as HTMLInputElement).value = '';
    (document.getElementById('script-desc') as HTMLInputElement).value = '';
    (document.getElementById('script-code') as HTMLTextAreaElement).value = `async function process(ctx) {
  // ctx.input - 选中的文本或图片URL
  // ctx.returnText(text) - 返回文本结果
  // ctx.returnImage(dataUrl, filename) - 返回图片结果

  const result = ctx.input;
  ctx.returnText(result);
}`;
  }
}

document.getElementById('add-script')?.addEventListener('click', () => openScriptModal());

document.getElementById('load-builtin-scripts')?.addEventListener('click', async () => {
  const existing = await storageGet<CustomScript[]>('custom_scripts') || [];
  const existingIds = new Set(existing.map((s) => s.id));
  const newScripts = BUILTIN_SCRIPTS.filter((s) => !existingIds.has(s.id));

  if (newScripts.length === 0) {
    showToast('所有内置脚本已存在');
    return;
  }

  const merged = [...existing, ...newScripts.map((s) => ({ ...s, id: crypto.randomUUID(), createdAt: Date.now() }))];
  await storageSet('custom_scripts', merged);
  await loadScripts();
  showToast(`已加载 ${newScripts.length} 个内置脚本`);
});

document.getElementById('cancel-script')?.addEventListener('click', () => {
  document.getElementById('script-modal')!.classList.add('hidden');
});

document.getElementById('save-script')?.addEventListener('click', async () => {
  const name = (document.getElementById('script-name') as HTMLInputElement).value.trim();
  const description = (document.getElementById('script-desc') as HTMLInputElement).value.trim();
  const type = (document.getElementById('script-type') as HTMLSelectElement).value as 'text' | 'image';
  const code = (document.getElementById('script-code') as HTMLTextAreaElement).value.trim();

  if (!name || !code) {
    showToast('请填写名称和代码');
    return;
  }

  // Validate script
  const validation = validateScript(code);
  if (!validation.valid) {
    showToast('脚本校验失败: ' + validation.errors.join(', '));
    return;
  }
  if (validation.warnings.length > 0) {
    if (!confirm('警告:\n' + validation.warnings.join('\n') + '\n\n是否继续保存？')) {
      return;
    }
  }

  const scripts = await storageGet<CustomScript[]>('custom_scripts') || [];

  if (editingScriptId) {
    const idx = scripts.findIndex((s) => s.id === editingScriptId);
    if (idx !== -1) {
      scripts[idx] = { ...scripts[idx], name, description, type, code };
    }
  } else {
    scripts.push({
      id: crypto.randomUUID(),
      name,
      description,
      type,
      code,
      enabled: true,
      createdAt: Date.now(),
    });
  }

  await storageSet('custom_scripts', scripts);
  document.getElementById('script-modal')!.classList.add('hidden');
  await loadScripts();
  showToast(editingScriptId ? '脚本已更新' : '脚本已创建');
});

// Import/Export
document.getElementById('import-scripts')?.addEventListener('click', () => {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.onchange = async () => {
    const file = input.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = JSON.parse(text) as CustomScript[];
      const existing = await storageGet<CustomScript[]>('custom_scripts') || [];
      const merged = [...existing, ...imported.map((s) => ({ ...s, id: crypto.randomUUID() }))];
      await storageSet('custom_scripts', merged);
      await loadScripts();
      showToast(`已导入 ${imported.length} 个脚本`);
    } catch (err) {
      showToast('导入失败: 无效的JSON文件');
    }
  };
  input.click();
});

document.getElementById('export-scripts')?.addEventListener('click', async () => {
  const scripts = await storageGet<CustomScript[]>('custom_scripts') || [];
  if (scripts.length === 0) {
    showToast('没有可导出的脚本');
    return;
  }
  const blob = new Blob([JSON.stringify(scripts, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'script-chrome-scripts.json';
  a.click();
  URL.revokeObjectURL(url);
  showToast('脚本已导出');
});

// ========== General Settings ==========
async function loadGeneralSettings() {
  const general = await storageGet<{ showLoading: boolean; autoCopy: boolean }>('general');
  if (general) {
    (document.getElementById('show-loading') as HTMLInputElement).checked = general.showLoading;
    (document.getElementById('auto-copy') as HTMLInputElement).checked = general.autoCopy;
  }
}

document.getElementById('save-general')?.addEventListener('click', async () => {
  await storageSet('general', {
    showLoading: (document.getElementById('show-loading') as HTMLInputElement).checked,
    autoCopy: (document.getElementById('auto-copy') as HTMLInputElement).checked,
  });
  showToast('通用设置已保存');
});

// ========== Init ==========
loadApiConfig();
loadScripts();
loadGeneralSettings();

initSettings(showToast);
initHistory(showToast);
