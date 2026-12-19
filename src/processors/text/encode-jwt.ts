// JWT Payload decode

export async function jwtDecode(input: string): Promise<string> {
  const token = input.trim();
  const parts = token.split('.');

  if (parts.length !== 3) {
    throw new Error('无效的 JWT 格式 (需要 header.payload.signature 三段)');
  }

  const [header, payload] = parts;

  try {
    const headerDecoded = decodeBase64Url(header);
    const payloadDecoded = decodeBase64Url(payload);

    const headerJson = JSON.parse(headerDecoded);
    const payloadJson = JSON.parse(payloadDecoded);

    const lines: string[] = [];
    lines.push('=== Header ===');
    lines.push(JSON.stringify(headerJson, null, 2));
    lines.push('');
    lines.push('=== Payload ===');
    lines.push(JSON.stringify(payloadJson, null, 2));

    // Show expiration info if present
    if (payloadJson.exp) {
      const expDate = new Date(payloadJson.exp * 1000);
      lines.push('');
      lines.push(`过期时间: ${expDate.toLocaleString()}`);
      const now = Date.now();
      if (payloadJson.exp * 1000 < now) {
        lines.push('⚠️ Token 已过期');
      } else {
        const remaining = Math.floor((payloadJson.exp * 1000 - now) / 1000);
        lines.push(`剩余有效期: ${formatDuration(remaining)}`);
      }
    }

    if (payloadJson.iat) {
      lines.push(`签发时间: ${new Date(payloadJson.iat * 1000).toLocaleString()}`);
    }

    return lines.join('\n');
  } catch {
    throw new Error('JWT 解码失败');
  }
}

function decodeBase64Url(str: string): string {
  // Replace URL-safe chars with standard Base64 chars
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  // Add padding
  while (base64.length % 4 !== 0) {
    base64 += '=';
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function formatDuration(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const parts: string[] = [];
  if (days > 0) parts.push(`${days}天`);
  if (hours > 0) parts.push(`${hours}小时`);
  if (mins > 0) parts.push(`${mins}分钟`);
  return parts.join(' ') || '不到1分钟';
}
