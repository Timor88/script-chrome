// Base64 encode/decode

export async function base64Encode(input: string): Promise<string> {
  // Use TextEncoder to handle UTF-8
  const bytes = new TextEncoder().encode(input);
  const binary = Array.from(bytes, (b) => String.fromCharCode(b)).join('');
  return btoa(binary);
}

export async function base64Decode(input: string): Promise<string> {
  try {
    const binary = atob(input.trim());
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    throw new Error('无效的 Base64 字符串');
  }
}
