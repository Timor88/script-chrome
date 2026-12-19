// Auto-detect and decode common encodings (multi-layer support)
import { base64Decode } from './encode-base64';
import { urlDecode } from './encode-url';
import { hexDecode } from './encode-hex';
import { htmlDecode } from './encode-html';
import { unicodeDecode } from './encode-unicode';
import { binaryDecode } from './encode-binary';
import { jwtDecode } from './encode-jwt';

const MAX_LAYERS = 10;

// Pre-filter: keep ASCII + common encoding symbols, strip CJK / non-Latin scripts
// Preserved chars beyond \x00-\x7F: + - = \ | { } [ ] : ~ (used in Base64, Unicode escape, JWT, etc.)
function preFilter(input: string): string {
  // Remove any char that is NOT ASCII and NOT a common encoding symbol
  const filtered = input.replace(/[^\x00-\x7F+\-=\\|{}[\]:~]/g, '');
  // Collapse multiple spaces
  const cleaned = filtered.replace(/\s+/g, ' ').trim();
  return cleaned;
}

interface DetectionResult {
  type: string;
  decode: (input: string) => Promise<string>;
}

// --- Detectors (ordered by specificity, most specific first) ---

function detectJWT(input: string): DetectionResult | null {
  const trimmed = input.trim();
  const parts = trimmed.split('.');
  if (parts.length !== 3) return null;
  if (parts.some((p) => p.length < 2)) return null;
  if (!/^[A-Za-z0-9_-]+$/.test(parts[0])) return null;
  if (!/^[A-Za-z0-9_-]+$/.test(parts[1])) return null;
  return { type: 'JWT', decode: jwtDecode };
}

function detectURLEncoding(input: string): DetectionResult | null {
  const matches = input.match(/%[0-9A-Fa-f]{2}/g);
  if (!matches || matches.length < 1) return null;
  // Require at least 10% of chars to be encoded
  if (matches.length / input.length < 0.1) return null;
  return {
    type: 'URL',
    decode: async (s) => urlDecode(s),
  };
}

function detectHTMLEntities(input: string): DetectionResult | null {
  const matches = input.match(/&(?:[a-zA-Z]+|#\d+|#x[0-9a-fA-F]+);/g);
  if (!matches || matches.length < 1) return null;
  return {
    type: 'HTML Entities',
    decode: async (s) => htmlDecode(s),
  };
}

function detectUnicodeEscape(input: string): DetectionResult | null {
  if (!/\\u[0-9a-fA-F]{4}/.test(input) && !/\\u\{[0-9a-fA-F]+\}/.test(input)) return null;
  return {
    type: 'Unicode Escape',
    decode: async (s) => unicodeDecode(s),
  };
}

function detectBinary(input: string): DetectionResult | null {
  const trimmed = input.trim();
  const parts = trimmed.split(/\s+/);
  if (parts.length < 2) return null;
  if (!parts.every((p) => /^[01]{8}$/.test(p))) return null;
  return {
    type: 'Binary',
    decode: async (s) => binaryDecode(s),
  };
}

function detectHex(input: string): DetectionResult | null {
  const trimmed = input.trim();

  // Hex with separators (0x prefix, colon/space separated): high confidence
  if (/^(?:0x)?[0-9a-fA-F]{2}(?::[0-9a-fA-F]{2})+$/.test(trimmed)) {
    const clean = trimmed.replace(/^0x/, '').replace(/:/g, '');
    return {
      type: 'Hex',
      decode: async () => hexDecode(clean),
    };
  }

  // Pure hex string (even length, >= 8 chars)
  // Additional check: decoded bytes should be mostly printable ASCII
  if (/^[0-9a-fA-F]+$/.test(trimmed) && trimmed.length >= 8 && trimmed.length % 2 === 0) {
    let printable = 0;
    for (let i = 0; i < trimmed.length; i += 2) {
      const byte = parseInt(trimmed.slice(i, i + 2), 16);
      if ((byte >= 32 && byte <= 126) || byte === 10 || byte === 13 || byte === 9) {
        printable++;
      }
    }
    if (printable / (trimmed.length / 2) >= 0.7) {
      return {
        type: 'Hex',
        decode: async (s) => hexDecode(s),
      };
    }
  }

  return null;
}

function detectBase64(input: string): DetectionResult | null {
  const trimmed = input.trim();
  if (trimmed.length < 8) return null;
  if (!/^[A-Za-z0-9+/=]+$/.test(trimmed)) return null;

  // With padding: high confidence
  if (trimmed.endsWith('=') && trimmed.length % 4 === 0) {
    return {
      type: 'Base64',
      decode: async (s) => base64Decode(s),
    };
  }

  // Without padding: require length multiple of 4 and minimum length
  if (trimmed.length >= 12 && trimmed.length % 4 === 0 && /^[A-Za-z0-9+/]+$/.test(trimmed)) {
    return {
      type: 'Base64',
      decode: async (s) => base64Decode(s),
    };
  }

  return null;
}

function detect(input: string): DetectionResult | null {
  // Order matters: most specific patterns first
  const detectors = [
    detectJWT,
    detectURLEncoding,
    detectHTMLEntities,
    detectUnicodeEscape,
    detectBinary,
    detectHex,
    detectBase64,
  ];

  for (const detector of detectors) {
    const result = detector(input);
    if (result) return result;
  }

  return null;
}

// --- Main auto-decode function ---

export async function autoDecode(input: string): Promise<string> {
  // Pre-filter: strip non-encoding noise (e.g. CJK labels mixed with encoded data)
  const filtered = preFilter(input);

  // Use filtered version if it's meaningfully different (noise was removed)
  // Otherwise use original (input is already clean)
  const effective = filtered.length > 0 && filtered !== input.trim() ? filtered : input.trim();

  const layers: { type: string; preview: string }[] = [];
  let current = effective;

  for (let i = 0; i < MAX_LAYERS; i++) {
    const detection = detect(current);
    if (!detection) break;

    const preview = current.length > 80 ? current.slice(0, 80) + '...' : current;
    layers.push({ type: detection.type, preview });

    const decoded = await detection.decode(current);
    if (decoded === current) break;
    current = decoded;
  }

  if (layers.length === 0) {
    // If filtering removed noise (e.g. Chinese chars), return the clean text as result
    if (effective !== input.trim()) {
      (autoDecode as any).__lastTitle = '⚡ 文本清洗';
      return effective;
    }
    throw new Error('未检测到已知编码格式');
  }

  const layerDesc = layers.map((l, i) => `第${i + 1}层[${l.type}]`).join(' → ');
  const filteredNote = effective !== input.trim() ? ' 🧹已过滤' : '';

  // Return only the decoded result as content (for clean clipboard copy)
  // Layer info goes in the title via a side channel
  (autoDecode as any).__lastTitle = `⚡ ${layerDesc}${filteredNote}`;

  return current;
}
