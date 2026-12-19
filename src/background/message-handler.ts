// Message handler - routes messages to processors
import { MSG, MENU_IMAGE, MENU_TEXT, OPEN_HISTORY } from '../shared/constants';
import { sendToTab } from '../shared/messaging';
import { logger } from '../shared/logger';
import { storageGet, storageSet } from '../shared/storage';
import { SCAN_PAGE, SHORTCUT_PREF, resolveAction } from '../shared/actions';
import { setupContextMenus } from './context-menu';
import { generateQR, scanQR } from '../processors/image/qr';
import { changeHistory, recordResult } from './history';
import { processText } from '../processors';
import { runCustomScript } from './script-runner';
import { reverseSearchImage } from '../processors/image/reverse-search';
import { BUILTIN_SCRIPTS } from '../plugins/builtin-scripts';
import type { CustomScript, GeneralSettings, ShowResult, QRSource } from '../shared/types';

// Setup context menus on install — also populate built-in scripts on first install
chrome.runtime.onInstalled.addListener(async (details) => {
  // On first install, populate built-in scripts
  if (details.reason === 'install') {
    const existing = await storageGet<CustomScript[]>('custom_scripts');
    if (!existing || existing.length === 0) {
      await storageSet('custom_scripts', BUILTIN_SCRIPTS);
      logger.log('Built-in scripts populated');
    }
  }
  await setupContextMenus();
  logger.log('Extension installed, context menus created');
});

// Also ensure context menus exist on browser startup
// (onInstalled does not fire on every browser launch)
chrome.runtime.onStartup.addListener(async () => {
  await setupContextMenus();
  logger.log('Browser started, context menus ensured');
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!tab?.id) return;
  const id = String(info.menuItemId);
  const text = id === 'qr-link' ? info.linkUrl : id === 'qr-page' ? info.pageUrl : info.selectionText;
  const action = id === 'qr-link' || id === 'qr-page' ? MENU_TEXT.QR_GENERATE : id;
  if (action === MENU_IMAGE.QR_SCAN && !info.srcUrl) return;
  void runAction(tab, action, text ?? '', info.srcUrl);
});

chrome.commands?.onCommand.addListener(async (command, tab) => {
  const action = resolveAction(command, await storageGet<Record<string, string>>(SHORTCUT_PREF));
  if (!action) return;
  if (action === OPEN_HISTORY) {
    await chrome.tabs.create({ url: chrome.runtime.getURL('src/options/index.html#history') });
    return;
  }
  const current = tab ?? (await chrome.tabs.query({ active: true, lastFocusedWindow: true }))[0];
  if (!current?.id) return;
  if (action === SCAN_PAGE) return scanPage(current.id);
  await runAction(current, action);
});

async function scanPage(tabId: number) {
  await sendToTab(tabId, { type: MSG.PAGE_SCAN })
    .catch(() => logger.warn('请刷新网页后重试'));
}

async function readTabQR(tab: chrome.tabs.Tab, srcUrl: string) {
  const source = await sendToTab<QRSource | null>(tab.id!, { type: MSG.QR_SOURCE, srcUrl });
  if (!source) throw new Error('无法读取该图片，请使用快捷键扫描网页可见区域');
  if (source.dataUrl) return scanQR(source.dataUrl);
  // Only capture the page that received the user gesture, before drawing any UI.
  const isActive = async () => (await chrome.tabs.query({ windowId: tab.windowId, active: true }))[0]?.id === tab.id;
  if (!await isActive()) throw new Error('请保持当前标签页可见');
  const capture = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
  if (!await isActive()) throw new Error('扫描期间已切换标签页');
  return scanQR(capture, source.crop);
}

// Both entry points use the same processing, error handling and history policy.
async function runAction(tab: chrome.tabs.Tab, menuItemId: string, selectionText?: string, srcUrl = '') {
  if (!tab.id) return;
  const startedAt = Date.now();
  try {
    if (selectionText === undefined && menuItemId !== MENU_IMAGE.QR_SCAN) {
      selectionText = await sendToTab<string>(tab.id, {
        type: MSG.GET_SELECTION,
        fallbackToUrl: menuItemId === MENU_TEXT.QR_GENERATE,
      });
      if (!selectionText?.trim()) throw new Error('请先在网页中选中文字');
    }
    selectionText ??= '';
    const general = await storageGet<GeneralSettings>('general');
    if (general?.showLoading !== false && menuItemId !== MENU_IMAGE.QR_SCAN) {
      await sendToTab(tab.id, { type: MSG.SHOW_LOADING }).catch(() => {});
    }
    let filename: string | undefined;
    let result: string;
    let title: string;
    let format: ShowResult['payload']['format'] = 'text';

    if (menuItemId === MENU_TEXT.QR_GENERATE) {
      title = '二维码';
      result = await generateQR(selectionText);
      format = 'image';
      filename = 'qrcode.png';
    } else if (menuItemId === MENU_IMAGE.QR_SCAN) {
      title = '二维码识别';
      result = await readTabQR(tab, srcUrl);
    } else if (menuItemId.startsWith('custom-')) {
      const scriptId = menuItemId.replace('custom-', '');
      const scripts = await storageGet<CustomScript[]>('custom_scripts') || [];
      const script = scripts.find((s) => s.id === scriptId);
      if (!script) {
        throw new Error(`Script not found: ${scriptId}`);
      }
      const input = script.type === 'text' ? selectionText : srcUrl;
      const output = await runCustomScript(script.code, input);
      if (output.type === 'text') {
        result = output.content;
        title = script.name;
      } else {
        result = output.dataUrl;
        title = script.name;
        format = 'image';
      }
    }
    // Image operations
    else if (menuItemId === MENU_IMAGE.OCR) {
      title = 'OCR 识别';
      result = await handleOCR(srcUrl);
    } else if (menuItemId === MENU_IMAGE.REVERSE_SEARCH) {
      await reverseSearchImage(srcUrl);
      await sendToTab(tab.id, { type: MSG.HIDE_LOADING });
      return; // Opens new tabs, no result to show
    }
    // Text operations
    else {
      const processorResult = await processText(menuItemId, selectionText);
      result = processorResult.result;
      title = processorResult.title;
      if (processorResult.format) {
        format = processorResult.format;
      }
    }

    const payload = {
      title, content: result, format, filename,
      autoCopy: general?.autoCopy !== false && format !== 'image',
    };
    await sendToTab(tab.id, { type: MSG.SHOW_RESULT, payload });
    await recordResult(payload, startedAt, tab.incognito).catch(() => logger.error('无法保存处理记录'));
  } catch (err) {
    logger.error('Processing error:', err);
    await sendToTab(tab.id, {
      type: MSG.SHOW_RESULT,
      payload: {
        error: true,
        title: '错误',
        content: `处理失败: ${err instanceof Error ? err.message : String(err)}`,
        format: 'text',
      },
    }).catch(() => logger.error('当前页面无法显示结果，请刷新网页后重试'));
  }
}

// Handle messages from content/options/popup
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === MSG.HISTORY_CHANGE) {
    if (!_sender.url?.startsWith(chrome.runtime.getURL('src/options/index.html'))) return;
    changeHistory(msg.change).then(() => sendResponse({ success: true }), () => sendResponse({ success: false }));
    return true;
  }
});

// ========== OCR via port-based communication ==========
// The offscreen document connects via a named port for targeted messaging
let ocrPort: chrome.runtime.Port | null = null;

chrome.runtime.onConnect.addListener((port) => {
  if (port.name === 'offscreen-ocr') {
    ocrPort = port;
    port.onDisconnect.addListener(() => {
      ocrPort = null;
    });
  }
});

// OCR handler - creates offscreen document if needed, closes after use
async function handleOCR(imageUrl: string): Promise<string> {
  let createdOffscreen = false;

  try {
    // Check if offscreen document exists
    const existingContexts = await chrome.runtime.getContexts({
      contextTypes: ['OFFSCREEN_DOCUMENT' as chrome.runtime.ContextType],
    });

    if (existingContexts.length === 0) {
      await chrome.offscreen.createDocument({
        url: 'src/offscreen/index.html',
        reasons: ['WORKERS' as chrome.offscreen.Reason],
        justification: 'OCR processing with Tesseract.js',
      });
      createdOffscreen = true;

      // Wait for the offscreen document to connect via port
      await waitForOcrPort(3000);
    }

    if (!ocrPort) {
      throw new Error('OCR offscreen document 未能建立连接');
    }

    // Send OCR request via port (targeted to offscreen only)
    const response = await new Promise<{ success: boolean; text?: string; error?: string }>((resolve) => {
      const handler = (msg: { success: boolean; text?: string; error?: string }) => {
        ocrPort!.onMessage.removeListener(handler);
        resolve(msg);
      };
      ocrPort!.onMessage.addListener(handler);
      ocrPort!.postMessage({
        type: MSG.OCR_REQUEST,
        payload: { imageUrl, lang: 'chi_sim+eng' },
      });
    });

    if (response?.success) {
      return response.text || '';
    } else {
      throw new Error(response?.error || 'OCR processing failed');
    }
  } catch (err) {
    throw new Error(`OCR failed: ${err instanceof Error ? err.message : String(err)}`);
  } finally {
    // Close offscreen document if we created it (saves resources)
    if (createdOffscreen) {
      try {
        await chrome.offscreen.closeDocument();
      } catch {
        // Ignore close errors
      }
      ocrPort = null;
    }
  }
}

function waitForOcrPort(timeoutMs: number): Promise<void> {
  return new Promise((resolve, reject) => {
    if (ocrPort) { resolve(); return; }
    const timer = setTimeout(() => {
      reject(new Error('等待 OCR offscreen document 连接超时'));
    }, timeoutMs);
    const check = (port: chrome.runtime.Port) => {
      if (port.name === 'offscreen-ocr') {
        clearTimeout(timer);
        chrome.runtime.onConnect.removeListener(check);
        resolve();
      }
    };
    chrome.runtime.onConnect.addListener(check);
  });
}
