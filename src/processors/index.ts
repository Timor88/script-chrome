// Text processor registry and dispatcher
import { MENU_TEXT } from '../shared/constants';
import { base64Encode, base64Decode } from './text/encode-base64';
import { hexEncode, hexDecode } from './text/encode-hex';
import { urlEncode, urlDecode } from './text/encode-url';
import { htmlEncode, htmlDecode } from './text/encode-html';
import { unicodeEncode, unicodeDecode } from './text/encode-unicode';
import { binaryEncode, binaryDecode } from './text/encode-binary';
import { rot13 } from './text/encode-rot13';
import { jwtDecode } from './text/encode-jwt';
import { punycodeEncode, punycodeDecode } from './text/encode-punycode';
import { jsonFormat } from './text/json-format';
import { textStats } from './text/text-stats';
import { aiDecode } from './text/ai-decode';
import { aiCleanLink } from './text/ai-clean-link';
import { autoDecode } from './text/auto-decode';

interface ProcessResult {
  result: string;
  title: string;
  format?: 'text' | 'markdown' | 'html' | 'image';
}

// Processor map: menuId -> { title, handler }
const textProcessors: Record<string, { title: string; handler: (input: string) => Promise<string> }> = {
  // Auto decode
  [MENU_TEXT.AUTO_DECODE]: { title: '⚡ 自动识别解码', handler: autoDecode },

  // AI processors
  [MENU_TEXT.AI_DECODE]: { title: 'AI 解码', handler: aiDecode },
  [MENU_TEXT.AI_CLEAN_LINK]: { title: 'AI 清洗链接', handler: aiCleanLink },

  // Encoding processors
  [MENU_TEXT.BASE64_ENCODE]: { title: 'Base64 编码', handler: base64Encode },
  [MENU_TEXT.BASE64_DECODE]: { title: 'Base64 解码', handler: base64Decode },
  [MENU_TEXT.HEX_ENCODE]: { title: 'Hex 编码', handler: hexEncode },
  [MENU_TEXT.HEX_DECODE]: { title: 'Hex 解码', handler: hexDecode },
  [MENU_TEXT.URL_ENCODE]: { title: 'URL 编码', handler: urlEncode },
  [MENU_TEXT.URL_DECODE]: { title: 'URL 解码', handler: urlDecode },
  [MENU_TEXT.HTML_ENCODE]: { title: 'HTML Entities 编码', handler: htmlEncode },
  [MENU_TEXT.HTML_DECODE]: { title: 'HTML Entities 解码', handler: htmlDecode },
  [MENU_TEXT.UNICODE_ENCODE]: { title: 'Unicode Escape 编码', handler: unicodeEncode },
  [MENU_TEXT.UNICODE_DECODE]: { title: 'Unicode Escape 解码', handler: unicodeDecode },
  [MENU_TEXT.BINARY_ENCODE]: { title: 'Binary 编码', handler: binaryEncode },
  [MENU_TEXT.BINARY_DECODE]: { title: 'Binary 解码', handler: binaryDecode },
  [MENU_TEXT.ROT13]: { title: 'ROT13', handler: rot13 },
  [MENU_TEXT.JWT_DECODE]: { title: 'JWT Payload 解码', handler: jwtDecode },
  [MENU_TEXT.PUNYCODE_ENCODE]: { title: 'Punycode 编码', handler: punycodeEncode },
  [MENU_TEXT.PUNYCODE_DECODE]: { title: 'Punycode 解码', handler: punycodeDecode },

  // Tool processors
  [MENU_TEXT.JSON_FORMAT]: { title: 'JSON 格式化', handler: jsonFormat },
  [MENU_TEXT.TEXT_STATS]: { title: '文本统计', handler: textStats },
};

export async function processText(menuItemId: string, input: string): Promise<ProcessResult> {
  const processor = textProcessors[menuItemId];
  if (!processor) {
    throw new Error(`Unknown processor: ${menuItemId}`);
  }
  const result = await processor.handler(input);
  // Allow handlers to override title via side channel (e.g. auto-decode shows layer info)
  const title = (processor.handler as any).__lastTitle || processor.title;
  // Clear side channel after use
  delete (processor.handler as any).__lastTitle;
  return { result, title };
}
