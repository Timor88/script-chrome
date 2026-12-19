// ========== Message Types ==========
export interface MessageBase {
  type: string;
  payload?: unknown;
}

export interface ShowResult extends MessageBase {
  type: 'SHOW_RESULT';
  payload: {
    title: string;
    content: string;
    format: 'text' | 'markdown' | 'html' | 'image';
    error?: boolean;
    autoCopy?: boolean;
    filename?: string;
  };
}

export interface QRSource {
  dataUrl?: string;
  // Fractional coordinates allow the screenshot to use a different pixel density.
  crop?: { x: number; y: number; width: number; height: number };
}

// ========== Processor Output ==========
export type ProcessOutput =
  | { type: 'text'; content: string }
  | { type: 'image'; dataUrl: string; filename: string };

// ========== Configuration ==========
export interface ExtensionConfig {
  aiProvider: 'openai' | 'deepseek';
  apiKey: string;
  model: string;
  baseUrl: string;
}

export interface GeneralSettings {
  showLoading: boolean;
  autoCopy: boolean;
}

// ========== Custom Scripts ==========
export interface CustomScript {
  id: string;
  name: string;
  description: string;
  type: 'text' | 'image';
  code: string;
  enabled: boolean;
  createdAt: number;
}

// ========== Plugin System ==========
export interface PluginContext {
  input: string;
  fetch: typeof fetch;
  atob: typeof atob;
  btoa: typeof btoa;
  JSON: typeof JSON;
  console: {
    log: (...args: unknown[]) => void;
    error: (...args: unknown[]) => void;
  };
  returnText(text: string): void;
  returnImage(dataUrl: string, filename: string): void;
  returnMarkdown(markdown: string): void;
}
