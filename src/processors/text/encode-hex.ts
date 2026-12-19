// Hex encode/decode

export async function hexEncode(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hexDecode(input: string): Promise<string> {
  const hex = input.trim().replace(/\s/g, '');
  if (hex.length % 2 !== 0) {
    throw new Error('Hex 字符串长度必须为偶数');
  }
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    const byte = parseInt(hex.slice(i, i + 2), 16);
    if (isNaN(byte)) {
      throw new Error(`无效的 Hex 字符: ${hex.slice(i, i + 2)}`);
    }
    bytes[i / 2] = byte;
  }
  return new TextDecoder().decode(bytes);
}
