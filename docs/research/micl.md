# MICL 10.0.0 调研档案

> 调研日期：2026-12-29 · 样本：GitHub `henkpb/micl`（v10.0.0，2026-09-26 发布；MIT）+ npm `material-inspired-component-library` + 线上 Showcase（henkpb.github.io/micl）
> 说明：任务给出的 `micl.dev` 在当前网络不可达；本档案以仓库 README、SCSS 源码、`dist/micl.css`、主题文件与 M3 规范交叉核对。
> 一句话定位：**用原生 HTML 元素 + 现代 CSS 实现 Material 3 Expressive 的零运行时组件库**——31 个组件、11 套配色 × 6 种对比度方案、全库 JS 约 14 kB（min+gzip）。

## 1. 设计哲学与定位

一句话：MICL 把 Material 3 Expressive 的视觉与交互规范，改用「原生元素 + CSS 平台能力 + 少量 JS」重写，证明不靠框架、不靠自定义元素也能做出完整的现代组件库。

三条原则：

1. **原生元素即组件**：对话框就是 `<dialog>`，进度条就是 `<progress>`，菜单就是 popover，导航栏就是 `<nav>`；表单直接用浏览器 Constraint Validation API；禁用卡片用原生 `inert`；焦点陷阱由原生 dialog 提供。README 原话："No custom elements, no framework, no runtime dependencies, and for most components no JavaScript at all."
2. **平台能力优先于 JS**：typed `attr()`、注册 `@property`、container style queries、`clip-path: shape()`、anchor positioning、`interpolate-size`、`:has()`、`command`/`commandfor`、`closedby`。README 的原话是「typed attr() 把 `<progress value>` 与 `aria-valuenow` 变成可动画的 CSS 值」。
3. **规范命名 + 三层令牌 + 多方案可访问**：`--md-ref-*` → `--md-sys-*` → `--md-comp-*`；每个组件令牌都回退到系统令牌；每套主题内置 light / dark / medium contrast / high contrast 六方案；`prefers-reduced-motion` 与 `forced-colors` 全局覆盖。

背景与规模：Google 的 `material-web` 进入维护模式、M3 Expressive 未上 Web，MICL 走相反的 CSS-first 路线（README 自述）。v10.0.0 共 31 个组件（新增 Button group、Split button）、11 套配色（airblue、barnred、citrine、gray、greenery、hermana、illuminating、magenta、mocha、olivegreen、peri），每套 6 个方案文件；版本迭代极快（1.1.0 于 2025-08 → 10.0.0 于 2026-09）。

对顺码的意义：它是「原生元素优先」「reduced-motion 令牌归零」「48px 命中区」「令牌回退链」「高对比方案」五个机制的最佳样本；视觉语言（M3 Expressive）与 56px 默认高度不宜照搬。

## 2. 度量体系

基础刻度（`foundations/base/index.scss` 与 `styles/statelayer.scss`）：

| 项目 | 取值 | 说明 |
| --- | --- | --- |
| 内边距令牌 | `--md-sys-padding-xxs/xs/s/m/l/xl/xxl` = 4 / 8 / 12 / 16 / 20 / 24 / 28px | 7 档，4px 原子 |
| 图标 | `--md-sys-icon-size: 24px` | 按钮内图标 20 / 24 / 32 / 40px 随尺寸 |
| 命中目标 | `--md-sys-state-target-size: 48px` | 用 `::before` 把命中区扩到 48px，视觉可更小 |
| 状态层 | layer-size 40px | 状态层/裁切尺寸 |
| 按钮高度 | xs 32 / s 40 / m 56 / l 96 / xl 136px | 内边距 12/16/24/48/64px，gap 4/8/8/12/16px |
| 列表项高度 | 单行 56 / 双行 72 / 三行 88px | block padding 10px，inline padding 16px |
| 导航栏 | 容器 64px，激活指示器高 32px、偏移 6px | `micl-navigationbar` |
| Snackbar | 单行 48px | 另有 64px 等档 |
| 侧边面板标题 | 40px | `micl-sidesheet` |
| 头像 / 主图 | 40px / 56px（大视频 64px） | 列表 leading 区 |
| 圆角 | none 0 / xs 4 / s 8 / m 12 / l 16 / l-increased 20 / xl 28 / xl-increased 32 / xxl 48 / full 50% | 15 个 corner 值（含方向变体） |
| 高度层级 | elevation level 0–5 | 0 无阴影；1–5 各两层阴影，30% / 15% 不透明度 |
| 状态层不透明度 | hover 8% / focus 10% / pressed 10% / dragged 16% / disabled 38% | 遮罩 32%，ripple 750ms |
| 焦点指示器 | 厚 3px，内偏移 -3px，外偏移 2px，色取 secondary | `statelayer.scss` |
| 动效时长 | 16 档：50 / 100 / 150 / 200 / 250 / 300 / 350 / 400 / 450 / 500 / 550 / 600 / 700 / 800 / 900 / 1000ms | short1 → extra-long4 |
| 断点 | compact ≤599 / medium 600–839 / expanded 840–1199 / large 1200–1599 / xlarge ≥1600px | `foundations/layout/_tokens.scss` |
| 窗口与分栏 | 边距 16px（compact）/ 24px；分栏间距 24px（堆叠 8px）；固定栏 360px（expanded）/ 412px（large）；卡片边距 8px | 带 `env(safe-area-inset-*)` |

要点：48px 目标不是靠把控件做大，而是靠透明 `::before` 命中层；56/72/88px 的列表是 M3 规范高度，对顺码的高信息密度偏松。

## 3. 令牌架构

三层：`--md-ref-*`（参考：字体族、字重）→ `--md-sys-*`（系统：颜色、形状、动效、状态、阴影、内边距、布局）→ `--md-comp-*`（组件）。

- **v9.0.0 的关键改名**：所有组件级自定义属性从 `--md-sys-*` 改名为 `--md-comp-*`；系统级仍用 `--md-sys-*`。组件样式里常见回退链：`var(--md-comp-dialog-container-shape, var(--md-sys-shape-corner-extra-large))`、`var(--md-comp-list-item-one-line-container-height, 56px)`、`var(--md-comp-list-item-hover-state-layer-opacity, var(--md-sys-state-hover-state-layer-opacity, 8%))`。
- **颜色令牌 49 个 / 方案**（`themes/olivegreen/light.css` 实测 49 条 `--md-sys-color-*`）：primary / secondary / tertiary（各带 container、on-*、fixed、fixed-dim、on-fixed、on-fixed-variant）、error（error、on-error、error-container、on-error-container）、background / on-background、surface、surface-dim / bright、surface-container-lowest/low/default/high/highest、surface-variant、surface-tint、on-surface、on-surface-variant、outline、outline-variant、inverse-surface / on-inverse-surface / inverse-primary、scrim、shadow。值用现代 `rgb(r g b)` 写法，如 `.light { --md-sys-color-primary: rgb(90 99 30); }`。
- **方案类**：`light`、`light-medium-contrast`、`light-high-contrast`、`dark`、`dark-medium-contrast`、`dark-high-contrast`；类挂在 `<body>` 或任意祖先上，切换类即全页换色，挂在局部元素上只影响子树。11 套主题 × 6 方案 = 66 个方案文件。
- **系统令牌**：
  - 形状 15 个（见 §2），如 `--md-sys-shape-corner-medium: 12px`、`extra-large: 28px`。
  - 动效 16 个时长 + 12 个 Expressive/Standard 方案（各带回退的 `-duration`）+ 10 条经典 easing + `--md-sys-motion-path: linear`。
  - 状态 13 个（目标尺寸、状态层不透明度、焦点偏移、遮罩、ripple 等）。
  - 阴影 6 级，用 `rgb(from var(--md-sys-color-shadow) r g b / 0.3)` 由单一 shadow 色派生。
  - 字体：`--md-ref-typeface-plain/brand: Google Sans, system-ui, sans-serif`，字重 400 / 500 / 700。
- **组件令牌命名**：`--md-comp-<component>-<part>-<property>`，如 `--md-comp-dialog-min-width`、`--md-comp-list-item-leading-space`、`--md-comp-list-item-container-hovered-expressive-shape`、`--md-comp-progress-indicator-*`（10.0.0 改用 `md.comp.progress-indicator.*` 命名方案）。组件 README 逐个列出自定义点。
- **主题来源**：按 M3 自定义品牌色指南生成（外部工具），再写成上述方案类。
- **选择器**：只有类选择器（`.light`、`.dark`…），没有 `[data-theme]`，也没有 `data-*` 状态协议；状态用原生属性（`:checked`、`[aria-pressed]`、`:popover-open`、`[open]`、`:has()`、`aria-invalid`）。

顺码对照：2.0 的 `tokens/spec.json` 只有两层（原始值 → 语义角色），MICL 的「组件令牌可覆盖、且默认回退系统令牌」值得补成第三层；但 `--md-comp-*` 数量庞大，顺码应只给 6–8 个关键组件开放。

## 4. 组件语法

- **类命名**：`micl-<component>-<variant>`，如 `micl-button-filled-m`、`micl-card-outlined`、`micl-textfield-filled`；子部件 `micl-<component>__<part>`，如 `micl-card__headline-s`、`micl-list-item__headline`、`micl-dialog__supporting-text`；修饰符 `--`，如 `micl-button--square`、`micl-button--toggle`、`micl-linear-progress--thick`。
- **原生属性承担状态**：toggle 用 `aria-pressed`；错误态用 `aria-invalid="true"`（10.0.0 删除了 `micl-textfield--error`、`micl-checkbox--error` 类）；进度用 `aria-valuemin/max/now`（默认 max=100）；禁用用 `disabled`；卡片禁用用 `inert`；标签用 `aria-labelledby` / `aria-describedby`；对话框初始焦点用 `autofocus`。
- **声明式触发器**（M3 Expressive Dialog 文档标准写法）：

```html
<button type="button" class="micl-button-filled-m"
        command="show-modal" commandfor="mydialog">Open</button>
<dialog id="mydialog" class="micl-dialog" closedby="closerequest"
        aria-labelledby="t" aria-describedby="d">
  <form method="dialog" class="micl-dialog__actions">
    <button class="micl-button-text-s" value="" autofocus>Cancel</button>
    <button class="micl-button-text-s" value="ok">OK</button>
  </form>
</dialog>
```

- `closedby`：`closerequest`（默认，Esc 可关）、`any`（点外也关）、`none`（文档明确建议避免，因为去掉 Esc 退路）。
- `<form method="dialog">` 关闭时把按钮 `value` 写入 `dialog.returnValue`；取消按钮要给显式 `value=""`。
- Menu 用 popover + anchor positioning；Select 由 textfield + menu + list + divider 组合；Navigation rail 是 `<nav>` 里的 `<a>`（7.0.0 起）；Card、List 都是普通 `<ul>/<li>`/`<div>` + 类。
- **JS 面**：默认导出 `micl`；`micl.initialize()` / `micl.cleanup()`；加载时用 MutationObserver 初始化已有与新增组件（只看节点增删，不看属性变化；给已有元素加类后需手动 `initialize()`）；分组件脚本注册在 `miclComponents.<name>`；Form foundation 为 `miclForm`，本身无 CSS（用 Constraint Validation API）。
- **限制**：JS 只在主文档生效，shadow root 内组件不会初始化；Turbo/htmx 替换 body 受支持并回收移除组件。
- 包内 `dist/micl.css` 只有 4 个内部 `data-*` 属性（`data-miclfitheight`、`data-miclicon`、`data-micliconselected`、`data-miclvalue`），不是公开的状态协议。
- 文档与示例：31 个组件每个有 README + 在线页面（henkpb.github.io/micl）；源文件按组件分目录，可按需只加载 `dist/base.css` + 组件 CSS。

## 5. 动效规律

- **时长令牌 16 档**：short1 50ms、short2 100、short3 150、short4 200、medium1 250、medium2 300、medium3 350、medium4 400、long1 450、long2 500、long3 550、long4 600、extra-long1 700、extra-long2 800、extra-long3 900、extra-long4 1000ms。
- **12 个 M3 Expressive 方案**（easing + duration）：

| 方案 | easing | 时长 |
| --- | --- | --- |
| expressive-fast-spatial | `cubic-bezier(0.42, 1.67, 0.21, 0.90)` | 350ms |
| expressive-fast-effects | `cubic-bezier(0.31, 0.94, 0.34, 1.00)` | 150ms |
| expressive-default-spatial | `cubic-bezier(0.38, 1.21, 0.22, 1.00)` | 500ms |
| expressive-default-effects | `cubic-bezier(0.34, 0.80, 0.34, 1.00)` | 200ms |
| expressive-slow-spatial | `cubic-bezier(0.39, 1.29, 0.35, 0.98)` | 650ms |
| expressive-slow-effects | `cubic-bezier(0.34, 0.88, 0.34, 1.00)` | 300ms |
| standard-fast-spatial | `cubic-bezier(0.27, 1.06, 0.18, 1.00)` | 350ms |
| standard-fast-effects | `cubic-bezier(0.31, 0.94, 0.34, 1.00)` | 150ms |
| standard-default-spatial | `cubic-bezier(0.27, 1.06, 0.18, 1.00)` | 500ms |
| standard-default-effects | `cubic-bezier(0.34, 0.80, 0.34, 1.00)` | 200ms |
| standard-slow-spatial | `cubic-bezier(0.27, 1.06, 0.18, 1.00)` | 750ms |
| standard-slow-effects | `cubic-bezier(0.34, 0.88, 0.34, 1.00)` | 300ms |

- **经典 easing**（Sass 变量）：emphasized `(0.2,0,0,1)`、emphasized-accelerate `(0.3,0,0.8,0.15)`、emphasized-decelerate `(0.05,0.7,0.1,1)`、standard `(0.2,0,0,1)`、standard-accelerate `(0.3,0,1,1)`、standard-decelerate `(0,0,0,1)`、legacy `(0.4,0,0.2,1)`、linear。
- **reduced-motion 全部归零**：`motion.scss` 在 `@media (prefers-reduced-motion: reduce)` 下把 `:root` 的 16 个 `--md-sys-motion-duration-*` 与 12 个方案 `-duration` 全部设为 `0ms`。注释说明「每个时长令牌都在 reduced-motion 下归零，所以从这些令牌派生时长的组件无需自己处理」。包内 `dist/micl.css` 只有 4 处 `prefers-reduced-motion` 块，覆盖全库。
- **ripple**：`@property --micl-ripple`（integer）、`--micl-x/y`（length-percentage）、`--micl-width/height` 注册后可动画；ripple 时长 750ms、不透明度系数 0.6；v1.3.0 起「无伪元素 ripple」。
- **进度指示器**：确定态过渡 500ms 纯 CSS；wavy 进度条用「静态 mask 上的 transform 位移」，避免逐帧重绘；`interpolate-size: allow-keywords` 让 dialog 高度可过渡；`allow-discrete` 处理 display/overlay。
- **状态层过渡**：hover 8% / focus 10% / pressed 10% 的背景叠层，用 `@property` 与 background-size 过渡；dialog 入场从 `scale(50%)` 到 `scale(100%)`。

对顺码：Expressive spatial 的 500ms / 650ms 与过冲曲线（1.67、1.21、1.29）属于「表演型」动效，与高频扫码节奏冲突；但「令牌归零」与「时长全部从令牌派生」可直接借用。

## 6. 信息密度与排版策略

- 15 个 standard 字阶 + 3 个 emphasized label（粗体 700）：

| 字阶 | 字号 / 行高 | 字重 | 字距 |
| --- | --- | --- | --- |
| display-large | 57px / 64px（3.5625rem / 4rem） | 400 | -0.2px |
| headline-large | 32px / 40px | 400 | 0 |
| headline-small | 24px / 32px | 400 | 0 |
| title-large | 22px / 28px | 400 | 0 |
| title-medium | 16px / 24px | 500 | +0.2px |
| title-small | 14px / 20px | 500 | +0.1px |
| body-large | 16px / 24px | 400 | +0.5px |
| body-medium | 14px / 20px | 400 | +0.2px |
| body-smallmedium | 13px / 18px | 400 | +0.4px |
| body-small | 12px / 16px | 400 | +0.4px |
| label-large | 14px / 20px | 500 | +0.1px |
| label-medium | 12px / 16px | 500 | +0.5px |
| label-small | 11px / 16px | 500 | +0.5px |

- 字体族：Google Sans（README 通过 Google Fonts 加载，`opsz 17..18`、`wght 400..700`）；可改，但默认依赖在线字体——离线场景必须替换。
- **无密度档位**：M3 有 density 概念，但 MICL 没有暴露 density 切换；密度只能靠组件尺寸类（按钮 xs–xl）或改组件令牌。
- 列表：单行 56px / 双行 72px / 三行 88px；三行项的支持文本用 `-webkit-line-clamp: 2` 截断；左右 16px、上下 10px；leading 图标 24px、头像 40px、图片 56px。
- 自适应布局：5 个窗口尺寸类 + 窗口边距 16/24 + 分栏间距 24（堆叠 8）+ 固定栏 360/412 + `env(safe-area-inset-*)`；`micl-panes` 9.0.0 取代 `micl-body`。
- 排版细节：`body-large` 对 16px 有 +0.5px 字距（Material 为大写/拉丁可读性设计），对 CJK 并不友好；顺码的中文界面不应照抄字距。

## 7. 可访问性

- **原生语义**：原生 dialog 自带焦点陷阱与 Esc；表单正常提交；`<progress>` 自动播报状态；`<nav>`、`<a>`、`<button>` 语义直接复用；RTL 通过逻辑属性与 `:dir(rtl)` 自动镜像。
- **forced-colors**：`dist/micl.css` 有 26 个 `@media (forced-colors: active)` 块；例如 checkbox 在强制色下用 `border-color: CanvasText`、焦点色用 `CanvasText` / `Highlight`。
- **reduced-motion**：全库令牌归零（见 §5），10.0.0 起「所有组件」支持。
- **高对比方案**：每套主题提供 light / dark × standard / medium / high contrast 六个方案类；高对比不是补丁，而是与明暗并列的一等主题。
- **焦点指示器**：3px 厚；内偏移 -3px（贴边）或外偏移 2px；颜色取 `secondary`；focus 状态层 10%。
- **命中区**：`%micl-target::before` 设定 `block-size` 与 `min-inline-size` 为 48px，居中扩展；因此 32/40px 的视觉按钮仍有 48px 命中区。
- **键盘**：Menu 支持 Home/End 跳首尾；Time picker 的 Home/End 置小时/分钟最小最大；List 用 roving tabindex（仅一个 item `tabindex="0"`）；进度条支持 `aria-valuemin/max/now`，`aria-valuemax` 默认 100。
- **错误与提示**：`aria-invalid="true"` 代替 error 修饰类；Select 的 `aria-description` 放在 `<option>` 上；dialog 用 `aria-labelledby` + `aria-describedby`「确保读屏在打开时播报两者」。
- **文档中的降级**：Firefox 下 accordion 无动画（等 `interpolate-size`）、wavy 进度在 100% 会保留方形端头（无容器样式查询）；Chromium 才是完整体验。

## 8. 反模式

1. **表演型动效**：500ms / 650ms 的 spatial 动效与过冲曲线（1.67 / 1.21 / 1.29）适合展示，不适合每分钟数十次的扫码确认。
2. **默认大尺寸**：按钮 m 56px、l 96px、xl 136px；列表 56–88px；默认药丸形（半径 = 高度/2）。高信息密度装不下。
3. **大圆角装饰**：28 / 32 / 48px 圆角与 wavy 进度条是 M3 Expressive 的辨识符号，工业场景里只会牺牲空间与清晰度。
4. **Google Sans 依赖在线字体**：离线 WebView 里不可用，必须换 `system-ui` 或本地字体；否则首屏回退到系统字、排版抖动。
5. **前沿 CSS 特性成堆**：typed `attr()`、container style queries、`clip-path: shape()`、anchor positioning、`interpolate-size`、`commandfor`、`closedby`——多为 Chrome 125–135（2024–2025）才可用，Firefox 有降级，旧 WebView 直接失效。
6. **组件令牌爆炸**：list 一个组件就有 hovered / focused / pressed / dragged / selected 的 shape、color、opacity、elevation 各一套；可维护性成本高。
7. **状态选择器不统一**：`:checked`、`[aria-pressed]`、`:popover-open`、`[open]`、`:has()`、`aria-invalid` 混用，没有 daisyUI / Ark 那种统一 `data-state` 协议，跨组件写样式更啰嗦。
8. **交互组件仍需 JS**：text field 计数器、list 键盘导航、menu、select、date/time picker 都带脚本；JS 只在主文档生效、不进 shadow DOM。
9. **无 density 档位**：只能靠尺寸变体或组件令牌覆盖；不像 Fluent/M3 那样提供密度步长。

## 9. 工程代价（零依赖原生可借鉴性）

- **体积**（10.0.0 `dist/` 实测）：`micl.css` 367,973 B（未压缩主包）；`base.css` 仅 594 B（7 个 padding 令牌 + icon-size + 5 个 `@property` 注册）；`micl.js` 45,404 B，README 称约 14 kB（min+gzip）。可按组件切片加载，但**必须先加载 `dist/base.css` 一次**（9.0.0 起要求），且部分组件有伴随依赖（dialog → button、iconbutton；select → textfield、menu、list、divider；datepicker → dialog、textfield、button、iconbutton、divider…）。
- **CSS 技术**：`@property`（dist 中 24 处）、typed `attr()`、container style queries、`clip-path: shape()`、anchor positioning、`interpolate-size`、`:has()`、`:dir()`、`env(safe-area-inset-*)`、`rgb(from …)`、conic 弧、gradient-mask 回退；「wavy 进度用 transform 平移静态 mask，不产生逐帧重绘」。
- **依赖**：0 运行时依赖，MIT；npm 包 `material-inspired-component-library`（10.0.0）。
- **浏览器策略**：README 明确「Modern browsers only. Legacy browser support is a non-goal」；Chromium 完整体验，Firefox 优雅降级。
- **零依赖原生可借鉴性**：三套样本里最高——本身就是「无框架 + 原生 CSS」的证明；但要挑「带降级路径」的特性用，并接受它只面向 2025+ 内核。
- **移植到顺码的代价**：可直接借 @property 驱动的进度动画、reduced-motion 归零、令牌回退链、`commandfor`/`closedby`（需特性检测与 JS 回退）、48px 命中伪元素；必须放弃 M3 Expressive 的曲线、56px 默认、Google Sans 与逐组件 `--md-comp-*` 全量令牌。

## 10. 审美取向与辨识度

- 视觉身份是 **Material 3 Expressive**：药丸按钮、大圆角、wavy 进度条、色调状态层、6 级 elevation、6 种对比度方案；「Material」辨识度来自色彩角色（primary / secondary / tertiary + surface container 阶梯）而非单一品牌色。
- MICL 自身的辨识度在**实现方式**：`clip-path: shape()` 切出的抗锯齿圆环、typed `attr()` 驱动的进度、无伪元素 ripple、纯 CSS 容器样式查询切换波浪/平条——是「平台原生 CSS 的炫技」。
- 对顺码：不采用这套装饰语言；借鉴它的「规范感」——状态层、对比度方案、焦点规格、命中区都是按规范数值落地的，而非拍脑袋。

## 11. 对顺码的可借鉴清单 Top 8

| # | 机制 / 取值 | 用法设想 | 风险 |
| --- | --- | --- | --- |
| 1 | 48px 命中区伪元素：`%micl-target::before` 用 `block-size` 与 `min-inline-size: var(--md-sys-state-target-size, 48px)` 居中扩展 | 列表行内的图标按钮、勾选格、清除按钮视觉保持 40px（紧凑）或 44px，命中区一律 48px；顺码 48px 底线用同一手法落地 | 相邻控件 ≥8px 间距否则命中区重叠；绝对定位 `::before` 可能穿透滚动容器，需 `overflow` 与 z-index 隔离 |
| 2 | reduced-motion 令牌归零：16 个 `--md-sys-motion-duration-*` 与 12 个方案 `-duration` 在 `@media (prefers-reduced-motion: reduce)` 下统一 0ms | 3.0 把所有动效时长收敛为令牌，在 `:root` 一处归零；组件不再各写媒体查询 | 0ms 过渡仍会触发 `transitionend`/`animationend`，等待事件的状态机要容错；依赖时长排序的动画会瞬移（可接受） |
| 3 | 三层令牌回退链 `var(--md-comp-x, var(--md-sys-y))`（组件 → 系统 → 字面默认） | 3.0 在 spec 里建 ref → sys → comp 三层；先只给 6–8 个关键组件（行、按钮、面板、徽标、搜索框、进度）开放 comp 层 | 令牌数量失控（MICL 每组件几十个）；必须由 `spec.json` 生成，禁止手写第二份 |
| 4 | 高对比方案与明暗并列：每套主题 6 方案（light/dark × standard/medium/high contrast） | 4 套色板扩成「浅 / 深 / 强光高对比」等方案（至少给最高频的 1–2 套色板加 high-contrast 变体），用 `data-theme` 切换；覆盖车间强光与手套反光 | 审计对数翻倍（现有 8 套 × 20 组）；扩展 `audit-contrast.py` 覆盖新方案；方案类名与 2.0 `data-theme` 命名统一 |
| 5 | 焦点指示器：3px 厚、内偏移 -3px / 外偏移 2px、颜色取 secondary；focus 状态层 10% | 保留 3.0 的 3px + 2px 外偏移，另加「内偏移 -3px」变体用于密集列表行；焦点色与状态层共用令牌 | 内偏移焦点环会被 `overflow: hidden` 裁切；强光下需确认焦点色 ≥3:1 非文本对比 |
| 6 | 声明式触发与关闭：`command="show-modal" commandfor`、`closedby="closerequest / any"`、`<form method="dialog">` 的 `returnValue` | 3.0 去掉内联 `onclick="id.showModal()"`，用 commandfor；确认/取消用 form method=dialog 回传 `returnValue`；`closedby="any"` 用于普通面板、禁用于防误触确认 | `commandfor`/`closedby` 约 Chrome 135（2025）起，需特性检测（`'commandForElement' in HTMLButtonElement.prototype`、`'closedBy' in HTMLDialogElement.prototype`）并保留 JS 回退 |
| 7 | 状态层不透明度固定集：hover 8% / focus 10% / pressed 10% / dragged 16% / disabled 38%，遮罩 32% | 3.0 用一套 `--state-*` 令牌生成按下/聚焦/禁用叠层；hover 仅在 `@media (hover: hover)` 下生效，避免触屏粘滞 | 8–10% 叠层在强光下几乎不可见；必须叠加「填充/边框/文字」变化做四重编码，不能只靠叠层 |
| 8 | `@property` + typed `attr()` 驱动原生 `<progress>`：确定态 500ms 过渡、reduced-motion 归零、wavy 用 transform 平移静态 mask | 扫码进度条用 `<progress>` + `@property --scan-progress` 做宽度过渡；进度数字用 `aria-valuenow` 同步；避免每帧 JS 改宽度 | typed `attr()` / 容器样式查询需较新 Chromium；保留静态 `width` 回退；逐件确认的反馈动效应 ≤150ms，不用 500ms |

## 12. 2030–2040 演进预判

1. **平台 CSS 成为组件的主运行时**：typed `attr()`、anchor positioning、`:has()`、容器样式查询、`interpolate-size`、`commandfor`/`closedby` 逐步覆盖今天 JS 组件的职责，组件库退化为「语义结构 + 样式 + 令牌」，JS 只保留数据与业务流程。依据：MICL 用纯 CSS 做进度动画与容器状态切换，9.1.0 去掉导航栏 JS，10.0.0 的 dialog 文档以 `commandfor` + `closedby` 打开模态框；README 明确「大多数组件零 JS」。
2. **可访问性成为令牌不变量，而非组件补丁**：reduced-motion 在令牌层归零、forced-colors 在组件层给系统色、高对比作为主题方案、48px 命中区用伪元素——这些都会进入生成器与审计器。依据：MICL `motion.scss` 在 `@media` 下统一写 0ms，并注释「组件无需自己处理」；dist 有 26 个 forced-colors 块；每套主题 6 方案。
3. **令牌分层合同化**：ref → sys → comp 三层 + 回退默认值，组件令牌可被主题/产品覆盖而不破坏系统；命名与校验工具化。依据：MICL 9.0.0 把组件令牌从 `--md-sys-` 改名为 `--md-comp-`，样式里一律 `var(--md-comp-x, var(--md-sys-y))`；M3 规范本身即三层。
4. **窗口尺寸类与自适应分栏进入纯 CSS**：compact → xlarge 五档 + `env(safe-area-inset)` + 可折叠 pane，让 PWA 在手机/平板/桌面同一份 CSS 工作。依据：MICL `foundations/layout` 的 599/600/839/840/1199/1200/1599/1600px 断点、16/24px 边距与 360/412px 固定栏都在 CSS 内完成。
5. **M3 Expressive 式「表现力」成为可选主题层**：弹性曲线、wavy、形状变形保留为可关闭的 expressive 方案，默认回到短时长、低位移的 productive 动效。依据：MICL 把 12 个 expressive/standard 方案全做成令牌且可被 reduced-motion 归零；同时保留 50–1000ms 的 16 档经典时长与 legacy 曲线。

## Sources

- MICL 仓库 README（31 组件、14 kB JS、v10.0.0 与 changelog、原生元素、主题与 a11y 声明）：https://github.com/henkpb/micl
- MICL 在线 Showcase：https://henkpb.github.io/micl/
- npm 包（`material-inspired-component-library`，dist 实测）：https://www.npmjs.com/package/material-inspired-component-library
- 动效令牌与 reduced-motion 归零：https://github.com/henkpb/micl/blob/main/styles/motion.scss
- 字阶：https://github.com/henkpb/micl/blob/main/styles/typography.scss
- 形状令牌：https://github.com/henkpb/micl/blob/main/styles/shape.scss
- 阴影：https://github.com/henkpb/micl/blob/main/styles/elevation.scss
- 状态层、48px 目标、焦点指示器：https://github.com/henkpb/micl/blob/main/styles/statelayer.scss
- 按钮尺寸与形状：https://github.com/henkpb/micl/blob/main/components/button/index.scss
- 对话框语法（commandfor / closedby / form method="dialog"）：https://github.com/henkpb/micl/blob/main/components/dialog/README.md
- 列表高度：https://github.com/henkpb/micl/blob/main/components/list/index.scss
- 主题说明（6 方案类、11 套配色）：https://github.com/henkpb/micl/blob/main/themes/README.md
- 主题样例（olivegreen light，49 个颜色令牌）：https://github.com/henkpb/micl/blob/main/themes/olivegreen/light.css
- 布局断点与边距：https://github.com/henkpb/micl/blob/main/foundations/layout/_tokens.scss
- 基础令牌（padding、@property）：https://github.com/henkpb/micl/blob/main/foundations/base/index.scss
- Material 3 Expressive 规范（对照）：https://m3.material.io/styles/motion/overview/how-it-works
- Material 3 Dialogs 规范（对照）：https://m3.material.io/components/dialogs/overview
