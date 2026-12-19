// Unicode Escape encode/decode

export async function unicodeEncode(input: string): Promise<string> {
  return Array.from(input)
    .map((char) => {
      const code = char.codePointAt(0)!;
      if (code > 0xffff) {
        return `\\u{${code.toString(16)}}`;
      }
      return `\\u${code.toString(16).padStart(4, '0')}`;
    })
    .join('');
}

export async function unicodeDecode(input: string): Promise<string> {
  // Handle \u{XXXXX} format (ES6 unicode escapes)
  let result = input.replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, hex) => {
    return String.fromCodePoint(parseInt(hex, 16));
  });

  // Handle \uXXXX format
  result = result.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => {
    return String.fromCharCode(parseInt(hex, 16));
  });

  return result;
}
