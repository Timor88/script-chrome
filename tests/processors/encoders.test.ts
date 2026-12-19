import { describe, it, expect } from 'vitest';
import { base64Encode, base64Decode } from '../../src/processors/text/encode-base64';
import { hexEncode, hexDecode } from '../../src/processors/text/encode-hex';
import { urlEncode, urlDecode } from '../../src/processors/text/encode-url';
import { htmlEncode, htmlDecode } from '../../src/processors/text/encode-html';
import { unicodeEncode, unicodeDecode } from '../../src/processors/text/encode-unicode';
import { binaryEncode, binaryDecode } from '../../src/processors/text/encode-binary';
import { rot13 } from '../../src/processors/text/encode-rot13';
import { jwtDecode } from '../../src/processors/text/encode-jwt';
import { punycodeEncode, punycodeDecode } from '../../src/processors/text/encode-punycode';

describe('Base64', () => {
  it('encodes ASCII text', async () => {
    expect(await base64Encode('hello')).toBe('aGVsbG8=');
  });

  it('decodes Base64', async () => {
    expect(await base64Decode('aGVsbG8=')).toBe('hello');
  });

  it('handles UTF-8', async () => {
    const encoded = await base64Encode('中文');
    expect(await base64Decode(encoded)).toBe('中文');
  });

  it('throws on invalid input', async () => {
    await expect(base64Decode('!!!')).rejects.toThrow();
  });
});

describe('Hex', () => {
  it('encodes text', async () => {
    expect(await hexEncode('hi')).toBe('6869');
  });

  it('decodes hex', async () => {
    expect(await hexDecode('6869')).toBe('hi');
  });

  it('throws on odd length', async () => {
    await expect(hexDecode('686')).rejects.toThrow();
  });
});

describe('URL', () => {
  it('encodes special chars', async () => {
    expect(await urlEncode('hello world&foo=bar')).toBe('hello%20world%26foo%3Dbar');
  });

  it('decodes URL encoded', async () => {
    expect(await urlDecode('hello%20world')).toBe('hello world');
  });
});

describe('HTML Entities', () => {
  it('encodes HTML chars', async () => {
    expect(await htmlEncode('<script>')).toBe('&lt;script&gt;');
  });

  it('decodes named entities', async () => {
    expect(await htmlDecode('&lt;p&gt;')).toBe('<p>');
  });

  it('decodes numeric entities', async () => {
    expect(await htmlDecode('&#20013;')).toBe('中');
  });

  it('decodes hex entities', async () => {
    expect(await htmlDecode('&#x4e2d;')).toBe('中');
  });
});

describe('Unicode Escape', () => {
  it('encodes to unicode escape', async () => {
    expect(await unicodeEncode('中')).toBe('\\u4e2d');
  });

  it('decodes unicode escape', async () => {
    expect(await unicodeDecode('\\u4e2d\\u6587')).toBe('中文');
  });
});

describe('Binary', () => {
  it('encodes to binary', async () => {
    expect(await binaryEncode('A')).toBe('01000001');
  });

  it('decodes binary', async () => {
    expect(await binaryDecode('01000001')).toBe('A');
  });

  it('handles multi-byte', async () => {
    const encoded = await binaryEncode('hi');
    expect(await binaryDecode(encoded)).toBe('hi');
  });
});

describe('ROT13', () => {
  it('encodes/decodes (symmetric)', async () => {
    expect(await rot13('hello')).toBe('uryyb');
    expect(await rot13('uryyb')).toBe('hello');
  });

  it('preserves non-alpha chars', async () => {
    expect(await rot13('Hello World! 123')).toBe('Uryyb Jbeyq! 123');
  });
});

describe('JWT Decode', () => {
  it('decodes JWT payload', async () => {
    // Sample JWT with {"sub":"123","name":"test","exp":9999999999}
    const jwt = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjMiLCJuYW1lIjoidGVzdCIsImV4cCI6OTk5OTk5OTk5OX0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
    const result = await jwtDecode(jwt);
    expect(result).toContain('Header');
    expect(result).toContain('Payload');
    expect(result).toContain('"sub"');
    expect(result).toContain('"123"');
  });

  it('throws on invalid JWT', async () => {
    await expect(jwtDecode('not.a.jwt')).rejects.toThrow();
  });
});

describe('Punycode', () => {
  it('encodes Chinese domain', async () => {
    const result = await punycodeEncode('中文');
    expect(result).toBe('xn--fiq228c');
  });

  it('decodes punycode', async () => {
    const result = await punycodeDecode('xn--fiq228c');
    expect(result).toBe('中文');
  });

  it('passes through ASCII', async () => {
    expect(await punycodeEncode('example')).toBe('example');
    expect(await punycodeDecode('example')).toBe('example');
  });
});
