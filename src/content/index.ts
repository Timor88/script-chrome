import { PageDecoder } from './page-decode';
// Content Script entry point
import { MSG } from '../shared/constants';
import { selectedText, qrSource } from './selection';
import { ResultOverlay } from './ui-overlay';

const overlay = new ResultOverlay();
const decoder = new PageDecoder();
function clearAnnotations() {
  decoder.clear();
  document.removeEventListener('keydown', onEscape);
}
function onEscape(event: KeyboardEvent) {
  if (event.key === 'Escape') clearAnnotations();
}
window.addEventListener('pagehide', clearAnnotations);

// Listen for messages from background
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  switch (msg.type) {
    case MSG.PAGE_SCAN:
      document.addEventListener('keydown', onEscape);
      decoder.scan(count => {
        if (!count) clearAnnotations();
        overlay.show({
          title: '页面编码识别',
          content: count ? `已识别 ${count} 处编码文本，点击标注复制结果，按 Esc 清除标注。` : '本页未发现可识别的编码文本。',
          format: 'text',
        });
      });
      sendResponse({ success: true });
      return;
    case MSG.GET_SELECTION: {
      const selection = selectedText();
      sendResponse(msg.fallbackToUrl && !selection.trim() ? location.href : selection);
      return;
    }
    case MSG.QR_SOURCE:
      sendResponse(qrSource(msg.srcUrl));
      return;
    case MSG.SHOW_LOADING:
      overlay.showLoading();
      sendResponse({ success: true });
      break;

    case MSG.HIDE_LOADING:
      overlay.hide();
      sendResponse({ success: true });
      break;

    case MSG.SHOW_RESULT: {
      overlay.show(msg.payload);
      sendResponse({ success: true });
      // Auto-copy text results if enabled
      if (msg.payload.autoCopy && msg.payload.content && navigator.clipboard) {
        navigator.clipboard.writeText(msg.payload.content).then(() => {
          overlay.notifyAutoCopy();
        }).catch(() => {
          // clipboard write may fail (e.g. page not focused), ignore
        });
      }
      break;
    }
  }
  return true; // Keep channel open for async response safety
});
