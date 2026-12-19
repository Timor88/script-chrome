import { actions, MENU_PREF } from '../shared/actions';
import { MENU_TEXT as T, MENU_IMAGE as I } from '../shared/constants';
import type { CustomScript } from '../shared/types';

type Menu = chrome.contextMenus.CreateProperties;

export function buildMenus(hidden: string[], scripts: CustomScript[]): Menu[] {
  const menus: Menu[] = [];
  const visible = actions.filter(item => !hidden.includes(item.id));
  for (const context of ['selection', 'image'] as const) {
    const text = context === 'selection';
    const parentId = text ? T.ROOT : I.ROOT;
    const scriptGroup = text ? T.CUSTOM_GROUP : I.CUSTOM_GROUP;
    const enabled = scripts.filter(s => s.enabled && s.type === (text ? 'text' : 'image'));
    const children = visible.filter(item => item.context === context && (item.id !== scriptGroup || enabled.length));
    if (!children.length) continue;
    menus.push({ id: parentId, title: 'Script Chrome', contexts: [context] });
    let previous = '';
    for (const { id, title, group } of children) {
      if (previous && group !== previous) {
        menus.push({ id: 'sep-' + id, parentId, type: 'separator', contexts: [context] });
      }
      previous = group;
      menus.push({ id, title, parentId, contexts: [context] });
      if (id === scriptGroup) {
        for (const script of enabled) {
          menus.push({ id: 'custom-' + script.id, parentId: id, title: script.name, contexts: [context] });
        }
      }
    }
  }
  for (const { context, id, title } of visible) {
    if (context === 'link' || context === 'page') menus.push({ id, title, contexts: [context] });
  }
  return menus;
}

let pending = Promise.resolve();
export function setupContextMenus() {
  const task = pending.then(async () => {
    const config = await chrome.storage.local.get([MENU_PREF, 'custom_scripts']);
    const menus = buildMenus((config[MENU_PREF] as string[]) ?? [], (config.custom_scripts as CustomScript[]) ?? []);
    await chrome.contextMenus.removeAll();
    for (const menu of menus) {
      await new Promise<void>((resolve, reject) => {
        chrome.contextMenus.create(menu, () => {
          const error = chrome.runtime.lastError;
          if (error) reject(new Error(error.message));
          else resolve();
        });
      });
    }
  });
  pending = task.catch(err => console.error('菜单更新失败', err));
  return task;
}
