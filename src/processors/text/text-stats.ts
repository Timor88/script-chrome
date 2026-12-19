// Text statistics

export async function textStats(input: string): Promise<string> {
  const chars = input.length;
  const charsNoSpaces = input.replace(/\s/g, '').length;
  const words = input.trim() ? input.trim().split(/\s+/).length : 0;
  const lines = input.split('\n').length;
  const paragraphs = input.split(/\n\s*\n/).filter((p) => p.trim()).length;
  const bytes = new TextEncoder().encode(input).length;

  // Chinese characters count
  const chineseChars = (input.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) || []).length;

  const lines_out: string[] = [
    `字符数 (含空格): ${chars.toLocaleString()}`,
    `字符数 (不含空格): ${charsNoSpaces.toLocaleString()}`,
    `字节数 (UTF-8): ${bytes.toLocaleString()}`,
    `单词数: ${words.toLocaleString()}`,
    `中文字符: ${chineseChars.toLocaleString()}`,
    `行数: ${lines.toLocaleString()}`,
    `段落数: ${paragraphs.toLocaleString()}`,
  ];

  return lines_out.join('\n');
}
