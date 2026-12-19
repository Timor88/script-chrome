import { getHistory, HISTORY_KEY, HISTORY_LIMIT, HISTORY_MAX_LENGTH, type HistoryChange, type HistoryState } from '../shared/history';
import type { ShowResult } from '../shared/types';

// Keep read-modify-write operations ordered across tabs and the options page.
let pending = Promise.resolve();
function updateHistory(update: (state: HistoryState) => HistoryState | undefined) {
  const task = pending.then(async () => {
    const next = update(await getHistory());
    if (next) await chrome.storage.local.set({ [HISTORY_KEY]: next });
  });
  pending = task.catch(() => {});
  return task;
}

export function changeHistory(change: HistoryChange) {
  return updateHistory(state => {
    switch (change.action) {
      case 'enable':
        if ((state.enabledSince !== null) === change.enabled) return;
        return { enabledSince: change.enabled ? Date.now() : null, entries: [] };
      case 'clear':
        return { enabledSince: state.enabledSince === null ? null : Date.now(), entries: [] };
      case 'remove':
        return { ...state, entries: state.entries.filter(entry => entry.id !== change.id) };
    }
  });
}

export async function recordResult(result: ShowResult['payload'], startedAt: number, incognito: boolean) {
  const { title, content, format, error } = result;
  if (incognito || error || format !== 'text' || !content || content.length > HISTORY_MAX_LENGTH) return;
  await updateHistory(state => {
    if (state.enabledSince === null || startedAt < state.enabledSince) return;
    const entry = { id: crypto.randomUUID(), createdAt: Date.now(), title, content };
    return { ...state, entries: [entry, ...state.entries].slice(0, HISTORY_LIMIT) };
  });
}
