// ROT13 - symmetric cipher (encode = decode)

export async function rot13(input: string): Promise<string> {
  return input.replace(/[a-zA-Z]/g, (char) => {
    const base = char <= 'Z' ? 65 : 97;
    return String.fromCharCode(((char.charCodeAt(0) - base + 13) % 26) + base);
  });
}
