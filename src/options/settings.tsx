import { readShortcuts, shortcutRows } from '../shared/shortcuts';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Check, CheckCheck, ChevronRight, CodeXml, ExternalLink, History, Keyboard, MousePointer2,
  EyeOff, ScanText, Settings2, Sparkles, TextCursorInput } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { GlassLayer } from '@/components/liquid-glass/glass-layer';
import { GlassTabs } from '@/components/liquid-glass/glass-tabs';
import { actions, MENU_PREF, SHORTCUT_PREF, shortcutActions } from '../shared/actions';
import '../shared/glass.css';
import './settings.css';
import { useDecodeShortcut } from '../shared/use-decode-shortcut';

const pages = [
  ['menus', '右键菜单', MousePointer2], ['decode', '页面解码', ScanText],
  ['shortcuts', '快捷键', Keyboard], ['history', '最近记录', History],
  ['api', 'AI 配置', Sparkles], ['scripts', '自定义脚本', CodeXml], ['general', '通用设置', Settings2],
] as const;
type Notify = (text: string) => void;

function usePreference<T>(key: string, initial: T, notify: Notify) {
  const [value, setValue] = useState<T>(initial);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const refresh = async () => {
      const saved = await chrome.storage.local.get(key);
      setValue((saved[key] as T | undefined) ?? initial);
      setLoaded(true);
    };
    const changed = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === 'local' && changes[key]) setValue((changes[key].newValue as T | undefined) ?? initial);
    };
    chrome.storage.onChanged.addListener(changed);
    void refresh();
    return () => chrome.storage.onChanged.removeListener(changed);
  }, [key]);
  const save = async (next: T) => {
    setValue(next);
    try {
      await chrome.storage.local.set({ [key]: next });
    } catch {
      setValue(value);
      notify('保存失败，请重试');
    }
  };
  return [value, save, loaded] as const;
}

function Navigation({ current }: { current: string }) {
  return <>
    <div className="brand"><img width="42" height="42" src="/icons/icon-48.png" alt="" />
      <div>Script Chrome<small>扩展设置</small></div>
    </div>
    <nav aria-label="设置分类">{pages.map(([id, label, Icon]) =>
      <a key={id} data-glass-host={current === id ? '' : undefined} data-tab={id} href={'#' + id} aria-current={current === id ? 'page' : undefined}>
        {current === id && <GlassLayer swell={false} blur={8} tint={0.55}
          optics={{ bendMode: 'bezel', rimShine: 0.75, shadow: 0.65, dark: { tintColor: '#277086' } }}/>}
        <Icon size={18} />{label}{current === id && <ChevronRight size={15} className="nav-arrow" />}
      </a>)}</nav>
  </>;
}

const menuTabs = [
  { value: 'selection', label: '选中文本' },
  { value: 'image', label: '图片' },
  { value: 'page', label: '链接与网页' },
];

function Menus({ notify }: { notify: Notify }) {
  const [hidden, save, ready] = usePreference<string[]>(MENU_PREF, [], notify);
  const [context, setContext] = useState('selection');
  const items = actions.filter(a => a.context === context || (context === 'page' && a.context === 'link'));
  const visible = items.filter(a => !hidden.includes(a.id)).length;
  const all = visible === items.length;
  const groups = [...new Set(items.map(a => a.group))];
  return <section className="card">
    <div className="row"><h2>右键菜单</h2><span className="count">{visible} / {items.length} 项已显示</span></div>
    <p className="note">按右键位置选择要显示的工具。更改立即保存，不影响快捷键。</p>
    <div className="row toolbar">
      <GlassTabs highlightClassName="segment-lens" aria-label="右键位置" options={menuTabs} value={context} onValueChange={setContext} />
      <GlassButton size="md" icon={all ? <EyeOff/> : <CheckCheck/>} iconPosition="start" disabled={!ready}
        onClick={() => save(all ? [...hidden, ...items.map(a => a.id)] : hidden.filter(id => !items.some(a => a.id === id)))}>
        {all ? '全部隐藏' : '全部显示'}
      </GlassButton>
    </div>
    {groups.map(group => <fieldset key={group} className="tool-group">
      <legend>{group}</legend><div className="tool-grid">
      {items.filter(a => a.group === group).map(item =>
        <label key={item.id} className="tool">
          <input type="checkbox" disabled={!ready} checked={!hidden.includes(item.id)}
            onChange={e => save(e.target.checked ? hidden.filter(id => id !== item.id) : [...hidden, item.id])}/>
          <span className="tick"><Check size={14} strokeWidth={3}/></span>{item.title}
        </label>)}
      </div>
    </fieldset>)}
  </section>;
}

function PageDecode() {
  const shortcut = useDecodeShortcut();
  return <section className="card">
    <h2>页面编码识别</h2>
    <p className="note">在编码文本旁显示解码结果，点击结果即可复制。原文会保留。</p>
    <div className="feature-row">
      <span>按快捷键扫描当前网页<small>每次只扫描已加载的内容。再次按键重新扫描，按 Esc 清除标注。</small></span>
      <kbd>{shortcut}</kbd>
    </div>
    <div className="demo">
      <span><TextCursorInput size={16}/> 显示示例</span>
      <div><code>SGVsbG8=</code><span className="sample">Base64　Hello</span></div>
      <div><code>48656c6c6f</code><span className="sample">Hex　Hello</span></div>
    </div>
    <p className="note">在「快捷键」中将任意一组按键绑定到「识别本页编码文本」。默认使用快捷键 11。</p>
    <GlassButton icon={<Keyboard/>} iconPosition="start" onClick={() => { location.hash = 'shortcuts'; }}>设置快捷键</GlassButton>
    <p className="note">本地识别 Base64、Hex、URL 编码、Unicode 转义、数字 HTML 实体和二进制。跳过输入区，不调用 AI，不自动复制或保存记录。</p>
  </section>;
}

function Shortcuts({ notify }: { notify: Notify }) {
  const [bindings, save, ready] = usePreference<Record<string, string>>(SHORTCUT_PREF, {}, notify);
  const [commands, setCommands] = useState<ReturnType<typeof shortcutRows> | null>(null);
  const edge = navigator.userAgent.includes('Edg/');
  const browser = edge ? 'Edge' : 'Chrome';
  const shortcutsUrl = edge ? 'edge://extensions/shortcuts' : 'chrome://extensions/shortcuts';
  useEffect(() => {
    const refresh = () => readShortcuts().then(setCommands);
    void refresh();
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, []);
  return <section className="card">
    <div className="row"><h2>快捷键</h2>
      <GlassButton id="edit-shortcuts" material="tinted" className="glass-primary" icon={<ExternalLink/>}
        onClick={() => { void chrome.tabs.create({ url: shortcutsUrl }); }}>在 {browser} 中修改</GlassButton>
    </div>
    <p className="note">在此选择每组按键执行的功能。要更换按键，请在 {browser} 中按编号找到对应项。</p>
    {commands?.some(c => !c.registered) && <div className="feature-row" role="alert">
      <span>浏览器尚未注册全部快捷键<small>请重新加载扩展，然后刷新需要使用快捷键的网页。</small></span>
      <button className="btn btn-secondary" onClick={() => chrome.runtime.reload()}>重新加载扩展</button>
    </div>}
    {(commands ?? shortcutRows([])).map(c => {
      const id = c.name;
      const value = bindings[id] ?? id;
      return <label className="command" key={id}>
        <span>快捷键 {c.slot}</span><kbd>{!commands ? '读取中' : !c.registered ? '未注册' : c.shortcut || '未设置'}</kbd>
        <select disabled={!ready} value={value} aria-label={'快捷键 ' + c.slot + ' 的功能'} onChange={e => save({...bindings, [id]: e.target.value})}>
          {shortcutActions.map(a => <option value={a.id} key={a.id}>{a.title}</option>)}
          <option value="">不执行操作</option>
        </select>
      </label>;
    })}
    <div className="row reset"><span className="muted">AI 操作会将选中文本发送给已配置的服务。</span>
      <button className="btn btn-secondary" onClick={() => save({})}>恢复默认功能</button></div>
  </section>;
}

function trackReflection(frame: HTMLElement) {
  const enabled = matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)');
  let lit: HTMLElement | null = null;
  let pending = 0;
  function clear() {
    cancelAnimationFrame(pending);
    lit?.style.removeProperty('--reflection');
    lit = null;
  }
  frame.addEventListener('pointerleave', clear);
  frame.addEventListener('pointermove', event => {
    if (!enabled.matches || !(event.target instanceof Element)) return;
    const panel = event.target.closest<HTMLElement>('.card, #navigation');
    if (panel !== lit) clear();
    if (!panel) return;
    lit = panel;
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => {
      const { left, right, top, bottom } = panel.getBoundingClientRect();
      const { clientX: x, clientY: y } = event;
      if (Math.min(x - left, right - x, y - top, bottom - y) < 155) {
        panel.style.setProperty('--reflection', (x - left) + 'px ' + (y - top) + 'px');
      } else {
        panel.style.removeProperty('--reflection');
      }
    });
  });
}

export function initSettings(notify: Notify) {
  trackReflection(document.querySelector<HTMLElement>('.settings-frame')!);
  const nav = createRoot(document.getElementById('navigation')!);
  const preferences = createRoot(document.getElementById('preferences')!);
  const render = () => {
    const current = pages.find(([id]) => id === location.hash.slice(1))?.[0] ?? 'menus';
    nav.render(<Navigation current={current}/>);
    preferences.render(current === 'menus' ? <Menus notify={notify}/> :
      current === 'decode' ? <PageDecode/> :
      current === 'shortcuts' ? <Shortcuts notify={notify}/> : null);
    document.querySelectorAll('.tab-content').forEach(panel => panel.classList.toggle('active', panel.id === 'tab-' + current));
    window.scrollTo(0, 0);
  };
  window.addEventListener('hashchange', render);
  render();
}
