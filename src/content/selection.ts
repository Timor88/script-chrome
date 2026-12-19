import type { QRSource } from '../shared/types';

export function selectedText(): string {
  const el = document.activeElement;
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    if (el.type === 'password') return '';
    if (el.selectionStart !== null && el.selectionEnd !== null) {
      return el.value.slice(el.selectionStart, el.selectionEnd);
    }
  }
  return window.getSelection()?.toString() ?? '';
}

let clickedImage: HTMLImageElement | undefined;
document.addEventListener('contextmenu', event => {
  clickedImage = event.composedPath().find((node): node is HTMLImageElement => node instanceof HTMLImageElement);
}, true);

export function qrSource(srcUrl: string): QRSource | null {
  if (!srcUrl) return {}; // Explicit shortcut to scan the whole visible page.
  const img = clickedImage;
  clickedImage = undefined;
  if (!img?.isConnected || (img.currentSrc !== srcUrl && img.src !== srcUrl)) return null;
  try {
    const canvas = document.createElement('canvas');
    const ratio = Math.min(1, 2048 / Math.max(img.naturalWidth, img.naturalHeight));
    canvas.width = Math.round(img.naturalWidth * ratio);
    canvas.height = Math.round(img.naturalHeight * ratio);
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return { dataUrl: canvas.toDataURL('image/png') };
  } catch {
    // A cross-origin image may taint the canvas. Scan just its visible bounds.
    const rect = img.getBoundingClientRect();
    const left = Math.max(0, rect.left);
    const top = Math.max(0, rect.top);
    const width = Math.min(innerWidth, rect.right) - left;
    const height = Math.min(innerHeight, rect.bottom) - top;
    if (width <= 0 || height <= 0) return null;
    return { crop: { x: left / innerWidth, y: top / innerHeight, width: width / innerWidth, height: height / innerHeight } };
  }
}
