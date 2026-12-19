// Binary encode/decode

export async function binaryEncode(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  return Array.from(bytes, (b) => b.toString(2).padStart(8, '0')).join(' ');
}

export async function binaryDecode(input: string): Promise<string> {
  const binaryStr = input.trim().replace(/\s+/g, ' ');
  const parts = binaryStr.split(' ').filter(Boolean);

  const bytes = new Uint8Array(parts.length);
  for (let i = 0; i < parts.length; i++) {
    const byte = parseInt(parts[i], 2);
    if (isNaN(byte) || byte > 255) {
      throw new Error(`无效的二进制字符串: ${parts[i]}`);
    }
    bytes[i] = byte;
  }
  return new TextDecoder().decode(bytes);
}
