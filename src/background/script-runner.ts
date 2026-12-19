// Custom script runner with sandboxed execution
import type { PluginContext, ProcessOutput } from '../shared/types';
import { logger } from '../shared/logger';

const SCRIPT_TIMEOUT = 5000;

export async function runCustomScript(code: string, input: string): Promise<ProcessOutput> {
  return new Promise((resolve, reject) => {
    let settled = false;

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error(`脚本执行超时 (${SCRIPT_TIMEOUT / 1000}秒)`));
      }
    }, SCRIPT_TIMEOUT);

    const safeResolve = (value: ProcessOutput) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve(value);
      }
    };

    const safeReject = (err: Error) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(err);
      }
    };

    const context: PluginContext = {
      input,
      fetch: createRestrictedFetch(),
      atob,
      btoa,
      JSON,
      console: {
        log: (...args: unknown[]) => logger.log('[Script]', ...args),
        error: (...args: unknown[]) => logger.error('[Script]', ...args),
      },
      returnText: (text: string) => {
        safeResolve({ type: 'text', content: text });
      },
      returnImage: (dataUrl: string, filename: string) => {
        safeResolve({ type: 'image', dataUrl, filename });
      },
      returnMarkdown: (md: string) => {
        safeResolve({ type: 'text', content: md });
      },
    };

    try {
      const fn = new Function('ctx', `"use strict";\n${code}\nif (typeof process === 'function') return process(ctx);`);
      const result = fn(context);

      if (result && typeof result.then === 'function') {
        result.then((val: unknown) => {
          // If the async function returned a value, use it as text
          if (val !== undefined && !settled) {
            safeResolve({ type: 'text', content: String(val) });
          }
        }).catch((err: Error) => {
          safeReject(err);
        });
      } else if (result !== undefined && !settled) {
        // Synchronous function returned a value
        safeResolve({ type: 'text', content: String(result) });
      }
      // If result is undefined and no return method was called,
      // wait for either a return method call or timeout
    } catch (err) {
      safeReject(err instanceof Error ? err : new Error(String(err)));
    }
  });
}

// Restrict fetch to prevent access to internal/local network resources
function createRestrictedFetch(): typeof fetch {
  const BLOCKED_HOSTS = ['localhost', '127.0.0.1', '0.0.0.0', '::1', '169.254.169.254'];

  return async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const parsed = new URL(url);

    if (BLOCKED_HOSTS.some((host) => parsed.hostname === host || parsed.hostname.startsWith('192.168.') || parsed.hostname.startsWith('10.') || parsed.hostname.startsWith('172.16.'))) {
      throw new Error(`出于安全考虑，脚本不允许访问内网地址: ${parsed.hostname}`);
    }

    return fetch(input, init);
  };
}
