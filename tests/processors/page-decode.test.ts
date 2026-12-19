import { describe, expect, it } from 'vitest';
import { findEncodedText } from '../../src/processors/text/page-decode';

describe('automatic page annotations', () => {
  it.each([
    ['中文 SGVsbG8= 。', 'Base64', 'Hello'],
    ['地址 aHR0cHM6Ly9leGFtcGxlLmNvbQ==', 'Base64', 'https://example.com'],
    ['48656c6c6f', 'Hex', 'Hello'],
    ['e4b8ade69687', 'Hex', '中文'],
    ['%E4%BD%A0%E5%A5%BD', 'URL', '你好'],
    ['hello%20world', 'URL', 'hello world'],
    ['\\u4e2d\\u6587', 'Unicode', '中文'],
    ['\\u{1f680}', 'Unicode', '🚀'],
    ['&#20013;&#x6587;', 'HTML', '中文'],
    ['01001000 01101001', 'Binary', 'Hi'],
    ['534756736247383d', 'Hex → Base64', 'Hello'],
  ])('recognises %s', (source, type, text) => {
    expect(findEncodedText(source)).toEqual([{ type, text }]);
  });

  it.each(['www.example.com', 'HelloWorld12', '订单 123', '100%', '20261219', 'deadbeef',
    '&#9999999;', '%ff%ff', 'abcde===', '\\uD800', 'SGVsbG8='.repeat(5000)])('skips ambiguous or invalid input #%#', source => {
    expect(findEncodedText(source)).toEqual([]);
  });

  it('keeps results in reading order and caps noisy text nodes', () => {
    expect(findEncodedText('SGVsbG8= 和 48656c6c6f').map(item => item.type)).toEqual(['Base64', 'Hex']);
    expect(findEncodedText('SGVsbG8= '.repeat(60))).toHaveLength(5);
  });
});
