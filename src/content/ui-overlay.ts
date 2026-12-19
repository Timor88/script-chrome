import type { ShowResult } from '../shared/types';

// Shadow DOM UI overlay for displaying results
const OVERLAY_STYLES = `
  :host {
    all: initial;
    position: fixed;
    top: 20px;
    right: 20px;
    z-index: 2147483647;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 14px;
    color-scheme: light dark;
    color: light-dark(#122e43, #f1f8ff);
    --edge: light-dark(#ffffffdf, #d4edff4d);
    --accent: light-dark(#005b65, #94fff1);
    --button: light-dark(#ffffffa3, #102a439c);
  }

  .overlay {
    background:
      radial-gradient(ellipse at 0 0, light-dark(#b1fff070, #1e918644), transparent 65%),
      linear-gradient(135deg, light-dark(#fffffff2, #112943f2), light-dark(#e6f1ffcf, #0c1a36db));
    backdrop-filter: blur(20px) saturate(1.45);
    border-radius: 24px;
    border: 1px solid var(--edge);
    box-shadow: inset 1px 1px 2px var(--edge), inset 0 -1px 3px var(--edge),
      0 14px 42px #142b4836, 0 2px 8px #122f4620;
    width: min(420px, calc(100vw - 40px));
    max-height: calc(100vh - 40px);
    overflow: hidden;
    display: flex;
    flex-direction: column;
    animation: slideIn 0.2s ease-out;
  }

  @keyframes slideIn {
    from {
      opacity: 0;
      transform: translateX(20px);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }

  @keyframes fadeOut {
    from { opacity: 1; transform: translateX(0); }
    to { opacity: 0; transform: translateX(20px); }
  }

  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    border-bottom: 1px solid light-dark(#21527d1c, #d4edff25);
    gap: 10px;
  }

  .header h3 {
    margin: 0;
    overflow-wrap: anywhere;
    font-size: 15px;
    font-weight: 600;
  }

  .header-actions {
    display: flex;
    gap: 8px;
  }

  .header-btn {
    background: var(--button);
    box-shadow: inset 0 1px 2px var(--edge), 0 2px 6px #2345671c;
    border: 1px solid var(--edge);
    color: var(--accent);
    font-weight: 600;
    min-width: 32px;
    padding: 0 10px;
    height: 32px;
    border-radius: 22px;
    white-space: nowrap;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    transition: background 0.18s, transform 0.18s;
  }

  .header-btn:hover {
    background: light-dark(white, #284f6c);
    transform: scale(1.04);
  }

  .header-btn:active { transform: scale(.96); }
  .header-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

  .content {
    padding: 16px 18px;
    overflow-y: auto;
    max-height: 400px;
    white-space: pre-wrap;
    word-break: break-word;
    line-height: 1.6;
    font-size: 13px;
  }

  .content.image-content {
    padding: 8px;
    text-align: center;
    background: white;
  }

  .content.image-content img {
    max-width: 100%;
    max-height: 380px;
    border-radius: 8px;
    image-rendering: pixelated;
  }

  .content code {
    background: var(--button);
    padding: 2px 6px;
    border-radius: 4px;
    font-family: 'SF Mono', 'Fira Code', monospace;
    font-size: 12px;
  }

  .loading {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 32px;
    gap: 8px;
    color: inherit;
  }

  .loading-spinner {
    width: 20px;
    height: 20px;
    border: 2px solid #e0e0e0;
    border-top-color: var(--accent);
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }

  @keyframes spin {
    to { transform: rotate(360deg); }
  }

  .toast {
    position: absolute;
    bottom: -40px;
    left: 50%;
    transform: translateX(-50%);
    pointer-events: none;
    background: #133948;
    color: white;
    padding: 8px 16px;
    border-radius: 18px;
    font-size: 12px;
    opacity: 0;
    transition: opacity 0.3s;
  }

  .toast.show { opacity: 1; }

  @media (prefers-reduced-motion: reduce) {
    .overlay, .loading-spinner { animation: none !important; }
    .header-btn, .toast { transition: none; transform: none !important; }
  }
  @media (prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active) {
    .overlay { background: Canvas; color: CanvasText; border-color: CanvasText; backdrop-filter: none; }
    .header-btn { background: ButtonFace; color: ButtonText; border-color: ButtonText; }
  }
`;

const OVERLAY_HTML = `
  <div class="overlay" id="overlay">
    <div class="header">
      <h3 id="title">Script Chrome</h3>
      <div class="header-actions">
        <button class="header-btn" id="copy-btn" title="复制结果">复制</button>
        <button class="header-btn" id="close-btn" title="关闭">✕</button>
      </div>
    </div>
    <div class="content" id="content"></div>
  </div>
  <div class="toast" id="toast">已复制</div>
`;

export class ResultOverlay {
  private host: HTMLElement | null = null;
  private shadow: ShadowRoot | null = null;
  private isLoading = false;
  private escHandler: ((e: KeyboardEvent) => void) | null = null;
  private autoHideTimer: ReturnType<typeof setTimeout> | null = null;

  show(payload: ShowResult['payload']) {
    // If we have a loading overlay, reuse the host and just swap content
    if (this.host && this.isLoading) {
      this.swapToResult(payload);
      return;
    }

    // Otherwise create fresh
    this.cleanup();

    this.host = document.createElement('div');
    this.host.id = 'script-chrome-overlay-host';
    this.shadow = this.host.attachShadow({ mode: 'closed' });

    // Inject styles
    const style = document.createElement('style');
    style.textContent = OVERLAY_STYLES;
    this.shadow.appendChild(style);

    // Inject HTML
    const container = document.createElement('div');
    container.innerHTML = OVERLAY_HTML;
    this.shadow.appendChild(container);

    this.setupResultContent(payload);
    document.body.appendChild(this.host);
  }

  private setupResultContent(payload: ShowResult['payload']) {
    const titleEl = this.shadow!.getElementById('title')!;
    const contentEl = this.shadow!.getElementById('content')!;

    titleEl.textContent = payload.title;

    if (payload.format === 'image') {
      contentEl.classList.add('image-content');
      const img = document.createElement('img');
      img.src = payload.content;
      img.alt = payload.title;
      contentEl.appendChild(img);
    } else {
      contentEl.textContent = payload.content;
    }

    // Event handlers
    this.shadow!.getElementById('close-btn')!.addEventListener('click', () => this.hide());
    const copy = this.shadow!.getElementById('copy-btn')!;
    if (payload.filename) {
      copy.title = '下载二维码';
      copy.style.fontSize = '13px';
      copy.textContent = '下载 PNG';
      copy.addEventListener('click', () => {
        const link = document.createElement('a');
        link.download = payload.filename!;
        link.href = payload.content;
        link.click();
      });
    } else {
      copy.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(payload.content);
          this.showToast('已复制到剪贴板');
        } catch {
          this.showToast('复制失败，请手动复制');
        }
      });
    }

    // ESC key to close
    this.removeEscHandler();
    this.escHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        this.hide();
      }
    };
    document.addEventListener('keydown', this.escHandler);

    // Keep QR codes visible until the user has scanned or downloaded them.
    this.clearAutoHide();
    if (!payload.filename) this.autoHideTimer = setTimeout(() => this.hide(), 5000);
  }

  private swapToResult(payload: ShowResult['payload']) {
    if (!this.shadow) return;

    // Replace the loading content with result HTML
    const oldContainer = this.shadow.querySelector('div');
    if (oldContainer) {
      oldContainer.remove();
    }

    const container = document.createElement('div');
    container.innerHTML = OVERLAY_HTML;
    this.shadow.appendChild(container);

    this.isLoading = false;
    this.setupResultContent(payload);
  }

  showLoading() {
    this.cleanup();

    this.host = document.createElement('div');
    this.host.id = 'script-chrome-overlay-host';
    this.shadow = this.host.attachShadow({ mode: 'closed' });
    this.isLoading = true;

    const style = document.createElement('style');
    style.textContent = OVERLAY_STYLES;
    this.shadow.appendChild(style);

    const container = document.createElement('div');
    container.innerHTML = `
      <div class="overlay">
        <div class="header">
          <h3>Script Chrome</h3>
        </div>
        <div class="loading">
          <div class="loading-spinner"></div>
          <span>处理中...</span>
        </div>
      </div>
    `;
    this.shadow.appendChild(container);
    document.body.appendChild(this.host);
  }

  hide() {
    if (this.host && this.shadow) {
      const overlay = this.shadow.getElementById('overlay');
      if (overlay) {
        overlay.style.animation = 'fadeOut 0.2s ease-out forwards';
        const host = this.host;
        setTimeout(() => { if (this.host === host) this.cleanup(); }, 200);
      } else {
        this.cleanup();
      }
    }
  }

  private cleanup() {
    this.clearAutoHide();
    this.removeEscHandler();
    if (this.host) {
      this.host.remove();
      this.host = null;
      this.shadow = null;
      this.isLoading = false;
    }
  }

  private clearAutoHide() {
    if (this.autoHideTimer) {
      clearTimeout(this.autoHideTimer);
      this.autoHideTimer = null;
    }
  }

  private removeEscHandler() {
    if (this.escHandler) {
      document.removeEventListener('keydown', this.escHandler);
      this.escHandler = null;
    }
  }

  private showToast(message: string) {
    if (!this.shadow) return;
    const toast = this.shadow.getElementById('toast');
    if (toast) {
      toast.textContent = message;
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 2000);
    }
  }

  notifyAutoCopy() {
    this.showToast('已自动复制');
  }
}
