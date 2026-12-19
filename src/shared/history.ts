export const HISTORY_KEY = 'history';
export const HISTORY_LIMIT = 50;
export const HISTORY_MAX_LENGTH = 16_000;

export interface HistoryEntry {
  id: string;
  createdAt: number;
  title: string;
  content: string;
}

export interface HistoryState {
  enabledSince: number | null;
  entries: HistoryEntry[];
}

export type HistoryChange =
  | { action: 'enable'; enabled: boolean }
  | { action: 'clear' }
  | { action: 'remove'; id: string };

export async function getHistory(): Promise<HistoryState> {
  const data = await chrome.storage.local.get(HISTORY_KEY);
  return (data[HISTORY_KEY] as HistoryState | undefined) ?? { enabledSince: null, entries: [] };
}
