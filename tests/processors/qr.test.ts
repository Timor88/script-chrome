import { describe, expect, it } from 'vitest';
import { qrPixels, readQR } from '../../src/processors/image/qr';

describe('local QR processing', () => {
  it.each(['https://example.com/?id=42&lang=zh', '  你好，世界！🌍\n第二行  ', 'a'.repeat(800)])('round-trips text #%#', text => {
    const { pixels, size } = qrPixels(text);
    expect(pixels.length).toBe(size * size * 4);
    expect(readQR(pixels, size, size)).toBe(text);
  });

  it('rejects empty and oversized input', () => {
    expect(() => qrPixels('  ')).toThrow('不能为空');
    expect(() => qrPixels('中'.repeat(3000))).toThrow('缩短');
    expect(() => qrPixels('1'.repeat(8000))).toThrow('过长');
  });

  it('reports a missing code instead of returning an empty result', () => {
    expect(() => readQR(new Uint8ClampedArray(100 * 100 * 4).fill(255), 100, 100)).toThrow('未识别到二维码');
  });
});
