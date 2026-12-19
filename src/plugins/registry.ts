// Plugin registry - manages custom scripts
import { storageGet, storageSet } from '../shared/storage';
import { validateScript } from './validator';
import type { CustomScript } from '../shared/types';

const STORAGE_KEY = 'custom_scripts';

export async function getScripts(): Promise<CustomScript[]> {
  return (await storageGet<CustomScript[]>(STORAGE_KEY)) || [];
}

export async function addScript(
  name: string,
  description: string,
  type: 'text' | 'image',
  code: string
): Promise<{ success: boolean; script?: CustomScript; errors?: string[] }> {
  const validation = validateScript(code);
  if (!validation.valid) {
    return { success: false, errors: validation.errors };
  }

  const script: CustomScript = {
    id: crypto.randomUUID(),
    name,
    description,
    type,
    code,
    enabled: true,
    createdAt: Date.now(),
  };

  const scripts = await getScripts();
  scripts.push(script);
  await storageSet(STORAGE_KEY, scripts);

  return { success: true, script };
}

export async function updateScript(
  id: string,
  updates: Partial<Pick<CustomScript, 'name' | 'description' | 'type' | 'code' | 'enabled'>>
): Promise<{ success: boolean; errors?: string[] }> {
  if (updates.code) {
    const validation = validateScript(updates.code);
    if (!validation.valid) {
      return { success: false, errors: validation.errors };
    }
  }

  const scripts = await getScripts();
  const idx = scripts.findIndex((s) => s.id === id);
  if (idx === -1) {
    return { success: false, errors: ['脚本不存在'] };
  }

  scripts[idx] = { ...scripts[idx], ...updates };
  await storageSet(STORAGE_KEY, scripts);

  return { success: true };
}

export async function deleteScript(id: string): Promise<boolean> {
  const scripts = await getScripts();
  const filtered = scripts.filter((s) => s.id !== id);
  if (filtered.length === scripts.length) {
    return false;
  }
  await storageSet(STORAGE_KEY, filtered);
  return true;
}

export async function toggleScript(id: string): Promise<boolean | null> {
  const scripts = await getScripts();
  const script = scripts.find((s) => s.id === id);
  if (!script) return null;
  script.enabled = !script.enabled;
  await storageSet(STORAGE_KEY, scripts);
  return script.enabled;
}
