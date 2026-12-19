import { describe, expect, it } from 'vitest';
import { buildMenus } from '../src/background/context-menu';
import { actions, resolveAction, SCAN_PAGE } from '../src/shared/actions';
import { MENU_TEXT as T, MENU_IMAGE as I } from '../src/shared/constants';
import { BUILTIN_SCRIPTS } from '../src/plugins/builtin-scripts';
import manifest from '../public/manifest.json';

describe('menu preferences', () => {
  it('keeps page decoding exclusive to shortcuts', () => {
    expect(actions.some(a => a.id === SCAN_PAGE)).toBe(false);
    expect(resolveAction(SCAN_PAGE)).toBe(SCAN_PAGE);
  });
  it('omits empty roots and disabled scripts', () => {
    const hidden = actions.filter(a => a.context === 'selection').map(a => a.id);
    const menus = buildMenus(hidden, BUILTIN_SCRIPTS);
    expect(menus.some(item => item.id === T.ROOT || item.id === I.CUSTOM_GROUP)).toBe(false);
    expect(menus.some(item => item.id === I.ROOT)).toBe(true);
    expect(buildMenus(actions.map(a => a.id), BUILTIN_SCRIPTS)).toEqual([]);
    expect(buildMenus([], BUILTIN_SCRIPTS.map(s => ({ ...s, enabled: false }))).some(item => item.id === T.CUSTOM_GROUP)).toBe(false);
  });
  it('creates parents before children, with unique IDs', () => {
    const seen = new Set<string>();
    for (const menu of buildMenus([], BUILTIN_SCRIPTS)) {
      if (menu.parentId) expect(seen.has(String(menu.parentId))).toBe(true);
      expect(seen.has(menu.id!)).toBe(false);
      seen.add(menu.id!);
    }
  });
  it('hides an entire script group and avoids orphan separators', () => {
    const visible = [T.HEX_DECODE, T.TEXT_STATS] as string[];
    const hidden = actions.filter(a => !visible.includes(a.id)).map(a => a.id);
    const menus = buildMenus(hidden, BUILTIN_SCRIPTS);
    expect(menus.map(item => item.type || item.id)).toEqual([T.ROOT, T.TEXT_STATS, 'separator', T.HEX_DECODE]);
  });
});

describe('shortcut assignments', () => {
  it('preserves existing key defaults and allows overrides independently of menu state', () => {
    for (const command of Object.keys(manifest.commands)) expect(resolveAction(command)).toBe(command);
    expect(resolveAction(T.AUTO_DECODE, { [T.AUTO_DECODE]: SCAN_PAGE })).toBe(SCAN_PAGE);
    expect(resolveAction(I.QR_SCAN, { [I.QR_SCAN]: T.AI_CLEAN_LINK })).toBe(T.AI_CLEAN_LINK);
  });
  it('ignores disabled and unknown actions', () => {
    expect(resolveAction(T.AUTO_DECODE, { [T.AUTO_DECODE]: '' })).toBeUndefined();
    expect(resolveAction(T.AUTO_DECODE, { [T.AUTO_DECODE]: 'fake' })).toBeUndefined();
  });
});
