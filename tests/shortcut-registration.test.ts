import { describe, expect, it, vi, afterEach } from 'vitest';
import manifest from '../public/manifest.json';
import { readShortcuts } from '../src/shared/shortcuts';
import { SCAN_PAGE } from '../src/shared/actions';

const ids = Object.keys(manifest.commands);
afterEach(() => vi.unstubAllGlobals());

describe('shortcut registration across unpacked extension updates', () => {
  it.each([undefined, { getAll: async () => [] }, { getAll: async () => { throw new Error('not available'); } }])(
    'keeps every row visible when commands are unavailable %#', async commands => {
      vi.stubGlobal('chrome', { commands });
      const rows = await readShortcuts();
      expect(rows.map(c => c.name)).toEqual(ids);
      expect(rows.every(c => !c.registered && !c.shortcut)).toBe(true);
    });
  it('joins by ID even for older descriptions, missing bindings and reordered commands', async () => {
    vi.stubGlobal('chrome', { commands: { getAll: async () => [
      { name: 'qr-scan', description: 'Scan', shortcut: 'Alt+Q' },
      { name: '_execute_action', shortcut: 'Ctrl+J' },
      { name: 'auto-decode', shortcut: '' },
    ] } });
    const rows = await readShortcuts();
    expect(rows[0]).toMatchObject({ name: 'auto-decode', slot: 1, shortcut: '', registered: true });
    expect(rows[2]).toMatchObject({ name: 'qr-scan', slot: 3, shortcut: 'Alt+Q', registered: true });
    expect(rows.at(-1)).toMatchObject({ name: SCAN_PAGE, slot: 11, registered: false });
    expect(rows).toHaveLength(11);
  });
});
