# Web 平台动效与交互新技术（2025–2027）——WebView 159 可用性判断

> 档案 03/08 · 调研日期 2026-12-29 · 支柱：动效实现、渐进增强、降级策略
> 实测机：Android 17，WebView `159.0.8154.107`（`dumpsys webviewupdate`）；本机 headless Chromium `159.0.8154.112`，2026-12-29 用 `CSS.supports()` / 特性探测跑出下表。
> 版本口径：Chromium 版本号为引擎版本；Baseline 状态取自 MDN / caniuse / web-features explorer（2026-12）。

## 0. 结论（先看这 6 条）

1. **清单里除 `spring()` 外，全部在 WebView 159 原生可用**（无前缀、无开关）；`spring()` 仍只是 CSSWG 提案，必须用采样后的 `linear()` 或 JS 弹簧代替。
2. 真正需要「特性检测 + 降级」的不是 Chromium/WebView，而是 **PWA 被 Safari/Firefox 宿主打开**时的少数项：跨文档 View Transition（Firefox 未支持）、`interpolate-size`（Chrome-only）、`prefers-reduced-transparency`（Chromium-only）、`if()` / `base-select`（新特性）。
3. 动效只做三件事：**状态切换（150ms 内）、空间连续（240–280ms）、滚动耦合（合成器驱动）**；高频扫码确认不做页面级过渡。
4. View Transition 用于「同一任务内的视图连续」（列表→详情、tab 切换），不用于逐行状态变化；单次过渡里的命名元素 ≤4 个。
5. 滚动驱动动画只用于**装饰/指示**（dock 边线、滚动边缘渐隐、进度指示），绝不让内容可见性依赖它。
6. 所有动效入口统一看 `prefers-reduced-motion`（CSS + JS 双保险）；`prefers-contrast: more` 与 `forced-colors` 单独设计，不靠 `prefers-color-scheme` 推断。

## 1. 实测矩阵（Chromium 159.0.8154.112，2026-12-29）

| 能力 | `CSS.supports()` / 探测 | 结果 | 备注 |
| --- | --- | --- | --- |
| 同文档 View Transition | `typeof document.startViewTransition` | ✅ | 另有 `Element.prototype.startViewTransition` ✅ |
| 跨文档 VT 入口 | `'onpagereveal' in window` | ✅ | 仅 PWA 多页同源导航有意义 |
| `document.activeViewTransition` | `in document` | ✅ | — |
| `ViewTransition.waitUntil` | `in ViewTransition.prototype` | ✅ | 可等异步数据再完成过渡 |
| `view-transition-name: match-element` | `CSS.supports` | ✅ | — |
| `view-transition-class` | `CSS.supports` | ✅ | — |
| `animation-timeline: view()` / `scroll()` | `CSS.supports` | ✅ | `ViewTimeline` / `ScrollTimeline` / `AnimationTimeline` 构造器 ✅ |
| `timeline-scope` | `CSS.supports` | ✅ | — |
| `linear()` | `CSS.supports` | ✅ | — |
| `spring()` | `CSS.supports('animation-timing-function','spring(1 100 10 0)')` | ❌ | 提案阶段 |
| `interpolate-size: allow-keywords` | `CSS.supports` | ✅ | — |
| `calc-size()` | `CSS.supports('width','calc-size(auto, size)')` | ✅ | — |
| `field-sizing: content` | `CSS.supports` | ✅ | — |
| `:has()` | `CSS.supports('selector(:has(*))')` | ✅ | — |
| Container Queries（size） | `container-type: inline-size` | ✅ | `scroll-state` ✅、`@container style()` 可用 |
| `content-visibility: auto` | `CSS.supports` | ✅ | — |
| `@property` | `CSS.registerProperty` | ✅ | — |
| Anchor Positioning | `anchor-name` / `position-area` / `anchor-size` / `anchor-scope` / `position-visibility` | ✅ | — |
| Popover API | `popover` in HTMLElement.prototype、`showPopover` | ✅ | `popover="hint"` ✅ |
| `<dialog>` | `showModal`、`closedBy`、`commandForElement`/`command` | ✅ | — |
| `@starting-style` + `transition-behavior: allow-discrete` | `CSS.supports` | ✅ | — |
| `@scope` | `typeof CSSScopeRule` | ✅ | — |
| `if()` | `CSS.supports('color','if(style(--x:1): red; else: blue)')` | ✅ | — |
| `appearance: base-select` | `CSS.supports` | ✅ | — |
| `animation-trigger` | `CSS.supports('animation-trigger','--t play')` | ✅ | 需完整语法（`--t` 单独不成立） |
| `timeline-trigger` | `CSS.supports('timeline-trigger','--t view()')` | ✅ | — |
| `::scroll-marker` / `::scroll-button` | 样式表解析 + `CSS.supports('selector(...)')` | ✅ | 可做横向分页标记（滑块/箭头） |
| `@function` / `sibling-count()` / `corner-shape` / `reading-flow` | 特性探测 | ✅ | 新特性，PWA 宿主可能无，需降级 |
| CSS Custom Highlight API | `CSS.highlights`、`Highlight` | ✅ | 搜索命中高亮不改 DOM |
| `text-box-trim`、`caret-shape`、`text-wrap: balance/pretty` | `CSS.supports` | ✅ | — |
| `prefers-reduced-motion` / `prefers-contrast` / `forced-colors` | `matchMedia` 可解析 | ✅ | `prefers-reduced-transparency` ✅（Chromium 118+） |
| `navigator.vibrate` | `typeof` | ✅ | WebView 需 `VIBRATE` 权限（APK 可声明） |
| `navigator.virtualKeyboard`、`EditContext` | `in navigator` / `typeof` | ✅ | 软键盘遮挡可用 `interactive-widget=resizes-content` |
| `navigator.storage.persist/estimate`、OPFS、Web Locks | `typeof` | ✅ | 离线持久化可用 |
| `BarcodeDetector` | `typeof` | ❌ | 顺码用原生 ZXing，不依赖 |
| `WebNFC` / `Contact Picker` | — | ❌ | 不需要 |

## 2. 逐特性：支持、性能、顺码判断、降级

### 2.1 View Transitions API（同文档 / 跨文档 / 作用域）

| 项 | 事实（版本/日期） | 顺码判断 | 降级 |
| --- | --- | --- | --- |
| 同文档 `document.startViewTransition()` | Chrome 111（2023-05）；Safari 18；Firefox 144（2025-10-14）→ **Baseline 2025-10-14** | **用**：底部 tab 切换、列表→详情、空态↔有数据 | `if (!document.startViewTransition 或 reduce) 直接切换` |
| 跨文档 `@view-transition { navigation: auto; }` | Chrome 126（2024-06）、Safari 18.2（2024-12）；Firefox 未支持（flag，Interop 2026 焦点） | **PWA 多页可用**；WebView 单页不涉及。必须两页同源且都声明 | 不支持时就是普通导航（天然渐进增强） |
| `view-transition-class`、`view-transition-name: match-element` | class 2024；match-element：Chrome 137、Firefox 144、Safari 18.4（2025） | 用 `view-transition-class` 批量命名；`match-element` 在列表重排时少写 name | 退回显式 `view-transition-name` |
| 嵌套组 / 继承动画属性 / `finished` 时序修复 | Chrome 140（2025） | 不强依赖；升级后受益 | — |
| 作用域过渡 `element.startViewTransition()` | Chrome 147 列出支持（140 起 flag）；159 实测 ✅；Firefox/Safari 未支持 | **暂不用**（PWA 宿主可能无）；等 Baseline | 根文档过渡或直接切换 |
| `document.activeViewTransition` | Chrome 142、Firefox 147、Safari 26.2 | 可用于「过渡中禁止重复触发」 | 自建布尔锁 |
| `ViewTransition.waitUntil()` | 159 实测 ✅ | 可用于等 IndexedDB 写入后再完成过渡（谨慎：别拖长） | 先切换再异步落盘 |
| View Transition Types（`types`） | 2024 加入；Firefox 初始实现缺 | 少用 | 用 class/`data-*` 区分 |
| 性能特征 | 浏览器对旧/新快照做交叉淡入；成本 ≈ 命名元素数量 × 面积；伪元素树 `::view-transition-*`；过渡期间主线程仍可跑 | 每次 ≤4 个命名元素；不给 100+ 行逐行命名；总时长 150–240ms；不用 VT 做逐件扫码确认（高频、需要 <100ms 反馈） | 无 VT 时用 150ms opacity |
| 无障碍 | 尊重 `prefers-reduced-motion`；伪元素不进入无障碍树；焦点由你管理 | 过渡后把焦点放回触发按钮或新标题；`aria-live` 播报结果 | 静态切换 |

### 2.2 CSS Scroll-driven Animations

| 项 | 事实 | 顺码判断 | 降级 |
| --- | --- | --- | --- |
| 支持 | Chrome 115（2023-07）、Safari 26（2025-09-15）、Firefox 159（2026-10-27）→ 2026 底 Baseline 新可用；2025 年全球覆盖约 84% | **用（仅装饰/指示）** | `@supports (animation-timeline: scroll())`；内容默认可读 |
| 机制 | `animation-timeline: scroll()` / `view()`；`animation-range`；命名 `scroll-timeline-name` / `view-timeline-name` / `timeline-scope` | 用于：dock 顶边线随滚动显隐、列表滚动边缘渐隐、序号网格进度条、章节标题吸顶阴影 | `IntersectionObserver` 一次性切换 class |
| 性能 | 合成器驱动，不触发布局；主线程卡顿仍顺滑；但会**每帧**跑动画计算 | 只动 `transform` / `opacity` / 少量 `filter`；`animation-range` 控制区间；避免给大量元素各自绑定 timeline | 降级为静态样式 + 一次过渡 |
| 坑 | `animation-timeline` 必须写在 `animation` 简写**之后**（否则被重置）；Firefox 需非零 `animation-duration`（虽被忽略）；`animation-range-start/end` 兼容需查 | 代码注释标注顺序；tokens 里给 `--motion-duration-state` 占位 | — |
| 无障碍 | 动画可能致眩晕 | 包裹 `@media (prefers-reduced-motion: reduce)`，并保证无动画时信息不丢 | 关掉动画 |
| 相关 | `animation-trigger: --t play`（159 ✅）、`timeline-trigger`（159 ✅）可做「进入视口播放一次」 | 暂不用（替代 IntersectionObserver 收益小、PWA 宿主兼容差） | IntersectionObserver |

### 2.3 CSS `linear()`、`spring()` 与物理缓动

| 项 | 事实 | 顺码判断 | 降级 |
| --- | --- | --- | --- |
| `linear()` | Chrome 113（2023-05）、Firefox 112、Safari 17.2 → **Baseline 2023-12-11**；把弹簧采样成 stop 列表放进自定义属性 | **用**：sheet 弹出、卡片展开、toast 入场的轻微回弹 | `@supports (animation-timing-function: linear(0,1))`；否则 `cubic-bezier` |
| `linear()` 限制 | ① 不自带 duration，必须显式给；② 采样曲线只配对应时长；③ 假设从静止开始，**被中断的过渡从零速度重来**；④ stop 越多 CSS 越大；⑤ 只动 `transform/opacity` 才上合成器 | 交互中可被中断的（拖拽、分页器）不用 `linear()` 弹簧，用 WAAPI；`linear()` 只给不可中断的入场 | — |
| `spring()` | 截至 2026-09 仍为 CSSWG 提案；讨论方向：仅 transitions、settled 阈值约 0.1%、忽略 `transition-duration`、重定向时携带进度与速度；**159 实测 ❌** | **不用**（写进「禁用清单」） | 采样 `linear()`；或 JS 弹簧 + WAAPI |
| 采样方法 | 用阻尼比 ζ 与刚度 k 离线生成 N 个 stop（约 16–40 个即可），输出 `linear(...)` 字符串存令牌 | 只对 3–4 条核心曲线采样，写进 `spec.json` | 静态 bezier |

### 2.4 Web Animations API（WAAPI）

| 项 | 事实 | 顺码判断 | 降级 |
| --- | --- | --- | --- |
| 基础 | `element.animate(keyframes, options)`；`Animation`：`pause/play/reverse/finish/cancel`、`playbackRate`、`currentTime`、`finished`；`commitStyles()`；`getAnimations()`；`ScrollTimeline`/`ViewTimeline` JS 构造器（159 ✅） | **用手势相关的一切**：分页器松手落位、sheet 下拉关闭、长按进度环；可中断、可读当前进度、可反向 | 无 WAAPI 的旧宿主用 CSS transition + class（`nav.js` 现有 1:1 跟手方案保留） |
| 性能 | 动 `transform/opacity` 走合成器；动 `width/height/top/left` 触发布局；`finished` 是 Promise，注意取消时的 `AbortError` | 关键帧只写 `transform`/`opacity`；`fill: 'both'` 谨慎（会留帧） | — |
| 组合 | `composite: 'add'` 可叠加变换；`getAnimations()` 可读取运行中的动画做速度衔接 | 拖拽释放时取速度 → 决定落位/回弹方向 | — |
| 与 reduced motion | JS 里 `matchMedia('(prefers-reduced-motion: reduce)')` 必须再判一次（CSS 管不到 WAAPI） | 统一走 `motion.animate()` 包装函数，内部判 reduce | 直接设终态 |

### 2.5 Popover API、`<dialog>` 与顶层 UI

| 项 | 事实 | 顺码判断 | 降级 |
| --- | --- | --- | --- |
| Popover | Chrome 114（2023-05）、Safari 17、Firefox 125（2024）→ **Baseline 2024-04**；`popover="auto / manual / hint"`（159 `hint` ✅）；`showPopover/hidePopover/togglePopover`；`beforetoggle/toggle`；`:popover-open`；Esc 与 light dismiss（auto）；top layer 不受 `overflow`/`z-index` 限制 | **用**：轻量菜单、tooltip（`hint` 或 manual）、toast 容器（manual）、溢出菜单；**对话框继续用原生 `<dialog>` + `showModal()`**（焦点陷阱+`::backdrop` 更完整） | 不支持时：`<dialog>` 已可用；或 `.overlay[hidden]` + 手动焦点 |
| 进出场过渡 | `@starting-style`（Chrome 117、Safari 17.5、Firefox 129 → Baseline 2024-08）+ `transition-behavior: allow-discrete` + `overlay` 属性过渡 | `[popover]:popover-open` + `@starting-style` 做 150ms 淡入/位移 4px；退出用 `allow-discrete` | 无过渡直接显隐 |
| `closedby`、`commandfor`/`command` | 159 ✅（`closedby` 控制点击外部关闭；`commandfor` 让按钮声明式开关 popover/dialog） | 用 `commandfor` 省 JS；`closedby="any"` 给轻量 sheet | 手写事件 |
| 焦点 | Popover auto 会移动焦点并在关闭时归还；`manual` 不自动 | 错误弹层/确认用 `<dialog>` 或 auto popover；toast 用 manual | 手动 `inert` |
| 与 Anchor Positioning | top layer 内元素可作 anchor | 菜单/ tooltip 直接挂 anchor | JS 定位 |

### 2.6 CSS Anchor Positioning

| 项 | 事实 | 顺码判断 | 降级 |
| --- | --- | --- | --- |
| 支持 | Chrome 125（2024-05）、Safari 26（2025-09-15）、Firefox 147（2026-01-13）→ **Baseline 2026-01**；`position-area` Chrome 129；`anchor-scope`、`anchor-size`、`position-visibility` 159 实测 ✅；全局覆盖约 84–87%（2026-10） | **用**：行内「更多」菜单贴按钮、tooltip 贴状态徽标、字段错误气泡 | `@supports (anchor-name: --a)` 内使用；否则 JS `getBoundingClientRect()` 计算（顺码零依赖，写 ~40 行） |
| 机制 | `anchor-name: --row-42` → 浮层 `position-anchor: --row-42; position-area: block-end span-inline-end; position-try-fallbacks: flip-block`；`anchor-scope` 允许组件内复用同名 anchor | 给每行 anchor 会写内联样式——不如用 **一个** `anchor-name` 动态设到当前行 + `anchor-scope`；避免 100+ 行各设一个 | — |
| 性能 | 定位由布局引擎算，滚动时无需 JS；复杂 `position-try` 回退链会增加布局开销；`position-visibility: anchors-visible` 可在 anchor 离屏时隐藏 | 回退链 ≤3 个；列表虚拟化时只给可见行设 anchor | JS 定位 |
| 坑 | anchor 动画/过渡 Firefox 未支持；`anchor()` 在 `transform` 中跨引擎差异；`position-anchor: normal` Chrome 151+ | 不把 anchor 值用于动画 | — |

### 2.7 `interpolate-size` / `calc-size()` / `field-sizing`

| 项 | 事实 | 顺码判断 | 降级 |
| --- | --- | --- | --- |
| `interpolate-size: allow-keywords` | Chrome 129（2024-09）起，**Chrome-only**（Safari/Firefox 未实现） | **用（渐进增强）**：详情面板 `height: auto` 展开、错误摘要展开、多行文本区域收展 | `grid-template-rows: 0fr → 1fr` 方案（全浏览器）；或 `max-height` 估算（不推荐） |
| `calc-size()` | Chrome 129/130；可在 `auto` 上做算术，如 `calc-size(auto, size + 2rem)` | 需要「auto + 固定增量」时用；配合 `@supports` | 固定高度/JS 测量 |
| `field-sizing: content` | Chrome 123；Safari 26.2；Firefox 152（2026 中）→ Baseline 约 2026；159 ✅ | **用**：搜索框/数量框随内容长、备注 textarea 自动增高（上限 4 行后滚动） | 不支持时固定高度 + `rows` |
| 注意 | `interpolate-size` 是继承属性，常放 `:root`；过度使用会让布局每帧变化 → 只给少量容器 | 只用于 `<details>`/sheet/卡片展开，不给列表行 | — |

### 2.8 `:has()`、Container Queries、`content-visibility`、`@property`

| 项 | 事实 | 顺码判断 | 降级 |
| --- | --- | --- | --- |
| `:has()` | Chrome 105（2022-08）、Safari 15.4、Firefox 121 → **Baseline 2023-12** | **用**：`form:has(:invalid)` 显示错误摘要、`li:has(input:checked)` 选中态、`.card:has(.badge--danger)` 高亮——省 JS 状态类 | 不支持时用 JS 加 `data-*` 类；**限制**：选择器层级 ≤2，避免在大列表上做复杂 `:has()`（失效计算成本高） |
| Container Queries | size：Chrome 105、Safari 16、Firefox 110 → **Baseline 2023-02**；`@container style()`；`container-type: scroll-state`（159 ✅，可查 stuck/snapped/scrollable） | **用**：列表行按容器宽度切换「单行/两行」布局；底部面板内控件按面板宽度适配；`scroll-state(stuck)` 做吸顶样式 | 不支持时用媒体查询 + ResizeObserver |
| `content-visibility` | Chrome 85、Firefox 125（2024-04）、Safari 18（2024-09）→ **Baseline 2024-09**；`visible`/`auto`/`hidden`；配 `contain-intrinsic-size` | **用**：隐藏页（4 页中的非当前页）`hidden` 保留状态；长帮助/说明区 `auto`。顺码已有定高虚拟窗口，避免叠加两套机制 | 退回 `display:none` 或虚拟窗口 |
| 坑 | `auto` 会让屏幕外内容跳过渲染：影响页内查找、无障碍树与滚动锚定；`hidden` 元素不参与查找 | 列表虚拟窗口继续用；`content-visibility` 只给**固定高度**区块并写 `contain-intrinsic-size` | — |
| `@property` | Chrome 85、Safari 16.4、Firefox 128 → **Baseline 2024-07**；`syntax`、`inherits`、`initial-value`；可动画渐变角度/自定义长度 | **用**：注册 `--scan-progress`（`<percentage>`）、`--spotlight-x` 等可动画变量；做无障碍的降级初始值 | 未注册变量不能平滑过渡；降级为离散切换 |
| `@scope` / `if()` / `base-select` | 159 ✅；主要 Chromium 先行 | 谨慎：只在有降级的场景用（如 `@scope` 简化组件样式隔离，可被类名替代） | 类名/属性作用域 |

### 2.9 用户偏好：`prefers-reduced-motion` / `prefers-contrast` / `forced-colors`

| 媒体特性 | 支持 | 事实/机制 | 顺码规则 |
| --- | --- | --- | --- |
| `prefers-reduced-motion: reduce` | 全浏览器 | 系统「移除动画」；Android 开发者选项的动画缩放为 0 时 WebView 也会反映 | CSS：所有 animation/transition 时长归零、`scroll-behavior: auto`；JS：WAAPI/View Transition/震动 前再判 `matchMedia`。**保留**不依赖运动的反馈（颜色/文字/图标） |
| `prefers-contrast: more` | Chrome 96、Firefox 101、Safari 14.1 → Baseline 2024-11 | 只在部分系统生效（macOS「增强对比度」、Windows 高对比主题） | `more` 时：边框 2px、次级文字提到 ≥7:1、焦点环 4px、去掉半透明表面、关闭 `alpha` 混色 |
| `forced-colors: active` | Chrome 89、Firefox 89、Safari 16（Safari 永远 `none`）→ Baseline 2022-09 | 强制系统调色板（Windows 高对比）；`box-shadow` 被强制 `none`；用 `Canvas/CanvasText/Highlight/ButtonText/GrayText/LinkText` 系统色 | 用系统色令牌自绘图标与边框（`forced-color-adjust: none` 仅用于必须保留语义色的状态点，并配形状/文字）；不要靠阴影 |
| `prefers-reduced-transparency: reduce` | Chromium 118+（159 ✅）；Firefox 仅 flag；Safari 未实现（指纹顾虑） | 减少半透明/模糊 | 顺码本来不用玻璃；若用半透明底（toast），此时改实色 |
| `prefers-color-scheme` | 全浏览器 | 浅/深 | 顺码 8 套色板显式切换优先，媒体查询只做首屏默认 |
| `(pointer: coarse)` / `(hover: none)` | 全浏览器 | 触屏/无悬停 | 悬停动作一律不隐藏；`@media (hover: hover)` 才加 hover 态 |
| `(dynamic-range: high)` / `(color-gamut: p3)` | Chromium 可用 | 高亮屏 HDR/P3 | 仅允许在 P3 下微调强调色，不依赖 |

## 3. 性能特征总表（预算线：60Hz 16.7ms / 120Hz 8.3ms；INP <200ms）

| 技术 | 线程 | 触发成本 | 会踩的坑 | 顺码预算 |
| --- | --- | --- | --- | --- |
| CSS transition/animation（transform/opacity） | 合成器 | 低 | 改 `width/height/top/left` 退化为布局 | 单屏同时 ≤2 个；时长 ≤280ms |
| Scroll-driven animations | 合成器 | 每帧计算 | 大量元素各自 timeline；`reduced-motion` 漏掉 | 只给 ≤3 个装饰元素 |
| View Transitions | 主线程 + 合成器 | 快照 + 伪元素树；命名元素越多越贵 | 给 100+ 行命名；过渡中含同步写库；与 reduced-motion 冲突 | ≤4 个命名元素；150–240ms；不用于逐件确认 |
| WAAPI | 主线程调度 + 合成器 | 低 | 动布局属性；`finished` 未 catch 的取消异常；未 `cancel()` 残留 | 手势动效统一封装；只动 transform/opacity |
| `linear()` | 合成器 | 低 | stop 过多；曲线与时长不匹配；中断从静止重来 | 3–4 条采样曲线；只给入场 |
| Popover / dialog | 主线程 | 低 | 焦点管理；top layer 与 `inert`；与手势冲突 | 一次只开一层 |
| Anchor positioning | 主线程布局 | 中（回退链） | 每行一个 anchor；`position-try` 链过长 | 单 anchor 动态绑定；回退 ≤3 |
| `:has()` | 样式失效 | 中–高（复杂选择器 × 大列表） | 深嵌套 + 列表全量失效 | 只用浅层 `:has()`；不在虚拟行内用 |
| Container queries | 布局 | 低 | 容器类型改变固有尺寸（`container-type: inline-size` 会加 containment） | 行/面板用 `inline-size`，不给根 |
| `content-visibility: auto` | 渲染跳过 | 省时 | 查找/无障碍/滚动锚定异常 | 固定高度区块 + `contain-intrinsic-size` |
| `@property` | 样式 | 低 | 未注册不能插值；`inherits` 误设 | 只注册要动画的 3–5 个变量 |
| `interpolate-size` / `field-sizing` | 布局 | 中（每帧重排） | 大量容器同时展开 | 只给展开面板/输入框；上限 4 行 |

## 4. 在 Android WebView 159 上的可用性判断（分档）

| 档位 | 特性 | 策略 |
| --- | --- | --- |
| **A. 无条件采用**（159 原生，Baseline 已有） | 同文档 VT、scroll-driven（装饰）、`linear()`、WAAPI + ScrollTimeline、Popover、`<dialog>`+`showModal`、Anchor Positioning、`interpolate-size`/`calc-size`、`field-sizing`、`:has()`（浅层）、Container Queries、`content-visibility`、`@property`、`@starting-style`、`transition-behavior`、`light-dark()`、`oklch`、`color-mix`、`text-wrap`、`@scope`、`dvh`、CSS Highlights、`checkVisibility`、`commandfor`/`closedby`、`navigator.vibrate`、`scheduler.yield`、OPFS | 直接用；仍写 `@supports` 兜底给 PWA 宿主（Safari/Firefox） |
| **B. 特性检测 + 降级** | 跨文档 VT（PWA 多页）、scoped VT、`waitUntil`、`view-transition-class`/`match-element`、scroll-state queries、`if()`、`base-select`、`prefers-reduced-transparency`、`content-visibility`+虚拟列表叠加、`animation-trigger` | `if (X) … else 兜底`；兜底路径必须独立可用 |
| **C. 禁用 / 自实现** | `spring()`（未实现）、`BarcodeDetector`（❌，用 ZXing）、WebNFC/Contact Picker（不需要） | 写进「禁用清单」；JS 弹簧替代；扫码用原生 ZXing |

## 5. 顺码 3.0 动效语汇（落到令牌与组件）

| 层级 | 令牌 | 时长 | 曲线 | 用法 | 实现 |
| --- | --- | --- | --- | --- | --- |
| L0 即时 | — | 0ms | — | 文案/数字变化（已扫 12→13） | 直接改 DOM |
| L1 按压 | `--motion-press` | 90ms | productive `cubic-bezier(0.2,0,0.38,0.9)` | 按钮变色调（不缩放，防扫码误触） | CSS transition |
| L2 状态 | `--motion-state` | 150ms | productive | 颜色/边框/可见性切换、popover 淡入 | CSS transition + `@starting-style` |
| L3 几何 | `--motion-geometry` | 240ms | productive（可 → `linear()` 轻微回弹） | 卡片展开、错误摘要展收、列表→详情 | `interpolate-size` / VT / WAAPI |
| L4 面板 | `--motion-sheet` | 280ms | WAAPI 弹簧（可中断、跟手） | 底部面板下拉关闭、松手落位 | WAAPI |
| 滚动耦合 | — | 滚动位置驱动 | `linear` | dock 边线、吸顶阴影、滚动边缘渐隐 | `animation-timeline: scroll()` |
| 内容更新 | `--motion-content` | 150ms | productive | 扫码成功行状态刷新、进度数字滚动 | 局部替换 + 淡入 |

- **禁止**：页面切换用 400ms 以上、列表逐行 VT、每帧布局属性动画、无 reduced-motion 分支的 WAAPI、对扫码确认加位移动画（延迟感知）。
- **View Transition 命名白名单**：`vt-pager`（四页切换）、`vt-detail`（列表项→详情标题/图片，最多 2 个命名）、`vt-sheet`（可选）。其他一律不命名。
- **统一入口**：`motion.js` 暴露 `animate(el, keyframes, opts)`、`viewTransition(update, names)`、`spring(params)`（JS 数值积分）；内部读 `prefers-reduced-motion` 与 FPS 自适应（低端机关闭回弹）。

## 6. 反模式清单

| 反模式 | 后果 | 替代 |
| --- | --- | --- |
| 用 `spring()` 写 CSS | 159 静默失效（声明被丢弃） | 采样 `linear()` 或 JS 弹簧 |
| 给每行设 `view-transition-name` | 快照爆炸、掉帧 | 单命名 + 状态类，或不做 VT |
| 让内容可见性依赖 scroll-driven 动画 | 不支持时内容空白 | 默认可见，动画只做增强 |
| 在 `:has()` 里嵌大列表选择器 | 每次输入触发全列表样式失效 | `form:has(:invalid)` 这类浅层；列表用 `data-*` |
| `content-visibility: auto` 叠加在虚拟列表行上 | 双重跳过、滚动高度抖动 | 二选一：虚拟窗口为主 |
| 只在 CSS 做 reduced-motion | WAAPI / View Transition / 震动 仍会动 | JS 入口统一判 `matchMedia` |
| 用 `forced-colors` 判断「高对比」 | Safari 永远 `none`；Android 几乎不触发 | 用 `prefers-contrast: more` + 应用内「高对比」开关 |
| 用 `alpha` / 半透明表面做关键边界 | 强光 + 合成后对比度不足 | 实色 + 2px 边；`prefers-contrast` 去透明 |

## 7. 对顺码可借鉴 Top 8

| # | 机制 | 顺码用法 | 风险 |
| --- | --- | --- | --- |
| 1 | 同文档 View Transition（Baseline 2025-10） | 底部四页切换用 `vt-pager`；列表→配码详情用 `vt-detail`（≤2 个命名元素）；时长 150–240ms；reduced-motion 时跳过 | 命名元素过多掉帧；过渡中焦点丢失；iOS Safari 18 前不支持（PWA 宿主） |
| 2 | Scroll-driven animations（装饰） | dock 顶边线、吸顶标题阴影、滚动边缘渐隐、进度条；`animation-range` 限定区间 | 只支持 2025 后浏览器；`reduced-motion` 漏配；动画顺序写错被重置 |
| 3 | `linear()` 采样弹簧 + 禁用 `spring()` | 只采样 3 条曲线（press/sheet/toast）存 `spec.json`；sheet 入场轻微回弹 | 曲线与时长绑死；中断重来；stop 过多膨胀 CSS |
| 4 | WAAPI 可中断手势 | 分页器松手落位、底部面板下拉关闭：读 `currentTime`/速度 → 决定落位或回弹；`commitStyles()` 前先 `cancel()` | `finished` 取消抛 `AbortError`；`fill` 残留；reduced-motion 未在 JS 侧判 |
| 5 | Popover + `@starting-style` + `anchor-position` 组合 | 行内「更多」菜单：`popover="auto"` + `position-anchor` 动态绑定当前行 + 150ms 淡入；toast 用 `manual` | Anchor 回退链成本；top layer 与手势滑动冲突；菜单打开时底层滚动未锁 |
| 6 | `interpolate-size` / `field-sizing` | 错误摘要、帮助块、备注框的 `auto` 高度过渡；textarea 自动增高上限 4 行 | Chrome-only（Safari/Firefox 降级 `0fr→1fr`）；大量容器同时展开导致每帧重排 |
| 7 | `:has()` + Container Queries 做「无 JS 状态」 | `form:has(:invalid)` 摘要显隐；`li:has(input:checked)` 选中态；行按容器宽度切两行布局 | `:has()` 失效成本（大列表禁用）；`container-type` 改变固有尺寸需测 |
| 8 | 用户偏好三件套：`prefers-reduced-motion` / `prefers-contrast` / `forced-colors` | 统一 `motion.js` 与 CSS 媒体查询；`more` 时边框 2px、焦点 4px、去透明；`forced-colors` 用系统色令牌自绘 | 只做 CSS 漏 JS；用 `forced-colors` 当高对比（Safari 恒 `none`）；Android 上 `prefers-contrast: more` 触发率低 → 需应用内开关 |

## 8. Sources

- Chrome for Developers · View Transitions in 2025 — https://developer.chrome.com/blog/view-transitions-in-2025
- MDN · View Transition API — https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API
- caniuse · Cross-document View Transitions — https://caniuse.com/cross-document-view-transitions
- WebKit · Two lines of Cross-Document View Transitions code — https://webkit.org/blog/16967/two-lines-of-cross-document-view-transitions-code-you-can-use-on-every-website-today/
- InfoQ · Firefox 159 Enables CSS Scroll-Driven Animations（2026-12）— https://www.infoq.com/news/2026/12/firefox-159-scroll-animations/
- web-platform-dx · Scroll-driven animations — https://web-platform-dx.github.io/web-features-explorer/features/scroll-driven-animations/
- Chrome for Developers · Physics-based easing（`linear()`，2026-08 更新）— https://developer.chrome.com/docs/modern-web-guidance/guides/ui-behaviors/physics-based-easing
- CSSWG · `[css-timing] spring() timing function`（2026-09 讨论）— https://lists.w3.org/Archives/Public/public-css-archive/2026Sep/0312.html
- caniuse · CSS Anchor Positioning — https://caniuse.com/css-anchor-positioning
- web-platform-dx · Anchor positioning: position-visibility — https://web-platform-dx.github.io/web-features-explorer/features/anchor-positioning-position-visibility-plurals/
- Chrome for Developers · Animate to height: auto — https://developer.chrome.com/docs/css-ui/animate-to-height-auto
- Chrome for Developers · Calculate with intrinsic sizes（`calc-size`）— https://developer.chrome.com/docs/modern-web-guidance/guides/css/calculate-with-intrinsic-sizes
- Frontend Masters · What You Need to Know about Modern CSS (2025 Edition) — https://frontendmasters.com/blog/what-you-need-to-know-about-modern-css-2025-edition/
- CSSWG issue #12754 · Media Queries 5 / `prefers-reduced-transparency` 互操作 — https://github.com/w3c/csswg-drafts/issues/12754
- MDN · Popover API — https://developer.mozilla.org/en-US/docs/Web/API/Popover_API
- MDN · content-visibility — https://developer.mozilla.org/en-US/docs/Web/CSS/content-visibility
- MDN · `@property` — https://developer.mozilla.org/en-US/docs/Web/CSS/@property
- MDN · `prefers-reduced-motion` — https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
- MDN · `prefers-contrast` — https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-contrast
- MDN · `forced-colors` — https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors
- 本机实测：`CSS.supports()` 探测页在 Chromium 159.0.8154.112 headless 运行（2026-12-29）；设备 `dumpsys webviewupdate` 显示 WebView 159.0.8154.107。
- 说明：Chrome 各版本对应日期为公开版本表；个别新特性（`animation-trigger`、`timeline-trigger`、`::scroll-marker`、`@function`）的跨引擎状态以 2026-12 为准，落地前重跑探测页。
