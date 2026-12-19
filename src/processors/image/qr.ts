import jsQR from 'jsqr';
import QRCode from 'qrcode';
import type { QRSource } from '../../shared/types';

// Render whole modules and leave a four-module quiet zone on every side.
export function qrPixels(text: string) {
  if (!text.trim()) throw new Error('二维码内容不能为空');
  if (text.length > 7089) throw new Error('内容过长，请缩短后再生成二维码');
  let modules: QRCode.BitMatrix;
  try {
    modules = QRCode.create(text, { errorCorrectionLevel: 'M' }).modules;
  } catch {
    throw new Error('二维码生成失败，请尝试缩短内容');
  }
  const scale = Math.ceil(480 / (modules.size + 8));
  const size = (modules.size + 8) * scale;
  const pixels = new Uint8ClampedArray(size * size * 4).fill(255);
  for (let y = 0; y < modules.size; y++) {
    for (let x = 0; x < modules.size; x++) {
      if (!modules.get(y, x)) continue;
      for (let i = 0; i < scale; i++) {
        let offset = (((y + 4) * scale + i) * size + (x + 4) * scale) * 4;
        for (let j = 0; j < scale; j++, offset += 4) pixels.fill(0, offset, offset + 3);
      }
    }
  }
  return { pixels, size };
}

export async function generateQR(text: string): Promise<string> {
  const { pixels, size } = qrPixels(text);
  const canvas = new OffscreenCanvas(size, size);
  canvas.getContext('2d')!.putImageData(new ImageData(pixels, size, size), 0, 0);
  const png = await canvas.convertToBlob({ type: 'image/png' });
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('无法导出二维码'));
    reader.readAsDataURL(png);
  });
}

export function readQR(data: Uint8ClampedArray, width: number, height: number): string {
  const result = jsQR(data, width, height);
  if (!result?.data) throw new Error('未识别到二维码，请确保二维码完整、清晰可见');
  return result.data;
}

export async function scanQR(dataUrl: string, crop?: QRSource['crop']): Promise<string> {
  const image = await createImageBitmap(await (await fetch(dataUrl)).blob());
  try {
    const { x, y, width, height } = crop ?? { x: 0, y: 0, width: 1, height: 1 };
    const w = width * image.width;
    const h = height * image.height;
    const ratio = Math.min(1, 2048 / Math.max(w, h));
    const canvas = new OffscreenCanvas(Math.max(1, Math.round(w * ratio)), Math.max(1, Math.round(h * ratio)));
    const context = canvas.getContext('2d')!;
    context.fillStyle = 'white';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, x * image.width, y * image.height, w, h, 0, 0, canvas.width, canvas.height);
    return readQR(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
  } finally {
    image.close();
  }
}
