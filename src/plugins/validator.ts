// Plugin validator - checks scripts for dangerous patterns
// Note: 'process' is NOT blocked because users define `function process(ctx)` as entry point
// Note: 'fetch' is NOT warned because PluginContext intentionally provides it as an API
const DANGEROUS_PATTERNS = [
  /\beval\s*\(/,
  /\bdocument\b/,
  /\bwindow\b/,
  /\bchrome\b/,
  /\brequire\s*\(/,
  /\bimport\s*\(/,
  /\bprocess\.env\b/,
  /\bprocess\.exit\b/,
  /\bprocess\.argv\b/,
  /\bglobalThis\b/,
  /\bglobal\b/,
  /\b__dirname\b/,
  /\b__filename\b/,
  /localStorage/,
  /sessionStorage/,
  /indexedDB/,
];

const WARNING_PATTERNS = [
  /\bXMLHttpRequest\b/,
  /\bWebSocket\b/,
];

export interface ValidationResult {
  valid: boolean;
  warnings: string[];
  errors: string[];
}

export function validateScript(code: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check for dangerous patterns
  for (const pattern of DANGEROUS_PATTERNS) {
    if (pattern.test(code)) {
      errors.push(`包含危险模式: ${pattern.source}`);
    }
  }

  // Check for warning patterns
  for (const pattern of WARNING_PATTERNS) {
    if (pattern.test(code)) {
      warnings.push(`包含可能不安全的操作: ${pattern.source}`);
    }
  }

  // Check for syntax errors
  try {
    new Function('ctx', `"use strict";\n${code}`);
  } catch (err) {
    errors.push(`语法错误: ${err instanceof Error ? err.message : String(err)}`);
  }

  // Check for empty code
  if (!code.trim()) {
    errors.push('脚本代码不能为空');
  }

  // Check code length
  if (code.length > 50000) {
    errors.push('脚本代码过长（最大 50000 字符）');
  }

  return {
    valid: errors.length === 0,
    warnings,
    errors,
  };
}
