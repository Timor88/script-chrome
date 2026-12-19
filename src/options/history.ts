import { MSG } from '../shared/constants';
import { getHistory, HISTORY_KEY, type HistoryChange } from '../shared/history';

export function initHistory(notify: (text: string) => void) {
  const toggle = document.querySelector<HTMLInputElement>('#history-enabled')!;
  const clear = document.querySelector<HTMLButtonElement>('#clear-history')!;
  const list = document.querySelector('#history-list')!;
  const status = document.querySelector('#history-status')!;
  const template = document.querySelector<HTMLTemplateElement>('#history-entry')!;

  async function render() {
    const { enabledSince, entries } = await getHistory();
    toggle.checked = enabledSince !== null;
    toggle.disabled = false;
    clear.disabled = !entries.length;
    status.textContent = !toggle.checked ? '记录已关闭' : entries.length ? `已保存 ${entries.length} 条` : '暂无记录';
    list.replaceChildren(...entries.map(entry => {
      const row = template.content.cloneNode(true) as DocumentFragment;
      row.querySelector('strong')!.textContent = entry.title;
      const time = row.querySelector('time')!;
      const date = new Date(entry.createdAt);
      time.dateTime = date.toISOString();
      time.textContent = date.toLocaleString();
      row.querySelector('pre')!.textContent = entry.content;
      row.querySelector('.copy')!.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(entry.content);
          notify('已复制');
        } catch {
          notify('复制失败，请手动选择文本');
        }
      });
      row.querySelector('.remove')!.addEventListener('click', () => change({ action: 'remove', id: entry.id }));
      return row;
    }));
  }

  async function change(change: HistoryChange) {
    toggle.disabled = clear.disabled = true;
    try {
      const response = await chrome.runtime.sendMessage({ type: MSG.HISTORY_CHANGE, change });
      if (!response?.success) notify('无法更新记录');
    } catch {
      notify('无法更新记录，请刷新页面重试');
    } finally {
      await render();
    }
  }

  toggle.addEventListener('change', () => {
    if (!toggle.checked && list.childElementCount && !confirm('关闭后会删除全部处理记录，确定关闭？')) {
      toggle.checked = true;
      return;
    }
    void change({ action: 'enable', enabled: toggle.checked });
  });
  clear.addEventListener('click', () => {
    if (confirm('确定清空全部处理记录？')) void change({ action: 'clear' });
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[HISTORY_KEY]) void render();
  });
  void render();
}
