// Punycode encode/decode for internationalized domain names
// Based on RFC 3492

const INITIAL_N = 128;
const INITIAL_BIAS = 72;
const DELIMITER = '-';
const BASE = 36;
const TMIN = 1;
const TMAX = 26;
const SKEW = 38;
const DAMP = 700;

export async function punycodeEncode(input: string): Promise<string> {
  // If it's a domain, encode each label
  if (input.includes('.')) {
    return input.split('.').map(encodeLabel).join('.');
  }
  return encodeLabel(input);
}

export async function punycodeDecode(input: string): Promise<string> {
  if (input.includes('.')) {
    return input.split('.').map(decodeLabel).join('.');
  }
  return decodeLabel(input);
}

function encodeLabel(input: string): string {
  const codePoints = Array.from(input).map((c) => c.codePointAt(0)!);
  const hasNonAscii = codePoints.some((cp) => cp >= 128);

  if (!hasNonAscii) return input;

  const output: string[] = [];
  let n = INITIAL_N;
  let delta = 0;
  let bias = INITIAL_BIAS;

  // Copy basic code points to output
  for (const cp of codePoints) {
    if (cp < 128) {
      output.push(String.fromCharCode(cp));
    }
  }

  const basicLength = output.length;
  let handledCPCount = basicLength;

  if (basicLength > 0) {
    output.push(DELIMITER);
  }

  while (handledCPCount < codePoints.length) {
    // Find the minimum code point >= n
    let m = Infinity;
    for (const cp of codePoints) {
      if (cp >= n && cp < m) m = cp;
    }

    delta += (m - n) * (handledCPCount + 1);
    n = m;

    for (const cp of codePoints) {
      if (cp < n) delta++;
      if (cp === n) {
        let q = delta;
        let k = BASE;
        while (true) {
          const t = k <= bias ? TMIN : k >= bias + TMAX ? TMAX : k - bias;
          if (q < t) break;
          output.push(digitToChar(t + ((q - t) % (BASE - t))));
          q = Math.floor((q - t) / (BASE - t));
          k += BASE;
        }
        output.push(digitToChar(q));
        bias = adapt(delta, handledCPCount + 1, handledCPCount === basicLength);
        delta = 0;
        handledCPCount++;
      }
    }

    delta++;
    n++;
  }

  return 'xn--' + output.join('');
}

function decodeLabel(input: string): string {
  if (!input.startsWith('xn--')) return input;

  const encoded = input.slice(4);
  const delimIndex = encoded.lastIndexOf(DELIMITER);

  const output: number[] = [];
  if (delimIndex > 0) {
    for (let i = 0; i < delimIndex; i++) {
      output.push(encoded.charCodeAt(i));
    }
  }

  let n = INITIAL_N;
  let i = 0;
  let bias = INITIAL_BIAS;
  let pos = delimIndex >= 0 ? delimIndex + 1 : 0;

  while (pos < encoded.length) {
    const oldi = i;
    let w = 1;
    let k = BASE;

    while (true) {
      if (pos >= encoded.length) throw new Error('无效的 Punycode');
      const digit = charToDigit(encoded.charCodeAt(pos++));
      i += digit * w;
      const t = k <= bias ? TMIN : k >= bias + TMAX ? TMAX : k - bias;
      if (digit < t) break;
      w *= BASE - t;
      k += BASE;
    }

    bias = adapt(i - oldi, output.length + 1, oldi === 0);
    n += Math.floor(i / (output.length + 1));
    i = i % (output.length + 1);
    output.splice(i, 0, n);
    i++;
  }

  return String.fromCodePoint(...output);
}

function adapt(delta: number, numPoints: number, firstTime: boolean): number {
  delta = firstTime ? Math.floor(delta / DAMP) : delta >> 1;
  delta += Math.floor(delta / numPoints);
  let k = 0;
  while (delta > ((BASE - TMIN) * TMAX) >> 1) {
    delta = Math.floor(delta / (BASE - TMIN));
    k += BASE;
  }
  return k + Math.floor(((BASE - TMIN + 1) * delta) / (delta + SKEW));
}

function digitToChar(digit: number): string {
  return digit < 26
    ? String.fromCharCode(digit + 97)
    : String.fromCharCode(digit - 26 + 48);
}

function charToDigit(code: number): number {
  if (code >= 48 && code <= 57) return code - 48 + 26;
  if (code >= 65 && code <= 90) return code - 65;
  if (code >= 97 && code <= 122) return code - 97;
  throw new Error('无效的 Punycode 字符');
}
