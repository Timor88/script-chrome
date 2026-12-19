import './message-handler';
import { logger } from '../shared/logger';
import { MENU_PREF } from '../shared/actions';
import { setupContextMenus } from './context-menu';

// Only extension pages and the service worker need local history and configuration.
void chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });

logger.log('Background service worker loaded');

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes[MENU_PREF] || changes.custom_scripts) void setupContextMenus();
});
