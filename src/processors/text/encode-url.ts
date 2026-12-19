// URL encode/decode

export async function urlEncode(input: string): Promise<string> {
  return encodeURIComponent(input);
}

export async function urlDecode(input: string): Promise<string> {
  try {
    return decodeURIComponent(input);
  } catch {
    throw new Error('无效的 URL 编码字符串');
  }
}
