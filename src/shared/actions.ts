import { MENU_IMAGE as I, MENU_TEXT as T, OPEN_HISTORY } from './constants';

// Keep the original Chrome command ID so existing user bindings survive updates.
export const SCAN_PAGE = 'toggle-page-decode';
export const MENU_PREF = 'hiddenMenus';
export const SHORTCUT_PREF = 'shortcutActions';

type Context = 'selection' | 'image' | 'link' | 'page';
export type Action = { id: string; title: string; context: Context; group: string };
function group(context: Context, group: string, items: [string, string][]): Action[] {
  return items.map(([id, title]) => ({ id, title, context, group }));
}

export const actions = [
  ...group('selection', '常用工具', [
    [T.AUTO_DECODE, '自动识别解码'], [T.QR_GENERATE, '生成二维码'],
    [T.JSON_FORMAT, 'JSON 格式化'], [T.TEXT_STATS, '文本统计'],
  ]),
  ...group('selection', 'AI 处理', [[T.AI_DECODE, 'AI 解码'], [T.AI_CLEAN_LINK, 'AI 清洗链接']]),
  ...group('selection', '编解码', [
    [T.BASE64_ENCODE, 'Base64 编码'], [T.BASE64_DECODE, 'Base64 解码'],
    [T.HEX_ENCODE, 'Hex 编码'], [T.HEX_DECODE, 'Hex 解码'],
    [T.URL_ENCODE, 'URL 编码'], [T.URL_DECODE, 'URL 解码'],
    [T.HTML_ENCODE, 'HTML Entities 编码'], [T.HTML_DECODE, 'HTML Entities 解码'],
    [T.UNICODE_ENCODE, 'Unicode Escape 编码'], [T.UNICODE_DECODE, 'Unicode Escape 解码'],
    [T.BINARY_ENCODE, 'Binary 编码'], [T.BINARY_DECODE, 'Binary 解码'],
    [T.PUNYCODE_ENCODE, 'Punycode 编码'], [T.PUNYCODE_DECODE, 'Punycode 解码'],
    [T.ROT13, 'ROT13'], [T.JWT_DECODE, 'JWT Payload 解码'],
  ]),
  ...group('selection', '脚本', [[T.CUSTOM_GROUP, '自定义文本脚本']]),
  ...group('image', '图片', [
    [I.QR_SCAN, '识别二维码'], [I.OCR, 'OCR 识别'], [I.REVERSE_SEARCH, '以图搜图'],
    [I.CUSTOM_GROUP, '自定义图片脚本'],
  ]),
  ...group('link', '链接与网页', [['qr-link', '为链接生成二维码']]),
  ...group('page', '链接与网页', [['qr-page', '为当前网页生成二维码']]),
];

export const shortcutActions = [
  ...actions.filter(item => item.context === 'selection' && item.id !== T.CUSTOM_GROUP),
  { id: I.QR_SCAN, title: '扫描可见区域二维码' },
  { id: SCAN_PAGE, title: '识别本页编码文本' },
  { id: OPEN_HISTORY, title: '打开最近处理记录' },
];

export function resolveAction(command: string, bindings: Record<string, string> = {}) {
  const action = bindings[command] ?? command;
  return shortcutActions.some(item => item.id === action) ? action : undefined;
}
