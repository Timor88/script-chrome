// JSON format/compress/validate

export async function jsonFormat(input: string): Promise<string> {
  try {
    const parsed = JSON.parse(input);
    return JSON.stringify(parsed, null, 2);
  } catch (err) {
    if (err instanceof SyntaxError) {
      // Try to find the error position
      const match = err.message.match(/position (\d+)/);
      if (match) {
        const pos = parseInt(match[1]);
        const lines = input.substring(0, pos).split('\n');
        const line = lines.length;
        const col = lines[lines.length - 1].length + 1;
        throw new Error(`JSON 语法错误 (行 ${line}, 列 ${col}): ${err.message}`);
      }
      throw new Error(`JSON 语法错误: ${err.message}`);
    }
    throw err;
  }
}
