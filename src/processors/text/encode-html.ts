// HTML Entities encode/decode

const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const HTML_ENTITIES_REVERSE: Record<string, string> = Object.fromEntries(
  Object.entries(HTML_ENTITIES).map(([k, v]) => [v, k])
);

export async function htmlEncode(input: string): Promise<string> {
  return input.replace(/[&<>"']/g, (char) => HTML_ENTITIES[char] || char);
}

export async function htmlDecode(input: string): Promise<string> {
  // Decode named entities
  let result = input.replace(/&(?:amp|lt|gt|quot|#39|#x27);/g, (entity) => {
    return HTML_ENTITIES_REVERSE[entity] || entity;
  });

  // Decode numeric entities (decimal) - use fromCodePoint for supplementary characters
  result = result.replace(/&#(\d+);/g, (_, code) => {
    return String.fromCodePoint(parseInt(code, 10));
  });

  // Decode numeric entities (hex) - use fromCodePoint for supplementary characters
  result = result.replace(/&#x([0-9a-fA-F]+);/g, (_, code) => {
    return String.fromCodePoint(parseInt(code, 16));
  });

  return result;
}
