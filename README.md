# Script Chrome

在 Chrome 和 Edge 里直接处理网页上的编码文本和二维码。选中一段文字可以逐层解码，按 **Alt + Shift + P** 可以一次找出整页的编码片段，在原文旁查看结果。

**[下载最新版](https://github.com/Timor88/script-chrome/releases/latest)** · [直接下载 v1.0.3 扩展包（ZIP）](https://github.com/Timor88/script-chrome/releases/download/v1.0.3/script-chrome-v1.0.3.zip) · [免编译安装](#安装)

文本编解码和二维码工具在本机运行，最近处理记录默认关闭。

[快速体验](#快速体验) · [快捷键](#快捷键) · [右键菜单](#右键菜单) · [数据与隐私](#数据与隐私) · [开发与测试](#开发与测试)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/menus-dark.png">
  <img src="docs/menus.png" width="960" alt="Script Chrome 设置页，可按选中文本、图片、链接与网页分别配置右键菜单">
</picture>

[查看弹窗](docs/popup.png) · [浅色设置页](docs/menus.png) · [深色设置页](docs/menus-dark.png) · [快捷键设置页](docs/shortcuts.png)

## 安装

### 免编译安装（推荐）

Chrome 和 Edge 使用同一个扩展包，无需安装 Git、Node.js 或 npm。

1. 打开[最新版发布页](https://github.com/Timor88/script-chrome/releases/latest)，在 **Assets** 中下载以 `script-chrome-v` 开头的 ZIP 扩展包，例如 [script-chrome-v1.0.3.zip](https://github.com/Timor88/script-chrome/releases/download/v1.0.3/script-chrome-v1.0.3.zip)。`Source code` 是源码，`.sha256` 是校验文件。
2. 将 ZIP 解压到固定位置。浏览器会从这个文件夹加载扩展，安装后请勿移动或删除它。
3. 在地址栏输入 `chrome://extensions/`（Chrome）或 `edge://extensions/`（Edge），开启「开发者模式」。
4. 点击「加载已解压的扩展程序」，选择解压后能直接看到 **`manifest.json`** 的文件夹。
5. 刷新安装前已打开的网页。在工具栏固定 Script Chrome，点击扩展图标即可查看快捷键或进入设置。

**更新已安装的扩展**　从[最新版发布页](https://github.com/Timor88/script-chrome/releases/latest)下载新扩展包，将解压后的文件覆盖到原安装目录。确认 `manifest.json` 仍在原位置，然后在扩展管理页点击 Script Chrome 的「重新加载」，再刷新目标网页。

<details>
<summary>从源码构建（开发者）</summary>

准备好 Git、Node.js（推荐 22.12 或更高版本）和 npm。在终端运行以下命令。

```bash
git clone https://github.com/Timor88/script-chrome.git
cd script-chrome
npm ci
npm run build
```

按上方第 3–5 步操作，加载构建生成的 **`dist/`** 目录。

更新源码版时，在项目目录依次运行 `git pull --ff-only`、`npm ci` 和 `npm run build`。回到扩展管理页，点击 Script Chrome 的「重新加载」，再刷新目标网页。

</details>

## 快速体验

在允许扩展运行的普通网页上试试下面的例子。macOS 上用 `Option`（`⌥`）代替 `Alt`。

| 想做什么 | 操作 | 结果 |
| --- | --- | --- |
| 解码选中的一段文字 | 选中 `534756736247383d`，按 `Alt + Shift + D` | 先从 Hex 得到 `SGVsbG8=`，再从 Base64 得到 `Hello` |
| 找出页面中的编码 | 不用选中文字，按 `Alt + Shift + P` | 在 `SGVsbG8=` 等片段旁显示解码结果，点击标注即可复制 |
| 分享文字或网页 | 按 `Alt + Shift + Q` | 有选区时为选中文本生成二维码，否则使用当前网址 |
| 读取屏幕上的二维码 | 让二维码完整显示在网页内，按 `Alt + Shift + S` | 在浮窗显示识别结果，链接不会自动打开 |

按 `Esc` 可关闭结果浮窗并清除页面标注。

### 页面编码识别

**每按一次，扫描一次。** 打开网页或滚动加载新内容时不会自动扫描。再次按快捷键会清除旧标注并扫描当前已加载的内容。原文保持不变，结果不会自动复制、写入最近记录或发送给 AI。

页面识别支持 Base64、Hex、URL 编码、Unicode 转义、数字 HTML 实体和用空格分隔的二进制字节，最多尝试 6 层。它会跳过输入框和可编辑区域，每页最多标注 150 个文本节点，每个节点最多显示 5 个结果。

如果编码被网页拆成多个元素，或片段过长、格式不明确，可以选中完整片段，右键选择 **Script Chrome → 自动识别解码**。选区解码最多尝试 10 层，还能识别 JWT 和命名 HTML 实体。

## 快捷键

扩展提供 11 组快捷键。**执行什么功能**在扩展内选择，**按哪几个键**在浏览器中设置。

1. 点击扩展图标 →「快捷键」，在对应编号的下拉框中选择功能。更改立即保存。
2. 点击「在 Chrome 中修改」或「在 Edge 中修改」，在 Script Chrome 下找到相同编号，录入按键组合。
3. 返回普通网页试按。比如把快捷键 1 的功能改成「识别本页编码文本」，保留原按键后，`Alt + Shift + D` 就会扫描当前页面。

| 编号 | 默认功能 | 建议按键 |
| --- | --- | --- |
| 1 | 自动识别解码选中文本 | `Alt + Shift + D` |
| 2 | 生成二维码 | `Alt + Shift + Q` |
| 3 | 扫描可见区域二维码 | `Alt + Shift + S` |
| 4 | 打开最近处理记录 | 未设置 |
| 5、6 | JSON 格式化、文本统计 | 未设置 |
| 7、8 | Base64 编码、解码 | 未设置 |
| 9、10 | URL 编码、解码 | 未设置 |
| 11 | 识别本页编码文本 | `Alt + Shift + P` |

「恢复默认功能」只重置功能分配。选择「不执行操作」可以停用某组功能。要释放按键组合，请在浏览器中删除对应绑定。

<details>
<summary>快捷键没有反应，或设置页显示「未注册」「未设置」</summary>

- **未注册**　重新加载扩展，重新打开设置页，再刷新目标网页。
- **未设置**　在 `chrome://extensions/shortcuts` 或 `edge://extensions/shortcuts` 指定未被占用的组合。以设置页实际显示的按键为准。
- **弹窗显示「未绑定」**　确认至少有一组已设置按键的快捷键对应「识别本页编码文本」。默认是第 11 组。
- **仅部分网页无反应**　确认扩展有权访问该站点。浏览器内部页面无法运行普通网页的内容脚本。

</details>

## 右键菜单

点击扩展图标 →「右键菜单」，按「选中文本」「图片」「链接与网页」分别勾选工具，也可以一次显示或隐藏当前分类的全部项目。设置立即保存，隐藏菜单项不会解除快捷键。

| 右键位置 | 可用操作 |
| --- | --- |
| 选中的编码文本 | 自动识别解码，或指定 Base64、Hex、URL、HTML Entities、Unicode Escape、Binary、Punycode 编解码，也可执行 ROT13 |
| 选中的 JWT | 查看 Header、Payload 和时间信息，不验证签名 |
| 选中的 JSON 或普通文本 | 格式化 JSON，统计字符、中文字符、UTF-8 字节、单词、行和段落 |
| 选中的混合文本 | AI 解码，或用 AI 清洗链接、识别提取码、补全链接前缀 |
| 选区、链接或网页空白处 | 为对应的文字、链接或当前网页生成二维码 |
| 网页图片 | 识别二维码、OCR 识别中英文，或使用 Google Lens 和 TinEye 以图搜图 |

自动识别解码会过滤非 ASCII 字符并合并连续空白。若原文中的中文或空格需要保留，建议只选中编码片段，或手动指定解码格式。

### 二维码

- **生成**　右键选择「生成二维码」「为链接生成二维码」或「为当前网页生成二维码」。浮窗会保持打开，可直接扫码或点击「下载 PNG」保存。
- **识别**　同屏有多个二维码时，右键点击目标图片，选择「识别二维码」。遇到画布或背景图时，用 `Alt + Shift + S` 扫描网页可见区域。

## 数据与隐私

| 功能 | 默认行为与设置 |
| --- | --- |
| 页面编码识别 | 按键触发，仅在本机扫描。点击标注才会复制结果 |
| 手动处理文本 | 默认自动复制结果。可在「通用设置」中取消「自动复制处理结果到剪贴板」并保存 |
| 二维码识别 | 扫描可见区域时会临时截取当前标签页。跨域图片无法直接读取时，会从截图中裁出目标图片。截图不会上传或写入记录 |
| 最近处理记录 | 默认关闭。开启后保存在本机，可复制、逐条删除或清空 |
| AI 解码、AI 清洗链接 | 将完整选区发送到配置的服务。仅这两项需要 API Key |
| 以图搜图 | 将图片地址发送给 Google Lens 和 TinEye。需要登录才能访问的图片可能无法搜索 |

### 最近处理记录

点击扩展图标 →「最近处理记录」，勾选「保存处理记录」。扩展会按时间倒序保留最近 **50 条**成功的文本结果，包括二维码识别、OCR 和 AI 的文本结果。无痕窗口、错误提示、图片和超过 16,000 字符的结果会被跳过。

**清空记录**后仍会记录新结果。**关闭保存**会清除已有记录并停止保存。处理令牌、私人链接等内容前，请检查自动复制和记录设置。

### 配置 AI 服务

点击扩展弹窗右上角的设置按钮，在侧栏选择「AI 配置」。选择提供商，填写 API Key，核对 Model 和 Base URL 后保存。API Key、设置和自定义脚本均保存在浏览器的 `chrome.storage.local` 中。

| 提供商 | Model 留空时使用的值 | Base URL |
| --- | --- | --- |
| OpenAI | `gpt-4o-mini` | `https://api.openai.com/v1` |
| DeepSeek | `deepseek-chat` | `https://api.deepseek.com` |

切换提供商时，页面只自动更新 Base URL。切换到 DeepSeek 后，请清空预填的 `gpt-4o-mini` 或手动填写模型名，并换用对应的 API Key。扩展会自动追加 `/chat/completions`，请省略该路径和末尾的斜杠。

## 已知限制

- **自定义脚本**　在设置页可新建、编辑、启停脚本，或导入和导出 JSON。只有启用了对应类型的脚本，右键菜单才会显示脚本分组。当前脚本运行器使用 `new Function`，扩展的内容安全策略会阻止执行，内置示例也受影响。
- **OCR 识别**　Tesseract.js 需要额外加载 Worker、WebAssembly 和语言数据，网络限制或内容安全策略可能导致资源加载失败。
- **界面样式**　弹窗、设置页和网页浮窗跟随系统切换浅色与深色。浏览器原生右键菜单的外观由浏览器控制。

## 开发与测试

| 命令 | 用途 |
| --- | --- |
| `npm run dev` | 监听文件变化并重新构建到 `dist/` |
| `npm run build` | 完整构建扩展 |
| `npm run typecheck` | 检查 TypeScript 类型 |
| `npm test` | 运行 Vitest 单元测试 |
| `npm run test:watch` | 修改代码时自动重跑测试 |

开发时，构建完成后在扩展管理页重新加载 Script Chrome，再刷新测试网页。

- **新增文本工具**　在[文本处理器目录](src/processors/text/)实现逻辑，在[菜单常量](src/shared/constants.ts)、[功能列表](src/shared/actions.ts)和[处理器映射](src/processors/index.ts)中注册同一 ID。菜单和快捷键共用功能列表。
- **界面**　设置页和弹窗使用 React 19、Tailwind CSS 4 和 [Liquid Glass UI](https://liquidglass.onemorethink.dev/llms.txt)。[背景图](public/tide.svg)和玻璃组件随扩展本地打包，组件授权见 [MIT 许可](public/Liquid-Glass-LICENSE.txt)。WebGL 2 不可用时使用 CSS 样式。网页浮窗使用独立的 Shadow DOM 样式。
