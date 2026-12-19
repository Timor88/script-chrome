import { readShortcuts } from './shortcuts';
import { useEffect, useState } from 'react';
import { resolveAction, SHORTCUT_PREF, SCAN_PAGE } from './actions';
import { storageGet } from './storage';

export function useDecodeShortcut() {
  const [shortcut, setShortcut] = useState('…');
  useEffect(() => {
    async function refresh() {
      const [commands, bindings] = await Promise.all([
        readShortcuts(),
        storageGet<Record<string, string>>(SHORTCUT_PREF),
      ]);
      const matching = commands.filter(c => resolveAction(c.name, bindings) === SCAN_PAGE);
      const shortcut = matching.find(c => c.shortcut)?.shortcut;
      setShortcut(shortcut || (matching.some(c => !c.registered) ? '需重载扩展' : '未绑定'));
    }
    const changed = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === 'local' && changes[SHORTCUT_PREF]) void refresh();
    };
    void refresh();
    window.addEventListener('focus', refresh);
    chrome.storage.onChanged.addListener(changed);
    return () => {
      window.removeEventListener('focus', refresh);
      chrome.storage.onChanged.removeListener(changed);
    };
  }, []);
  return shortcut;
}
