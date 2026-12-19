// Automatic page scanning is deliberately stricter than an explicit decode request.
// Match entire ASCII tokens so an ordinary word inside an identifier is never decoded.
const tokens = /(?:\\u(?:[a-f\d]{4}|\{[a-f\d]{1,6}\}))+|(?:&#(?:x[a-f\d]{1,6}|\d{1,7});)+|(?<![01])(?:[01]{8}[ \t]+){1,511}[01]{8}(?![01])|[a-z\d%+/=_-]{4,}/gi;
const utf8 = new TextDecoder('utf-8', { fatal: true });

function decodeLayer(value: string): [string, string] | undefined {
  if (value.startsWith('\\u') && /^(?:\\u(?:[a-f\d]{4}|\{[a-f\d]{1,6}\}))+$/i.test(value)) {
    return ['Unicode', value.replace(/\\u(?:([a-f\d]{4})|\{([a-f\d]+)\})/gi,
      (_, unit, point) => String.fromCodePoint(parseInt(unit || point, 16)))];
  }
  if (/^(?:&#(?:x[a-f\d]{1,6}|\d{1,7});)+$/i.test(value)) {
    return ['HTML', value.replace(/&#(x?)([a-f\d]+);/gi,
      (_, hex, code) => String.fromCodePoint(parseInt(code, hex ? 16 : 10)))];
  }
  if (/%[\da-f]{2}/i.test(value)) return ['URL', decodeURIComponent(value)];
  if (/^(?:[01]{8}[ \t]+)+[01]{8}$/.test(value)) {
    return ['Binary', utf8.decode(Uint8Array.from(value.split(/\s+/), byte => parseInt(byte, 2)))];
  }
  if (/^(?:[a-f\d]{2}){4,}$/i.test(value)) {
    const bytes = Uint8Array.from(value.match(/../g)!, byte => parseInt(byte, 16));
    return ['Hex', utf8.decode(bytes)];
  }
  if (value.length >= 8 && value.length % 4 === 0 && /^[a-z\d+/]+={0,2}$/i.test(value)) {
    const raw = atob(value);
    if (btoa(raw) !== value) return;
    return ['Base64', utf8.decode(Uint8Array.from(raw, char => char.charCodeAt(0)))];
  }
}

export function decodeToken(input: string) {
  let text = input;
  const layers: string[] = [];
  for (let i = 0; i < 6; i++) {
    try {
      const pair = decodeLayer(text);
      if (!pair) break;
      const [type, next] = pair;
      if (next === text || !next.trim() || /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\ufffd\p{Cs}]/u.test(next)) break;
      if (['Base64', 'Hex', 'Binary'].includes(type) && !/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(next)) break;
      layers.push(type);
      text = next;
    } catch {
      break;
    }
  }
  return layers.length ? { text, type: layers.join(' → ') } : undefined;
}

export function findEncodedText(source: string) {
  const results: { type: string; text: string }[] = [];
  if (source.length < 4 || source.length > 32000) return results;
  for (const [token] of source.matchAll(tokens)) {
    if (token.length > 4096) continue;
    const result = decodeToken(token);
    if (result) results.push(result);
    if (results.length === 5) break;
  }
  return results;
}
