import { createRoot } from 'react-dom/client';
import { ChevronRight, History, Keyboard, MousePointer2, ScanText, Settings2 } from 'lucide-react';
import { GlassLayer } from '@/components/liquid-glass/glass-layer';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { useDecodeShortcut } from '../shared/use-decode-shortcut';
import '../shared/glass.css';
import './popup.css';

const open = (hash: string) => { void chrome.tabs.create({ url: chrome.runtime.getURL('src/options/index.html#' + hash) }); };

function Popup() {
  const shortcut = useDecodeShortcut();
  return <>
    <div className="top">
      <div className="brand"><img src="/icons/icon-48.png" width="38" height="38" alt=""/>Script Chrome</div>
      <GlassButton className="w-10 !px-0" aria-label="通用设置" icon={<Settings2/>} onClick={() => open('general')}/>
    </div>
    <div className="feature-row" data-glass-host="">
      <GlassLayer swell={false} blur={9} tint={0.52} optics={{
        bendMode: 'bezel', bendDepth: 0.32, rimShine: 0.85, dispersion: 0.35,
        frostEdge: 0.4, shadow: 0.7, dark: { tintColor: '#102b49', tint: 0.7 },
      }}/>
      <ScanText aria-hidden="true" size={23}/>
      <span>识别本页编码文本<small>每按一次，扫描一次</small></span>
      <kbd>{shortcut}</kbd>
    </div>
    <div className="quick">
      <GlassButton className="w-full" icon={<MousePointer2/>} iconPosition="start" onClick={() => open('menus')}>右键菜单</GlassButton>
      <GlassButton className="w-full" icon={<Keyboard/>} iconPosition="start" onClick={() => open('shortcuts')}>快捷键</GlassButton>
    </div>
    <GlassButton className="w-full glass-primary" material="tinted" icon={<History/>} iconPosition="start" onClick={() => open('history')}>最近处理记录</GlassButton>
    <button className="detail" onClick={() => open('decode')}>页面解码使用说明<ChevronRight size={14}/></button>
  </>;
}
createRoot(document.querySelector('#popup')!).render(<Popup/>);
