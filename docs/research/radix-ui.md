# Radix UI 调研档案（2025–2027）

> 调研日期：2026-12-29。快照口径：统一包 `radix-ui` 1.8.x（2026-10）、`@radix-ui/themes` 3.3.0（2026-01-31）、`@radix-ui/colors` 3.0.0、`@radix-ui/react-icons` 1.3.2。
> 事实校正：题面所称「Themes 9 阶色阶」不成立——Radix Colors 是 **12 阶**（1–12，每阶另有 alpha 版 `a1–a12`）；「9 阶」的是间距 `--space-1..9` 与字阶 `--font-size-1..9`。
> 一句话结论：Radix =「无样式行为原语（Primitives）+ 预样式主题库（Themes）+ 感知均匀色谱（Colors）」三层，把可访问性行为沉淀为可组合部件，把视觉决策外化为 `data-*` 状态属性与 CSS 变量。

## 1. 设计哲学与定位

**一句话**：行为归原语、样式归使用方、状态写进 DOM 属性、色彩按「每步一职」组织；2025–2026 年它完成了从「几十个独立包」到「单一 `radix-ui` 包」的收敛，同时把「默认底层」的位置让给了同源团队的新项目 Base UI。

三条原则：

1. **行为与样式分离**：Primitives 不写任何视觉；状态以 `data-state`、`data-orientation`、`data-side`、`data-highlighted` 等暴露给 CSS。
2. **组合优于配置**：`asChild` / Slot 把行为注入任意元素；Root / Trigger / Content 复合部件；受控与非受控同一套 API（`value` / `defaultValue` / `onValueChange`）。
3. **可访问性是默认值**：按 WAI-ARIA APG 实现键盘、焦点、ARIA；例如 AlertDialog 打开时程序化聚焦 Cancel 按钮。

### 2025–2026 现状（附依据）

- **2025-01-22**：统一 `radix-ui` 包 1.1.0（单入口、tree-shakable，替代几十个 `@radix-ui/react-*`）；2026-02 shadcn 的 `new-york` 风格也切到它。
- **2025-04 / 05**：新增 `unstable_OneTimePasswordField`（逐字符输入、整段粘贴、自动提交）、`unstable_PasswordToggleField`（可见性切换，焦点策略区分指针与键盘）；之后进入 1.4.x。
- **2026 年**：新增 Form（异步校验 matcher）、Popover.Title/Description（10-05）、ScrollArea.Content（10-05）、Popper `collisionStrategy`（12-16）、FocusScope `useFocusScopeTabBoundary`（12-25）；7–12 月发布以修复为主。
- **Themes 3.3.0**（2026-01-31）：组件 50+（`components/index` 导出 58 项）；Colors 3.0.0 自 2023-10 未变（12 阶已稳定）。
- **2026-07**：shadcn 新项目默认底层改为 Base UI（同一批 Radix/MUI/Floating UI 作者，1.0 于 2026-02 稳定，2026-10 为 1.9.0）。官方明确 Radix「not deprecated」，但社区观察其发布节奏放缓（2025-08 至 2026-06 有约 10 个月空窗）。

## 2. 度量体系

| 维度 | 取值（源码核对） | 说明 |
| --- | --- | --- |
| 间距 | `--space-1..9` = **4 / 8 / 12 / 16 / 24 / 32 / 40 / 48 / 64 px**，全部 `calc(Npx * var(--scaling))` | 无 20px 档；4→16 后直接跳 24 |
| 圆角 | `--radius-1..6` = **3 / 4 / 6 / 8 / 12 / 16 px** × `--scaling` × `--radius-factor` | factor：`none 0`、`small 0.75`、`medium 1`（默认）、`large 1.5`、`full 1.5`；`--radius-full` 仅 `full` 时 9999px（其余 0）；`--radius-thumb` 在 none/small 为 0.5px、medium 及以上为 9999px（保证 Checkbox 永不变药丸） |
| 字阶 | 9 档 字号/行高：1 `12/16`、2 `14/20`、3 `16/24`（默认正文）、4 `18/26`、5 `20/28`、6 `24/30`、7 `28/36`、8 `35/40`、9 `60/60` | 字距 +0.0025em（1 档）→ −0.025em（9 档）；字重 300/400/500/700；leading-trim 上 0.42em / 下 0.36em；代码字号 ×0.95、字距 −0.007em |
| 阴影 | 6 级 `--shadow-1..6`；全部以 `0 0 0 1px var(--gray-a3)` 细环起头再叠偏移；1 级为 inset 环；6 级 = 细环 + `0 12px 60px var(--black-a3)` + `0 16px 64px var(--black-a2)` + `0 16px 36px -20px var(--gray-a7)` | 阴影自带 1px 边界，所以组件普遍不再写 border |
| z 层级 | **无 z-index 令牌标尺** | 层级靠 Portal 挂载顺序与层栈（DismissableLayer）；Themes 不提供 `--z-*` |
| 目标尺寸 | Button size 1–4 = `--space-5..8` = **24 / 32 / 40 / 48 px**（默认 2 = 32px），水平内边距 8/12/16/24；TextField size 1–3 高 24/32/40px；Table 行最小高 36 / 44 / 48px；Switch 高 16 / 20 / 24px（宽 = 1.75×高） | 默认档 32px，触屏需显式选 size 4（48px）或 Table size 2（44px）；TextField 默认 32px |
| 断点 | `initial 0`、`xs 520`、`sm 768`、`md 1024`、`lg 1280`、`xl 1640` px（`@custom-media`） | 响应式属性对象写法：`size={{ initial: "3", md: "5", xl: "7" }}` |
| 容器 | `--container-1..4` = 448 / 688 / 880 / 1136 px | 与断点匹配的阅读宽度 |
| 缩放 | `scaling` 90 / 95 / 100 / 105 / 110%（0.9–1.1，默认 1） | 同乘间距、字号、行高、圆角；自定义样式写 `calc(Npx * var(--scaling))` 即可加入 |
| 光标 | `--cursor-button: default`、`--cursor-disabled: not-allowed`、`--cursor-link: pointer` | 按钮默认不用手型指针（与多数库相反） |

## 3. 令牌架构

### 12 阶色阶「每步一职」

| 步 | 角色 | 步 | 角色 |
| --- | --- | --- | --- |
| 1 | 应用背景 | 7 | 交互元素边框、焦点环 |
| 2 | 微弱背景（卡片、侧栏、条纹） | 8 | 悬停边框、更强焦点环 |
| 3 | 组件背景（默认） | 9 | **实心填充**（最高彩度） |
| 4 | 组件背景（悬停） | 10 | 实心填充（悬停） |
| 5 | 组件背景（按下 / 选中） | 11 | 低对比文字 |
| 6 | 微弱边框、分隔线 | 12 | 高对比文字 |

- 1–2 可互换；3–5 为透明底组件的 normal / hover / pressed；6 非交互边框、7 交互边框、8 悬停边框与焦点环。
- **9 阶彩度最高**，多数颜色配白字，例外：Sky、Mint、Lime、Yellow、Amber 的 9/10 阶配深色字。
- **11 / 12 阶在同色系 2 阶背景上保证 APCA Lc 60 / Lc 90**（不是「看起来够深」，是色阶生成时的硬约束）。
- 每阶有 alpha 版 `--indigo-a9`，用于叠层、半透明面板与阴影。

### 主题与语义别名

- **26 个 accent 色**（gray, gold, bronze, brown, yellow, amber, orange, tomato, red, ruby, crimson, pink, plum, purple, violet, iris, indigo, blue, cyan, teal, jade, green, grass, lime, mint, sky），默认 `indigo`；**6 个 gray + auto**（gray, mauve, slate, sage, olive, sand），默认 `auto`。
- 每个 accent 产出 `--accent-1..12`、`--accent-a1..a12`、`--accent-contrast`（9 阶上的对比文字色）、`--accent-surface`、`--accent-indicator`、`--accent-track`；焦点环别名 `--focus-1..12` / `--focus-a1..a12`。
- 语义别名：`--color-background`（light `white` / dark `var(--gray-1)`）、`--color-overlay`（`black-a6` / `black-a8`）、`--color-panel-solid`（`white` / `gray-2`）、`--color-panel-translucent`（`rgba(255,255,255,0.7)` / `gray-a2`）、`--color-surface`（`rgba(255,255,255,0.85)` / `rgba(0,0,0,0.25)`）、`--color-transparent`。
- **没有 shadcn 式 `X / X-foreground` 变量对**：文字默认 `var(--gray-12)` 配 `gray-1/2` 底，彩色实心按钮用 `accent-9` + `--accent-contrast`。

### 主题覆盖方式

`<Theme>` 七个开关：`appearance`（inherit / light / dark，默认 inherit）、`accentColor`（默认 indigo）、`grayColor`（默认 auto）、`radius`（none / small / medium / large / full，默认 medium）、`scaling`（90–110%，默认 100%）、`panelBackground`（solid / translucent，默认 translucent）、`hasBackground`（默认 true）。类名 `.light` / `.light-theme` / `.dark` / `.dark-theme` 与 next-themes 兼容，并同步 `color-scheme`；嵌套 `<Theme>` 继承并可局部覆盖。`highContrast` 把文字从 11 阶抬到 12 阶。
**Kbd 专有令牌** `--kbd-box-shadow`：6 层内阴影，浅色/深色各一套，键帽厚度的来源。

## 4. 组件语法

- **复合部件树**：`Dialog.Root > Trigger + Portal > Overlay + Content > Title / Description / Close`；`DropdownMenu.Root > Trigger + Portal > Content > Item / RadioItem / CheckboxItem / Sub`；`ScrollArea.Root > Viewport > Content + Scrollbar > Thumb + Corner`。
- **`data-*` 状态属性**：`data-state`（open / closed / checked / unchecked / active / visible / hidden / delayed-open）、`data-orientation`（horizontal / vertical）、`data-side`、`data-align`、`data-highlighted`、`data-disabled`、`data-placeholder`；Scrollbar/Thumb 用 `data-state="visible|hidden"`。
- **受控 / 非受控**：`useControllableState({ value, defaultValue, onValueChange })`；传了 `value` 就以外部为准，内部状态失效；所有 Root 部件统一 `open / defaultOpen / onOpenChange` 模式。
- **`asChild` / Slot 合并规则**（源码 `mergeProps`）：子元素 props 覆盖原语；`onX` 事件组合——先调子、再调原语，子返回值生效；`style` 浅合并子覆盖；`className` 空格拼接；`aria-describedby` 串联；ref 组合；只接受单个子元素；可多层嵌套（Tooltip.Trigger asChild > Dialog.Trigger asChild > 自定义按钮）；`Slottable` 允许子元素内带插槽内容。
- **表单**：`Label` 支持多控件；Checkbox / Switch / RadioGroup 内含 BubbleInput 隐藏输入参与表单提交；`OneTimePasswordField`（逐字符 + 整段粘贴 + 自动提交 + 隐藏 input）；`PasswordToggleField`（指针点击后焦点回还、键盘操作保留焦点、提交后重置可见性）；`Form`（2026，异步校验 matcher、跨窗口、保留校验消息）。
- **列表 / 键盘导航（RovingFocusGroup）**：整组只有一个 Tab 停靠点（当前项 `tabIndex=0`，其余 `-1`）；Tab 离开组；方向键沿 `orientation`（未设 orientation 则四向都可用）；`Home`/`PageUp` → 首项，`End`/`PageDown` → 末项；`loop` 默认 **false**；RTL 下左右翻转（上下不翻）；带 Meta/Ctrl/Alt/Shift 的组合键不拦截；2026-12 修复连按方向键丢焦点。
- **弹层三件套**：
  - `FocusScope`：`trapped`（默认 false）、`loop`（默认 false）、`onMountAutoFocus` / `onUnmountAutoFocus`；挂载聚焦首个候选并派发 `focusScope.autoFocusOnMount`，卸载把焦点还给挂载前的元素并派发 `focusScope.autoFocusOnUnmount`；`paused` 支持嵌套层；MutationObserver 观察 DOM 变化；2026 支持 shadow root、原生 radio 组单停靠点。
  - `DismissableLayer`：全局层栈只让**最顶层**响应 Escape（`isHighestLayer`）；`disableOutsidePointerEvents` 时把 `document.body.style.pointerEvents` 置 `none`，解锁时恢复原值；外部指针/焦点事件用 `setTimeout(…, 0)` 延后一帧再判，避免同一次点击穿透；`branches` 记录嵌套层，点在分支内不触发 outside 关闭；事件为可取消的 CustomEvent。
  - `Popper` 默认值：`sideOffset=0`、`avoidCollisions=true`、`collisionPadding=0`、`sticky='partial'`、`hideWhenDetached=false`、`updatePositionStrategy='optimized'`、`strategy='fixed'`；箭头高度计入偏移（`mainAxis: sideOffset + arrowHeight`）；CSS 变量 `--radix-popper-available-width/height`、`--radix-popper-anchor-width/height`、`--radix-popper-transform-origin`；2026-12 新增 `collisionStrategy: 'shift' | 'flip'`。
- **ScrollArea**：`type` 默认 **`hover`**（auto / always / scroll / hover）、`scrollHideDelay` 默认 **600ms**、`orientation` 默认 vertical、`forceMount`；`data-state=visible|hidden`；2026-10 新增显式 `ScrollArea.Content` 与 `disableImplicitContentElement`，下一大版本不再隐式创建内容包裹层。
- **弹窗/菜单**：Dialog 背景 inert；AlertDialog 自动聚焦 Cancel；菜单关闭动画期间不再抢焦点（2026-12）；IME 组合输入期间不处理 Escape/Tab（2026-12）。

## 5. 动效规律

- **机制**：CSS keyframes 按 `[data-state="open"]` / `[data-state="closed"]` 驱动；`Presence` 在退出动画期间保持挂载——监听 `animationstart` / `animationend` / `animationcancel`，`animation-fill-mode: forwards` 防止节点卸载前闪一下，无动画时走定时器兜底；`forceMount` 把挂载权交给 JS 动画库（如 React Spring）。
- **Themes 3.3.0 实测时长与曲线**（构建 CSS）：统一曲线 **`cubic-bezier(0.16, 1, 0.3, 1)`**；PopperContent 打开 160ms / 关闭 100ms；Tooltip 140ms；Dialog 遮罩淡入 200ms / 淡出 160ms，内容打开 200ms（`translateY(5px) scale(0.97)` → `0 / 1`）、关闭 100ms（→ `scale(0.99)`）；Spinner 800ms。
- **减少动效**：Themes 把动画块整体包在 `@media (prefers-reduced-motion: no-preference)`（构建 CSS 3 处）→ `reduce` 时直接无动画、无时长。
- **可中断性**：`data-state` 翻转即重放/反向；`Presence` 用 `animationcancel` 判定当前动画（中途打断进入退出动画不会误触发 `animationend`）；2026 年多次修复「动画被打断后的焦点还原」。
- **无内置时长令牌**：Primitives 不规定任何毫秒数；Themes 的 100–200ms 写在组件 CSS 里，不可主题化。

## 6. 信息密度与排版策略

- **正文默认**：size 3 = 16px / 24px 行高（1.5）；标题 1–9 有独立行高（16/18/22/24/26/30/36/40/60）；leading-trim 首尾裁剪 0.42em / 0.36em，让标题与容器边缘对齐。
- **大字收紧**：12px 时 +0.0025em，35px 时 −0.01em，60px 时 −0.025em。
- **表格**：size 1 / 2 / 3 行最小高 **36 / 44 / 48px**，单元内边距 `space-2` / `space-3` / `space-3 + space-4`，圆角 `radius-3 / 4 / 4`，字号 2 / 2 / 3 档；行分隔不是 border 而是 `box-shadow: inset 0 -1px var(--gray-a5)`。
- **DataList** 承担键值对展示；`Text` 支持 `truncate`、`wrap="balance|pretty"`；`highContrast` 提升文字到 12 阶。
- **数字对齐**：Themes 构建 CSS 中 `tabular-nums` / `font-variant-numeric` 出现 **0 次** → 这是缺口，顺码的料号、数量、日期必须自定等宽数字。
- **密度**：没有 comfortable/compact 档，只有 scaling 百分比整体缩放（间距、字号、行高、圆角同乘）；默认控件 32px，Table 默认 44px 行高。

## 7. 可访问性

- **APG 对齐**：官方声明遵循 WAI-ARIA Authoring Practices，并为非原生控件补齐 role / aria；键盘行为由 RovingFocusGroup 等原语提供；AlertDialog 打开即聚焦 Cancel。开发者仍负责 accessible name（Label 或 aria-label）。
- **焦点环**：`outline: 2px solid var(--focus-8); outline-offset: 2px`（默认），部分控件 `outline-offset: -1px` 内嵌；只在 `:focus-visible` 显示；`--focus-8` 是 accent 色阶的 8 阶，比 shadcn 的 alpha 环更稳。
- **弹层**：Dialog 背景 inert；DismissableLayer 仅最顶层响应 Escape、嵌套分支不误关、触摸外部点击延后到抬起（2026-12 修复早期触摸误关）；去掉弹层的 `aria-controls` 直到打开才挂（2026-10 Popover）。
- **读屏 / 图标**：`AccessibleIcon` 让装饰图标 `aria-hidden` 而可访问名来自 label；`VisuallyHidden` 原语。
- **减少动效**：`prefers-reduced-motion: no-preference` 包裹；**强制颜色**：构建 CSS 中 `forced-colors` 出现 **0 次** → 需自补。
- **对比度**：11/12 阶保证 APCA Lc 60 / Lc 90（在 2 阶背景上）；9 阶实心按白字设计并列出 5 个例外色；焦点环用 8 阶承担 3:1 非文本对比。
- **目标尺寸**：默认 Button 32px、TextField 32px；触屏必须显式 `size="4"`（48px）或用 Table size 2（44px 行高）。
- **RTL 与多窗口**：`DirectionProvider` / `useDirection` 驱动 RovingFocus 左右翻转；2025–2026 修复 shadow root 内焦点陷阱、`window.open` 弹窗外部点击、Safari / iOS 遮罩点击。

## 8. 反模式

- 把默认 32px 的 Button / TextField 直接用于触屏。
- 用 9 阶当文字色、用 11 阶当实心底；在 Sky / Mint / Lime / Yellow / Amber 的 9 阶上放白字。
- 硬编码 `--gray-1` 而不走 `--color-background`（深色不跟随）。
- 把 `--space-*` 当固定 px 拼接（绕过 scaling）；自定义组件写死 px 不参与 scaling。
- 逐个组件设圆角数值而非 factor（Card / Dialog / Popover 只继承主题 radius，不接受局部 radius）。
- 直接依赖 `.rt-*` 内部类名（不是公开 API）。
- 继续安装几十个 `@radix-ui/react-*`（统一包已就绪，shadcn 2026-02 已切）。
- 期待 Primitives 提供 z-index、样式或动画时长（它不管）。
- 用 `asChild` 包裹不转发 ref、不展开 props 的自定义组件（行为丢失）。
- 把 `data-state` 样式只挂在 `:hover` 上（移动端粘滞）。
- 依赖 Themes 提供等宽数字、forced-colors、44px 触控档（它都不带）。

## 9. 工程代价与零依赖可借鉴性

- **分发体积**：统一 `radix-ui` 包 tree-shakable；`@radix-ui/themes@3.3.0` 的 `styles.css` 未压缩 **812,667 字节（≈813KB）**，含全部颜色与组件（可按需只引组件 CSS）；Colors 独立成包。
- **原语源码体量**（GitHub 原始 TSX 字节，2026-12）：`dismissable-layer` 36.6KB、`focus-scope` 26.1KB、`roving-focus` 21.8KB、`popper` 20.8KB、`presence` 12.4KB、`slot` 9.1KB → 机制复杂但有界。
- **零依赖原生可 1:1 移植（约 50–150 行 JS/项）**：层栈（数组 + 仅顶层响应 Escape）、`body.style.pointerEvents` 切换与恢复、`setTimeout(0)` 外部点击延后、焦点还原（先前聚焦元素）、roving tabindex（单个 0 其余 −1）、ScrollArea 600ms 滚动条淡出。
- **平台已部分替代**：原生 `<dialog>.showModal()` + `inert` 覆盖 FocusScope(trapped) 与背景惰性；Popover API + CSS anchor positioning 覆盖 Popper 基础定位；`aria-expanded` / `aria-controls` + CSS 足够表达开关态。
- **不建议移植**：Popper 完整碰撞检测（Floating UI 体量）、Presence 动画等待、OTP / Password Toggle 字段。
- **Themes 不能直接搬**：预样式强耦合 React 与 26 套色板；借其**公式**（12 阶角色、scaling、radius factor）而不是 CSS 文件。

## 10. 审美取向与辨识度

- **识别符号**：高彩度 `accent-9` 实心 + 中性灰 1/2 阶底 + 6/7 阶 1px 细线 + 以 1px 环起头的 6 级阴影 + 默认半透明面板（`rgba(255,255,255,0.7)`）+ 6–16px 中圆角。
- **排版**：系统字体栈、16/24 正文、大字收紧字距；`Kbd` 是拟物键帽（6 层内阴影、`0.75em` 字号、`min-width 1.75em`、`line-height 1.7em`、圆角 `radius-factor × 0.35em`、classic/soft 两变体、size 1–9、120ms 过渡、hover 40ms）。
- **气质**：工程理性、克制、精致；没有 Material 的大面积色块，也没有 Tailwind 式大留白，信息密度中高。
- **2026 后的位置**：shadcn 默认切 Base UI 后，Radix 视觉语言仍是「现代 SaaS 默认脸」，但作为「默认底层」的引领地位已让渡；其辨识度更多来自色阶与状态属性这套「隐形语法」。

## 11. 对顺码 3.0 的可借鉴清单 Top 8

| # | 机制 / 取值 | 用法设想 | 风险 |
| --- | --- | --- | --- |
| 1 | 12 阶色阶「每步一职」：3–5 组件背景默认/悬停/按下，6–8 边框/焦点，9 实心（最高彩度），11/12 文字（APCA Lc 60 / Lc 90） | 给顺码 `success / warn / danger / primary` 各建 12 阶语义映射表，实心底用 9 阶、文字用 11/12 阶，焦点环用 8 阶保证 3:1 | 顺码现有 7 角色 OKLCH 自算，不必引入整套 12 阶，否则令牌翻倍 |
| 2 | 主题级 `scaling` 90–110%：`calc(4px * var(--scaling))` 同乘间距/字号/行高/圆角 | 给「手机 / 平板 / 车间大屏」一个 `--scale` 乘子，只影响间距与字号，不改触控盒 | 48px 目标必须写 `max(48px, calc(...))` 防缩放后低于底线 |
| 3 | `--radius-factor`（0 / 0.75 / 1 / 1.5 / 1.5）+ `--radius-1..6`（3/4/6/8/12/16px × scaling × factor）+ `--radius-thumb` | 顺码圆角改成「基半径 × 档位因子」，外半径 − 间隙 = 内半径 的嵌套规则自动成立；Checkbox 类控件用 `--radius-thumb` 永不药丸 | 数据标记/状态条必须固定 0px，不能被 factor 带动 |
| 4 | `asChild` / Slot 合并规则：子覆盖、`onX` 子先父后且子返回值生效、`style` 浅合并、`className` 拼接、`aria-describedby` 串联 | 零依赖实现 30 行 `composeProps()`：让「主按钮」既能渲染 `<button>` 也能渲染 `<a>`，行为（按下、禁用、焦点环）自动带上 | 事件顺序（子先父后）必须写进测试，否则嵌套手势会互相吞掉 |
| 5 | `FocusScope`：`trapped` + `loop` + 挂载聚焦首候选 + 卸载还焦点给先前元素 + `paused` 支持嵌套 | `dialog.sheet` 关闭时必把焦点还给触发按钮（`partFlowBack` 同级），嵌套确认框用 `paused` 栈避免双层陷阱打架 | 原生 `<dialog>` 已自带焦点陷阱与 inert，重复实现会双重聚焦；先测再补 |
| 6 | `DismissableLayer`：层栈仅顶层响应 Escape；`disableOutsidePointerEvents` 切 body `pointer-events: none` 并恢复；`setTimeout(0)` 隔开同一帧点击；`branches` 防嵌套误关 | 底部面板 + 确认弹窗叠层时，仅最上层响应返回键/外部点击；扫码枪回车与「同一次点击」隔离 | Android WebView 触摸延迟与 `partFlowBack` 返回键栈需统一仲裁 |
| 7 | `Popper` 默认值：`sideOffset 0`、`avoidCollisions true`、`collisionPadding 0`、`sticky 'partial'`、`strategy 'fixed'`；CSS 变量 `--radix-popper-available-height`、`anchor-width`、`transform-origin` | 扫码结果浮层/下拉用 `available-height` 限高滚动，`transform-origin` 跟随锚点；只做「上/下/居中」三态即可 | 自研完整碰撞检测成本高；顺码场景有限，不要照搬 Floating UI |
| 8 | `RovingFocusGroup`：单 Tab 停靠点（0 / −1）、方向键沿 orientation、Home/End 首尾、`loop` 默认 false、RTL 翻转 | 直接用于 `jump-grid` 序号网格（44px 单元）与分段控件：方向键/Home/End 一键跳件，Tab 只停一次 | 触屏无键盘路径，键盘逻辑必须与点击/扫码并行可达 |

## 2030–2040 演进预判

1. **行为原语标准化为「状态机协议」**：Radix 把行为沉淀成 `data-state` 式属性，Base UI 用 `data-open/data-starting-style`，React Aria 用 `data-selected/data-focus-visible`，shadcn 再用归一化变体抹平差异；同时 WAI-ARIA APG 仍是共同底稿。依据：2026-07 shadcn 三底层并存与 `shadcn/tailwind.css` 归一化变体。到 2030 年，跨库共享的是「状态名 + 键盘表」而不是某个库的组件。
2. **原生平台吃掉大部分弹层与焦点原语**：`<dialog>.showModal()`、`inert`、Popover API、CSS anchor positioning 已在补齐 FocusScope / DismissableLayer / Popper 的核心能力；Radix 2026 年大量修复集中在 shadow DOM、多窗口、`<Activity>`、Suspense 这类平台边界。依据：2026-10 至 2026-12 的 releases 条目。到 2030–2040 年，JS 原语退居 polyfill 与状态机编排，零依赖原生的性价比大幅提升（顺码路线受益）。
3. **色彩从「取色板」走向「算法生成 + 感知对比约束」**：Radix 12 阶的 11/12 阶硬保证 APCA Lc 60 / Lc 90，9 阶最高彩度并列出浅色例外，配合 P3 声明与 alpha 阶。依据：Colors 3.0.0 稳定、APCA 指标写进色阶文档。未来主题将由「基色 + 对比度目标 + 色域」生成，而非手工选 12 个值；WCAG 3 / APCA 与 P3 将成默认校验。
4. **密度与缩放成为设备/情境驱动的一等参数**：Themes 用 `scaling` 90–110% 与 `radius-factor` 两个乘子重塑全站，shadcn 用 style 层（Rhea 32px、Mira 28px）表达同一件事。依据：Themes 的 scaling/radius 源码变量与 Luma/Sera/Rhea 的连续发布。到 2030–2040 年，「一套令牌多档密度」会按指针类型、环境光、观看距离自动切换，而不是用户手选。
5. **Radix 角色转型为「稳定基石」而非引领者**：shadcn 2026-07 默认切 Base UI（同源团队、1.0 于 2026-02 稳定、组件更多），Radix 明确不弃用但 2026 下半年以修复为主。依据：shadcn 2026-07-base-ui-default changelog、Radix 2026-07 至 12 月 releases 全为修复与新字段。到 2030 年，Radix 的持久遗产是 12 阶色阶、`data-state` 与 `asChild` 这三套已被全行业吸收的语法，而非它自己的组件市场。

## Sources

- https://www.radix-ui.com/colors/docs/palette-composition/scales
- https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale
- https://www.radix-ui.com/themes/docs/components/theme
- https://www.radix-ui.com/themes/docs/overview/getting-started
- https://www.radix-ui.com/themes/docs/overview/layout
- https://www.radix-ui.com/themes/docs/theme/spacing
- https://www.radix-ui.com/themes/docs/theme/radius
- https://www.radix-ui.com/themes/docs/theme/breakpoints
- https://www.radix-ui.com/themes/docs/theme/dark-mode
- https://www.radix-ui.com/themes/docs/components/kbd
- https://www.radix-ui.com/themes/docs/components/button
- https://www.radix-ui.com/primitives/docs/overview/accessibility
- https://www.radix-ui.com/primitives/docs/overview/releases
- https://www.radix-ui.com/primitives/docs/guides/composition
- https://www.radix-ui.com/primitives/docs/guides/animation
- https://www.radix-ui.com/primitives/docs/components/scroll-area
- https://www.radix-ui.com/primitives/docs/utilities/dismissable-layer
- https://github.com/radix-ui/themes/blob/main/packages/radix-ui-themes/src/styles/tokens/space.css
- https://github.com/radix-ui/themes/blob/main/packages/radix-ui-themes/src/styles/tokens/radius.css
- https://github.com/radix-ui/themes/blob/main/packages/radix-ui-themes/src/styles/tokens/typography.css
- https://github.com/radix-ui/themes/blob/main/packages/radix-ui-themes/src/styles/tokens/shadow.css
- https://github.com/radix-ui/themes/blob/main/packages/radix-ui-themes/src/styles/tokens/scaling.css
- https://github.com/radix-ui/themes/blob/main/packages/radix-ui-themes/src/styles/tokens/color.css
- https://github.com/radix-ui/themes/blob/main/packages/radix-ui-themes/src/styles/breakpoints.css
- https://github.com/radix-ui/themes/blob/main/packages/radix-ui-themes/src/components/kbd.css
- https://github.com/radix-ui/themes/blob/main/packages/radix-ui-themes/src/components/table.css
- https://github.com/radix-ui/themes/blob/main/packages/radix-ui-themes/src/components/container.css
- https://github.com/radix-ui/themes/blob/main/packages/radix-ui-themes/src/components/_internal/base-button.css
- https://github.com/radix-ui/themes/blob/main/packages/radix-ui-themes/src/components/theme.props.tsx
- https://github.com/radix-ui/themes/blob/main/packages/radix-ui-themes/src/props/color.prop.ts
- https://github.com/radix-ui/themes/blob/main/packages/radix-ui-themes/src/props/radius.prop.ts
- https://github.com/radix-ui/primitives/blob/main/packages/react/focus-scope/src/focus-scope.tsx
- https://github.com/radix-ui/primitives/blob/main/packages/react/dismissable-layer/src/dismissable-layer.tsx
- https://github.com/radix-ui/primitives/blob/main/packages/react/popper/src/popper.tsx
- https://github.com/radix-ui/primitives/blob/main/packages/react/roving-focus/src/roving-focus-group.tsx
- https://github.com/radix-ui/primitives/blob/main/packages/react/presence/src/presence.tsx
- https://github.com/radix-ui/primitives/blob/main/packages/react/slot/src/slot.tsx
- https://github.com/radix-ui/primitives/blob/main/packages/react/radix-ui/CHANGELOG.md
- https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default
- https://base-ui.com/react/overview/quick-start
