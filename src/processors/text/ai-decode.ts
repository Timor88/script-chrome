// AI Decode - intelligently identify and decode various encoded texts
import { chatWithAI } from '../../background/ai-service';

export async function aiDecode(input: string): Promise<string> {
  const systemPrompt = `你是一个智能解码助手。用户会给你一段可能被编码的文本，你需要：
1. 识别文本使用的编码方式（可能的编码包括：Base64、Hex、URL编码、HTML实体、Unicode转义、二进制、ROT13、JWT、Punycode、摩尔斯码、凯撒密码等）
2. 将文本解码为原始内容
3. 如果文本包含多层编码，逐层解码直到得到最终可读内容

输出格式：
编码类型: [识别出的编码类型]
解码结果: [解码后的内容]
解码过程: [如果有多层编码，简要说明解码过程]

如果无法确定编码或解码失败，请说明原因。只输出结果，不要多余解释。`;

  const result = await chatWithAI([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: input },
  ]);

  return result;
}
