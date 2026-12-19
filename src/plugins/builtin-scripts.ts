// Built-in custom scripts that ship with the extension
import type { CustomScript } from '../shared/types';

const now = Date.now();

export const BUILTIN_SCRIPTS: CustomScript[] = [
  {
    id: 'builtin-reverse',
    name: '文本反转',
    description: '将选中文本逐字符反转',
    type: 'text',
    code: `async function process(ctx) {
  ctx.returnText(ctx.input.split('').reverse().join(''));
}`,
    enabled: true,
    createdAt: now,
  },
  {
    id: 'builtin-sha256',
    name: 'SHA-256 哈希',
    description: '计算文本的 SHA-256 哈希值',
    type: 'text',
    code: `async function process(ctx) {
  const data = new TextEncoder().encode(ctx.input);
  const hash = await crypto.subtle.digest('SHA-256', data);
  const hex = Array.from(new Uint8Array(hash))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  ctx.returnText(hex);
}`,
    enabled: true,
    createdAt: now + 1,
  },
  {
    id: 'builtin-md5-info',
    name: '文本信息提取',
    description: '提取文本中的 URL、邮箱、手机号',
    type: 'text',
    code: `async function process(ctx) {
  const text = ctx.input;
  const urls = text.match(/https?:\\/\\/[^\\s<>"']+/g) || [];
  const emails = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}/g) || [];
  const phones = text.match(/1[3-9]\\d{9}/g) || [];

  let result = '';
  if (urls.length) result += 'URL:\\n' + urls.map(u => '  ' + u).join('\\n') + '\\n\\n';
  if (emails.length) result += '邮箱:\\n' + emails.map(e => '  ' + e).join('\\n') + '\\n\\n';
  if (phones.length) result += '手机号:\\n' + phones.map(p => '  ' + p).join('\\n') + '\\n\\n';
  if (!result) result = '未找到 URL、邮箱或手机号';
  ctx.returnText(result.trim());
}`,
    enabled: true,
    createdAt: now + 2,
  },
  {
    id: 'builtin-remove-dup-lines',
    name: '去除重复行',
    description: '去除文本中的重复行，保留首次出现',
    type: 'text',
    code: `async function process(ctx) {
  const lines = ctx.input.split('\\n');
  const seen = new Set();
  const result = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      result.push(line);
    } else if (!trimmed) {
      result.push(line);
    }
  }
  ctx.returnText(result.join('\\n'));
}`,
    enabled: true,
    createdAt: now + 3,
  },
  {
    id: 'builtin-sort-lines',
    name: '行排序',
    description: '将文本行按字母顺序排序',
    type: 'text',
    code: `async function process(ctx) {
  const lines = ctx.input.split('\\n');
  lines.sort((a, b) => a.localeCompare(b, 'zh'));
  ctx.returnText(lines.join('\\n'));
}`,
    enabled: true,
    createdAt: now + 4,
  },
];
