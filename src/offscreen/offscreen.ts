// Offscreen document - handles OCR using Tesseract.js
import { MSG } from '../shared/constants';

// Dynamically import Tesseract.js from npm package (worker/wasm still loaded from CDN by default)
let tesseractModule: typeof import('tesseract.js') | null = null;

async function getTesseract() {
  if (!tesseractModule) {
    tesseractModule = await import('tesseract.js');
  }
  return tesseractModule;
}

// Connect to background via named port for targeted communication
const port = chrome.runtime.connect({ name: 'offscreen-ocr' });

port.onMessage.addListener((msg) => {
  if (msg.type === MSG.OCR_REQUEST) {
    handleOCR(msg.payload)
      .then((result) => port.postMessage(result))
      .catch((err) => port.postMessage({ success: false, error: String(err) }));
  }
});

async function handleOCR(payload: { imageUrl: string; lang: string }): Promise<{ success: boolean; text?: string; error?: string }> {
  try {
    const Tesseract = await getTesseract();

    const { data } = await Tesseract.recognize(payload.imageUrl, payload.lang || 'chi_sim+eng', {
      logger: (m: { status: string; progress: number }) => {
        console.log('[OCR]', m.status, `${Math.round(m.progress * 100)}%`);
      },
    });

    if (data?.text) {
      return { success: true, text: data.text.trim() };
    } else {
      return { success: false, error: '未识别到文字内容' };
    }
  } catch (err) {
    return { success: false, error: `OCR 失败: ${err instanceof Error ? err.message : String(err)}` };
  }
}

console.log('[Script Chrome] Offscreen document loaded');
