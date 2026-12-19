// Message types
export const MSG = {
  SHOW_RESULT: 'SHOW_RESULT',
  SHOW_LOADING: 'SHOW_LOADING',
  HIDE_LOADING: 'HIDE_LOADING',
  PAGE_SCAN: 'PAGE_SCAN',
  OCR_REQUEST: 'OCR_REQUEST',
  GET_SELECTION: 'GET_SELECTION',
  QR_SOURCE: 'QR_SOURCE',
  HISTORY_CHANGE: 'HISTORY_CHANGE',
} as const;

// Context menu IDs - Text
export const MENU_TEXT = {
  ROOT: 'root-text',
  AUTO_DECODE: 'auto-decode',
  QR_GENERATE: 'qr-generate',
  AI_DECODE: 'ai-decode',
  AI_CLEAN_LINK: 'ai-clean-link',
  BASE64_ENCODE: 'base64-encode',
  BASE64_DECODE: 'base64-decode',
  HEX_ENCODE: 'hex-encode',
  HEX_DECODE: 'hex-decode',
  URL_ENCODE: 'url-encode',
  URL_DECODE: 'url-decode',
  HTML_ENCODE: 'html-encode',
  HTML_DECODE: 'html-decode',
  UNICODE_ENCODE: 'unicode-encode',
  UNICODE_DECODE: 'unicode-decode',
  BINARY_ENCODE: 'binary-encode',
  BINARY_DECODE: 'binary-decode',
  ROT13: 'rot13',
  JWT_DECODE: 'jwt-decode',
  PUNYCODE_ENCODE: 'punycode-encode',
  PUNYCODE_DECODE: 'punycode-decode',
  JSON_FORMAT: 'json-format',
  TEXT_STATS: 'text-stats',
  CUSTOM_GROUP: 'custom-text-group',
} as const;

// Context menu IDs - Image
export const MENU_IMAGE = {
  ROOT: 'root-image',
  OCR: 'img-ocr',
  QR_SCAN: 'qr-scan',
  REVERSE_SEARCH: 'img-reverse-search',
  CUSTOM_GROUP: 'custom-image-group',
} as const;

export const OPEN_HISTORY = 'open-history';
