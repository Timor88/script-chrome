import manifest from '../../public/manifest.json';

// Use the bundled list even when the browser still has the previous manifest in memory.
export function shortcutRows(registered: chrome.commands.Command[]) {
  const byId = new Map(registered.map(item => [item.name, item]));
  return Object.keys(manifest.commands).map((name, index) => ({
    name, slot: index + 1, registered: byId.has(name), shortcut: byId.get(name)?.shortcut ?? '',
  }));
}

export async function readShortcuts() {
  try {
    return shortcutRows(await chrome.commands?.getAll() ?? []);
  } catch {
    return shortcutRows([]);
  }
}
