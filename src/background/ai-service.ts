// AI Service - OpenAI-compatible API client
import { storageGet } from '../shared/storage';
import { logger } from '../shared/logger';
import type { ExtensionConfig } from '../shared/types';

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ChatOptions {
  temperature?: number;
  maxTokens?: number;
}

const AI_TIMEOUT = 30000; // 30 seconds - matches MV3 SW lifecycle

export async function chatWithAI(
  messages: ChatMessage[],
  options?: ChatOptions
): Promise<string> {
  const config = await storageGet<ExtensionConfig>('config');

  if (!config?.apiKey) {
    throw new Error('请先在设置中配置 API Key');
  }

  const baseUrl = config.baseUrl || (config.aiProvider === 'deepseek' ? 'https://api.deepseek.com' : 'https://api.openai.com/v1');
  const model = config.model || (config.aiProvider === 'deepseek' ? 'deepseek-chat' : 'gpt-4o-mini');

  // Use AbortController for timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), AI_TIMEOUT);

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: options?.temperature ?? 0.3,
        max_tokens: options?.maxTokens ?? 2000,
        stream: false,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorText = await response.text();
      logger.error('AI API error:', response.status);
      // Don't expose raw error text to user for security
      const safeError = getSafeErrorMessage(response.status, errorText);
      throw new Error(safeError);
    }

    const data = await response.json();
    return data.choices[0]?.message?.content || '';
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('AI 请求超时（30秒），请检查网络或重试');
    }
    if (err instanceof TypeError && err.message.includes('fetch')) {
      throw new Error('网络请求失败，请检查网络连接');
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

function getSafeErrorMessage(status: number, _errorText: string): string {
  switch (status) {
    case 401:
      return 'API Key 无效或已过期，请检查配置';
    case 403:
      return 'API 访问被拒绝，请检查权限';
    case 429:
      return 'API 请求频率过高，请稍后重试';
    case 500:
    case 502:
    case 503:
      return 'AI 服务暂时不可用，请稍后重试';
    default:
      return `AI API 错误 (${status})`;
  }
}
