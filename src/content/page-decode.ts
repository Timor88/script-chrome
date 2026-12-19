import { findEncodedText } from '../processors/text/page-decode';

const excluded = 'script,style,noscript,template,textarea,input,select,button,svg,canvas,iframe,[contenteditable],[role="textbox"],[hidden],[aria-hidden="true"],#script-chrome-overlay-host';
const maxAnnotations = 150;

function annotate(node: Text, results: ReturnType<typeof findEncodedText>) {
  const host = document.createElement('span');
  host.setAttribute('data-script-chrome-decode', '');
  const root = host.attachShadow({ mode: 'closed' });
  const sheet = document.createElement('style');
  sheet.textContent = `
    :host {all:initial;display:inline;direction:ltr;color-scheme:light dark}
    button {
      appearance:none;font:500 13px/1.6 system-ui;color:light-dark(#064c52,#e4fffb);
      background:linear-gradient(125deg,light-dark(#f1fffcfa,#143955fa),light-dark(#c4f6f3eb,#11464aef));
      border:1px solid light-dark(#70c4bf,#54b9b3);border-radius:12px;padding:1px 9px;margin:0 4px;
      vertical-align:middle;max-width:min(42rem,90vw);text-align:left;white-space:pre-wrap;
      overflow-wrap:anywhere;cursor:pointer;box-shadow:inset 0 1px #ffffff80,0 2px 6px #17484417;
    }
    button:hover, button:focus-visible {outline:2px solid currentColor;outline-offset:1px}
    small {font:600 10px/1.5 system-ui;letter-spacing:.03em;color:light-dark(#16626a,#88f5e8);margin-right:6px}
    @media (prefers-reduced-transparency:reduce), (prefers-contrast:more), (forced-colors:active) {
      button {background:ButtonFace;color:ButtonText;border-color:ButtonText}
      small {color:inherit}
    }
  `;
  root.append(sheet);
  for (const result of results) {
    const button = document.createElement('button');
    button.type = 'button';
    const tag = document.createElement('small');
    tag.textContent = result.type;
    button.append(tag, result.text);
    button.title = '点击复制解码结果';
    button.addEventListener('click', async event => {
      event.preventDefault();
      event.stopPropagation();
      try {
        await navigator.clipboard.writeText(result.text);
        tag.textContent = '已复制';
      } catch {
        tag.textContent = '复制失败';
      }
      setTimeout(() => { tag.textContent = result.type; }, 1600);
    });
    root.append(button);
  }
  node.after(host);
  return host;
}

export class PageDecoder {
  private marks: HTMLElement[] = [];
  private pending?: number;

  clear() {
    if (this.pending !== undefined) cancelIdleCallback(this.pending);
    this.pending = undefined;
    for (const mark of this.marks) mark.remove();
    this.marks = [];
  }

  scan(onComplete: (count: number) => void) {
    this.clear();
    // Snapshot the current text once. Later DOM changes wait for another shortcut.
    const snapshot: { node: Text; source: string }[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let item = walker.nextNode(); item; item = walker.nextNode()) {
      const node = item as Text;
      if (node.length < 4 || node.length > 32000 || !node.parentElement ||
          node.parentElement.isContentEditable || node.parentElement.closest(excluded)) continue;
      snapshot.push({ node, source: node.data });
    }

    let index = 0;
    let count = 0;
    const processBatch = () => {
      this.pending = undefined;
      const end = performance.now() + 6;
      while (index < snapshot.length && this.marks.length < maxAnnotations) {
        if (performance.now() >= end) {
          this.pending = requestIdleCallback(processBatch, { timeout: 150 });
          return;
        }
        const { node, source } = snapshot[index++];
        if (!node.isConnected || node.data !== source || !node.parentElement) continue;
        const results = findEncodedText(source);
        if (!results.length || !node.parentElement.getClientRects().length) continue;
        this.marks.push(annotate(node, results));
        count += results.length;
      }
      onComplete(count);
    };
    processBatch();
  }
}
