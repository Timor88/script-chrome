// AI Clean Link - intelligently clean up messy links/text
import { chatWithAI } from '../../background/ai-service';

export async function aiCleanLink(input: string): Promise<string> {
  const systemPrompt = `你是一个链接清洗助手。用户会给你一段可能是链接或资源分享码的混乱文本，你需要：

1. 清理干扰字符：去除多余的空格、换行、不可见字符、特殊符号等
2. 识别并补全链接前缀：
   - 磁力链接：确保以 "magnet:?xt=urn:btih:" 开头
   - 百度网盘：确保以 "https://pan.baidu.com/s/" 开头
   - 迅雷链接：确保以 "thunder://" 开头
   - ed2k链接：确保以 "ed2k://" 开头
   - 普通URL：确保以 "https://" 开头
3. 提取附加信息：如提取码、密码等，单独列出
4. 如果文本包含多个链接，全部提取并清洗

输出格式：
清洗后的链接:
1. [完整链接]
   - 提取码: [如果有]
2. [完整链接]
   ...

如果无法识别为有效链接，请说明原因。只输出结果，不要多余解释。`;

  const result = await chatWithAI([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: input },
  ]);

  return result;
}
