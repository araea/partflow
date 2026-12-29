# Base UI 调研档案

> 调研日期：2026-12-29
> 版本锚点：`@base-ui/react@1.10.0`（2026-12-18）；1.0.0 稳定版发布于 2025-12-11，发布时 35 个无样式组件；包名由 `@base-ui-components/react` 改为 `@base-ui/react`。截至 1.10.0 文档索引有 39 个组件族，Listbox 与 Password Field 仍为 preview。
> 范围：Base UI React 全部组件与 handbook（Styling / Animation / Composition / Customization / Forms / TypeScript），重点 Drawer、Dialog、Popover、Slider、Toast。
> 总判断：Base UI 不是“另一套设计语言”，而是把状态、焦点、键盘、手势、过渡做成可组合的**行为层**。它不提供任何可照抄的视觉度量；顺码应借它的状态属性语法、可中断过渡和焦点合同，而不是 React 实现或演示皮相。

## 1. 设计哲学与定位

**一句话**：无样式、可访问、可组合的 React 行为原语库——把“组件如何工作”做到高质量，把“组件长什么样”完整留给使用方。

三条原则（官方 About 页）：
1. **Headless**：组件 “unstyled, don't bundle CSS, and don't prescribe a styling solution”；不绑定 Tailwind、CSS Modules、CSS-in-JS 中的任何一种，样式完全由应用控制。
2. **Accessible**：“Accessibility is our primary focus.” 组件遵循 WAI-ARIA design patterns，并在多浏览器、设备、平台、读屏器上测试；ARIA 属性、role、指针交互、键盘导航、焦点管理由库负责，视觉焦点指示由开发者负责。
3. **Composable**：“Component APIs are fully open”，可直接取得 DOM 节点、增删部件、用 `render` 把任意部件替换成自己的元素或组件；不是封闭的黑盒组件。

补充定位：
- 团队来自 Radix、Material UI、Floating UI 的作者群；MUI 官方把 Base UI 定为“long-term direction for foundational, unstyled components”，Material UI 的 NumberField 已构建其上，MUI Base 已被 Base UI 取代。
- 兼容策略：浏览器特性需 “Baseline Widely Available” 至少 **30 个月**；支持 React 17 及以上。
- 没有数据表格/Data Grid 组件；这是它与 MUI X 最明显的边界，也是顺码不能只靠 Base UI 的原因。

→ **顺码裁决**：把 Base UI 当作“行为规格书”而非皮肤库。可迁移的是状态命名、焦点回收、过渡生命周期、手势冲突仲裁；不迁移 React 组件树，也不采用其演示中的 32px 桌面密度。

## 2. 度量体系

**核心事实：Base UI 没有设计令牌系统。** 它不提供 spacing、grid、radius、font scale、shadow、breakpoint、z-index、触控目标的默认值，也不输出 CSS。度量体系只能从两个地方观察：一是组件运行时暴露的 CSS 变量，二是文档示例里的参考尺寸（不是库的默认 API）。

**A. 运行时几何 CSS 变量（组件实际写入 DOM 的机制）**

| 来源 | 变量 | 含义 |
|---|---|---|
| Positioner / Popup（Popover、Menu、Select、Tooltip、Autocomplete） | `--anchor-width`、`--anchor-height`、`--available-width`、`--available-height`、`--transform-origin`、`--positioner-width`、`--positioner-height`、`--popup-width`、`--popup-height` | 锚点/可用空间/弹层尺寸与变换原点，浮动定位由 JS 测量后写入变量，样式层无需读取布局 |
| Drawer | `--drawer-swipe-movement-x/y`、`--drawer-swipe-progress`（0–1）、`--drawer-swipe-strength`、`--drawer-snap-point-offset`、`--drawer-height`、`--drawer-frontmost-height`、`--nested-drawers`、`--drawer-keyboard-inset`、`--bleed` | 手势位移、吸附点偏移、嵌套层级、软键盘 inset、安全区出血 |
| Toast | `--toast-index`、`--toast-height`、`--toast-frontmost-height`、`--toast-offset-y`、`--toast-swipe-movement-x/y` | 堆叠序号、动态高度、滑动位移 |
| Accordion / Collapsible | `--accordion-panel-height`、`--collapsible-panel-height` | 面板展开高度，供高度过渡使用 |
| Tabs | `--active-tab-width`、`--active-tab-left` | 活动指示条位置/宽度 |
| ScrollArea | `--scroll-area-overflow-y-start/end`、`--scroll-area-overflow-x-start/end` | 溢出边缘状态 |

**B. 文档示例的参考几何（Tailwind v4 示例，不是 Base UI 强制值）**

- 按钮高 **32px**（`h-8`）、左右 padding 12px、14px 字号；输入框高 32px，粗指针下用 `any-pointer-coarse:text-base` 切到 **16px** 字号；Checkbox/Radio **16px**（`size-4`）；Switch **36×20px**（`h-5 w-9`，内边距 2px，滑块约 16px）；Slider 滑块 16px，控制区上下 padding 12px（命中高约 40px），轨道 4px。
- 焦点环：`outline: 2px solid`，offset 常为 **2px** 或内嵌 **-1px**；按钮/输入框用 `focus-visible`。
- 弹层：`sideOffset={8}`（Popover/Menu 示例）；Popup 最大宽 500px（基础示例）；Arrow 宽 12px、高 6px；Dialog 无默认宽度；Drawer 标准过渡 450ms；Toast 默认 `limit=3`、`timeout=5000ms`；Tooltip 前一个关闭后 **400ms** 内打开下一个会立即显示。
- 边框与阴影：文档演示统一用 1px 实线边框与 `0.25rem 0.25rem 0` 的硬偏移阴影（4px 4px），这是演示审美，不是库默认。

**C. 缺失项**

- 无断点系统：示例借用 Tailwind 默认 `md`（768px）；无栅格、无容器规则。
- 无 z-index 体系：文档要求应用根元素加 `isolation: isolate` 以便 portal 正确叠放；示例 portal 用 `z-50`，Toast 堆叠用 `z-[calc(1000-var(--toast-index))]`。
- 无字体、无行高、无最大行宽、无圆角令牌。

→ **顺码裁决**：Base UI 给不出可抄的数值，只能抄“把测量结果写成 CSS 变量”的机制。顺码保留自己的 4/8px 网格、44/48px 触控、6/8/12/20 圆角与 z-index 分层，把 Drawer/Sheet 的进度、可用高度、键盘 inset 也变量化。

## 3. 令牌架构

**没有主题对象、没有 token map、没有 CssVarsProvider。** Base UI 的“令牌接口”是四类 styling hooks 加一类组合入口：

1. `className`：字符串，或 `(state) => string`；`state` 是组件内部状态（如 `checked/open/pressed`）。
2. `style`：CSS 对象，或 `(state) => CSSProperties`。
3. **data attributes**：每个部件（part）暴露状态属性，CSS 用 `[data-*]` 选择。
4. **CSS 自定义属性**：运行时测量/手势值，见第 2 节。
5. `render`：替换元素或组件，见第 4 节。

**状态属性语法（文档与源码中出现的全集精选）**：

| 语义组 | 属性 |
|---|---|
| 开关/过渡 | `data-open`、`data-closed`、`data-starting-style`、`data-ending-style`、`data-instant` |
| 选择 | `data-checked`、`data-unchecked`、`data-selected`、`data-pressed`、`data-highlighted`、`data-indeterminate` |
| 可用性 | `data-disabled`、`data-readonly`、`data-required` |
| 表单状态 | `data-invalid`、`data-valid`、`data-dirty`、`data-touched`、`data-filled`、`data-focused`、`data-placeholder` |
| 定位 | `data-side`、`data-align`、`data-anchor-hidden`、`data-popup-open`、`data-popup-side`、`data-uncentered` |
| 方向/视图 | `data-orientation`、`data-activation-direction`、`data-current`、`data-previous`、`data-transitioning`、`data-nested` |
| 手势/拖拽 | `data-swiping`、`data-swipe-direction`、`data-dragging`、`data-scrubbing`、`data-hovering` |
| 列表/集合 | `data-expanded`、`data-panel-open`、`data-empty`、`data-list-empty`、`data-scrolling`、`data-limited`、`data-complete`、`data-revealed` |

- 这些属性不是零散约定，而是可类型化导出的接口：例如 `MenuItemDataAttributes.highlighted`、`MenuPositionerCssVariables.availableHeight`；状态对象也可在 `className`/`style` 回调里直接读。
- 与 MUI 对照：MUI 以 `theme.vars` 的“键值令牌”为中心，状态多为 `.Mui-*` 类名；Base UI 以“部件 + 状态属性 + 运行时变量”为中心，没有颜色/间距语义令牌。两者恰好是“静态令牌层”与“动态行为层”的互补。
- 管线：`CSPProvider`（v1.1）可给组件内联 `<style>/<script>` 加 nonce 或禁用内联样式；`DirectionProvider` 提供 RTL 方向；没有外层 ThemeProvider 的样式计算成本。

→ **顺码裁决**：建立两层契约：静态视觉走 `--pf-*` 令牌；动态行为走 `data-state` 与 `--pf-*` 几何变量。不要把颜色塞进 data 属性，也不要用 JS 写内联颜色。

## 4. 组件语法

- **复合部件（compound parts）**：每个组件由具名部件组成，可增删、可嵌套。例：Dialog = `Root + Trigger + Portal + Backdrop + Viewport? + Popup + Title + Description + Close`；Popover 另有 `Positioner + Arrow + Viewport`；Drawer 另有 `SwipeArea + Indent/IndentBackground + VirtualKeyboardProvider`。
- **状态模型**：默认非受控；传 `open/value/checked/pressed` 等则受控，并配 `onOpenChange/onValueChange/onCheckedChange/onPressedChange`。变更回调的第二个参数是 `eventDetails`：至少含 `reason`、`event`、`cancel()`、`allowPropagation()`、`isCanceled`、`isPropagationAllowed`；`OpenChangeEventDetails` 另含 `preventUnmountOnClose()`。
- **取消与接管**：`eventDetails.cancel()` 可以按原因拒绝一次变更（如 `reason === 'trigger-press'`）；对受控组件，被忽略的请求会保持 pending，直到外部 `open` prop 真正变化。`event.preventBaseUIHandler()` 可在 React 事件（`onClick/onPaste` 等）中阻止 Base UI 后续处理，但部分交互走原生事件，不保证生效；能按 reason 取消时优先取消。
- **`render` prop**：`<Menu.Trigger render={<MyButton size="md" />}>`。自定义组件必须 **forward ref 并把收到的 props 展开到真实 DOM**。支持任意深度嵌套与函数形式 `(props, state) => <span {...props}>`（极高性能敏感场景）。合并规则：class 合并（render 元素在前）；style 对象合并（render 元素的值胜）；事件处理都执行，先执行 render 元素上的，`event.preventBaseUIHandler()` 可截断后续；ref 全部合并（与 `mergeProps` 只保留最右 ref 不同）；同名普通属性 render 元素胜；`disabled` 等组件 props 由各部件独立读取，不能靠 render 元素覆盖。工具：`useRender`、`mergeProps`。
- **表单**：`Form` + `Field.Root name` + `Field.Label/Control/Description/Error`；选项组用 `Fieldset.Root render={<RadioGroup />}` + `Fieldset.Legend` + `Field.Item`。原生约束（`required/minLength/maxLength/pattern/step`）通过隐藏 input 参与校验；自定义 `validate` 可同步/异步，先过原生检查。`validationMode` 默认 `onSubmit`（提交时校验全部，之后只重验失效字段），可选 `onBlur/onChange`；`validationDebounceTime` 示例 300ms。服务端 `errors` 按字段名合并，字段值一变就清掉对应错误。
- **列表/选择**：Menu、Select、Combobox、Autocomplete、Listbox（preview）。`activateOnFocus` 默认 `false`（方向键/Home/End/typeahead 只移动焦点，不自动选中）；`multiple` 为 `false | true | 'opt-in'`；Space/Enter 等同点击，typeahead 期间 Space 继续搜索；高亮原因区分 `keyboard/pointer/none`。
- **弹层**：Dialog `modal` 默认 `true`；Popover 默认 `false`；Menu、Select 默认 `true`。Dialog/Drawer/Popover 支持 `modal='trap-focus'`：只陷阱焦点，不锁滚动、不禁外部指针。Popover `modal={true}` 时仅当 Popup 内渲染了 `Popover.Close` 才启用焦点陷阱（可视觉隐藏）。`initialFocus/finalFocus` 接受 `boolean | RefObject | (interactionType) => ...`，交互类型为 `mouse | touch | pen | keyboard`。`initialFocus` 默认第一个 tabbable；**触摸打开时焦点落到 Popup 自身，避免弹出软键盘**。
- **导航/折叠**：Tabs、Navigation Menu、Menubar、Toolbar、Accordion、Collapsible 遵循 APG；`data-activation-direction` 支持四向激活字幕/动画；`loopFocus` 因 APG 更新已弃用且不再影响焦点行为。
- **Toast**：`limit=3`（超出标 `data-limited` 并保留以便动画退出，不直接删除）、`timeout=5000ms`（0 为不自动关闭）、默认低优先级礼貌播报；滑动关闭可用 `data-base-ui-swipe-ignore` 豁免某后代。
- **Drawer**：`swipeDirection` 默认 `'down'`，可选 up/left/right；`snapPoints` 接受 0–1（视口比例）、>1（px）或 `'148px'`/`'30rem'` 字符串；`snapPoint/onSnapPointChange` 受控；`snapToSequentialPoints` 禁止快速滑动跨点；嵌套 Drawer 各自独立焦点管理。

→ **顺码裁决**：原生组件可照搬“Root/Popup/Title/Close + data-state + eventDetails(reason,cancel)”这层语法；特别是“触摸打开不自动聚焦输入”与“按 reason 拒绝关闭”，正对应扫码页防误触与提交中防误关。

## 5. 动效规律

**没有默认时长或默认过渡。** Base UI 提供状态属性和生命周期，由 CSS 决定时长；文档示例是参考，不是库默认。

- **CSS transition（推荐）**：进入时组件先带 `[data-starting-style]` 挂载，下一帧移除；关闭时加 `[data-ending-style]`，等过渡结束再卸载。示例：`transition: transform 150ms, opacity 150ms;`，起始/结束态 `opacity: 0; transform: scale(0.9)`。官方推荐 transition 而非 keyframes，理由很明确：“a transition can be smoothly cancelled midway”——打开途中关闭会平滑反向，不会跳变。
- **CSS keyframes**：用 `[data-open]`（可见）与 `[data-closed]`（隐藏），示例 250ms ease-out/ease-in；文档没有把 keyframes 描述为可中断。
- **关闭生命周期**：`open` 变 false 是立即发生的，但弹层进入 “closing phase” 直到动画结束。Base UI 会检测动画：CSS animation 总能检测，Motion 动画需包含 `opacity`。结束后才从 DOM 移除（或 `keepMounted` 时隐藏），并触发 `onOpenChangeComplete(false)`。若要等待保存等异步任务，在 `onOpenChange` 中 `eventDetails.preventUnmountOnClose()`，完成后再 `actionsRef.current.unmount()`。
- **`data-instant`**：表示本次过渡应瞬时完成（值可为 `'click' | 'dismiss'`，部分组件还有 `'group' | 'trigger-change'`）；用于“快速连续操作不要排队动画”的场景。v1.10 把它扩展到 Autocomplete/Combobox/Select 的 popup。
- **官方示例时长**：Popover 基础示例 100ms，完整示例 0.35s；Drawer 标准进入/退出 `450ms cubic-bezier(0.32, 0.72, 0, 1)`，滑动松手过渡 `calc(var(--drawer-swipe-strength) * 400ms)`；Drawer 底部栏键盘让位 260ms 同曲线；Toast 位移 500ms `cubic-bezier(0.22, 1, 0.36, 1)`、高度 150ms；Slider 的键盘步进走原生 `input[type=range]`，轨道/滑块过渡完全由应用样式决定。
- **Drawer 手势机制（v1.10.0 源码常量，内部实现，非公开 API）**：无 snap points 时，沿 `swipeDirection` 位移超过 `max(弹层主尺寸 × 50%, 10px)`，或速度达到 **0.5px/ms**，即关闭；有 snap points 时速度阈值 **0.5px/ms**，速度乘数 300、最大 4px/ms，松手动画时长限制在 80–360ms、强度标量 0.1–1。通用 `useSwipeDismiss` 的默认位移阈值 **40px**、反向取消 **10px**、速度采样最短 50ms、松手样本最老 80ms（设计为抵抗 Android 松手前多发的静止 move 事件）。滑动过程中把位移写入 `--drawer-swipe-movement-x/y`、进度写入 `--drawer-swipe-progress`，并缩短结束过渡。
- **焦点与过渡的关系**：`initialFocus` 在打开时决定焦点；`finalFocus` 在关闭后决定去向，默认回到 trigger 或关闭前焦点，函数形式能拿到 `mouse/touch/pen/keyboard`，因此可做到键盘关闭回触发点、触摸关闭不回输入框。Escape 只关最上层弹层（v1.10 修复）。
- **减弱动效**：Base UI **不自动处理** `prefers-reduced-motion`；文档 Drawer 示例自行加 `motion-reduce:transition-none` 与 `@media (prefers-reduced-motion: reduce) { transition-duration: 0ms; }`。

→ **顺码裁决**：采用 transition + `data-starting/ending-style` + `onOpenChangeComplete` 的可中断模型；**不采用** Drawer 的速度触发关闭（顺码现行手势规范已删除速度/惯性，只保留 1:1 跟手与 25% 阈值），但采用其“滑动进度变量 + 手势豁免区”的冲突仲裁思路。

## 6. 信息密度与排版策略

- **没有 density API、没有排版令牌、没有表格组件**。Base UI 不规定行高、列宽、字号、行宽或数字对齐；它只提供状态属性和部件结构，密度完全由应用 CSS 决定。
- 文档示例的默认密度是**桌面紧凑**：按钮 32px、文本框 32px、复选框/单选框 16px、Switch 36×20px、14px 字号。这与工业触屏的 44–48px 目标冲突；只有“粗指针切 16px 输入字号”这一条可直接借鉴。
- 可用于密度切换的机制：
  - `data-size` 不是 Base UI 的规范属性，但 `className`/`style` 回调能读组件 state，可自行加属性；
  - 状态属性让同一选择器体系覆盖 `disabled/invalid/highlighted/open`，密度主题只需在容器上改 CSS 变量与排列，不必改组件逻辑；
  - 运行时变量（`--available-height`、`--drawer-snap-point-offset`、`--toast-height`）使弹层尺寸随内容/视口变化，不需要预设固定高度。
- 排版：Base UI 不提供字体、字号、行高；文档示例用 14px 文本 + 16px 输入框（粗指针）；没有 CJK 行宽或数字等宽约束。`tabular-nums` 只在少数 demo（如 NumberField 输入）出现，不是库能力。
- 因为没有 Data Grid，Base UI 无法提供 MUI X 那种 52px 行高、150px 虚拟化缓冲、三档 density、列对齐等“信息密度基础设施”；高密度扫描列表必须顺码自建。

→ **顺码裁决**：Base UI 的演示密度不能直接用于顺码；采用其“粗指针 16px 输入”与“运行时尺寸变量”，密度、行高、数字对齐仍按顺码 48px 行高/13–14px 等宽数字执行。

## 7. 可访问性

- **官方立场**：无障碍是首要优先级；组件处理 ARIA 属性、role、指针交互、键盘导航和焦点管理，遵循 WAI-ARIA Authoring Practices。常见键盘支持：方向键、字母数字键、Home、End、Enter、Esc；列表支持 typeahead，焦点与高亮分离（`data-highlighted`）。
- **证据边界**：官方没有给出 WCAG 2.2 等级声明或逐准则符合性报告；只说在多浏览器、设备、平台、读屏器上测试。明确把两块留给开发者：“it's the developer's responsibility to visually indicate focus”（建议用 `:focus`/`:focus-visible`），以及颜色对比（建议至少满足最低对比要求，非严格场景可考虑 APCA）。文档没有触控目标尺寸规范、没有 forced-colors 方案、没有内置 reduced-motion。
- **焦点管理**：Dialog/Drawer/Popover 等提供 `initialFocus` 与 `finalFocus`：
  - `initialFocus`：`false` 不移动；`true` 走默认（第一个 tabbable；**触摸打开时聚焦 Popup 本身以避免软键盘**）；传 ref 或函数（函数收到 `openType`，返回目标元素/boolean/null）。
  - `finalFocus`：`false` 不移动；`true` 回 trigger 或之前焦点；传 ref 或函数（收到 `closeType: mouse|touch|pen|keyboard`）。触发元素已卸载时可显式指定 ref。
  - Dialog `modal=true` 时焦点陷阱、锁页面滚动、禁止外部指针；背景内容 inert；Tab/Shift+Tab 在弹层内循环；关闭后焦点回到触发点。Escape 仅关闭最上层；v1.10 增加 focus guards 与焦点恢复修复。
- **语义与标签**：`Field`/`Form`/`Fieldset` 自动关联 label、description、error；`Select.Label`、`Slider.Label` 专用标签；多滑块每个 thumb 必须单独 `aria-label`；无可视标签时在控件上放 `aria-label`；组合用 `Fieldset.Legend`，选项用 `Field.Item`。原生约束通过隐藏 input 触发，读屏能拿到 required/pattern 等语义。
- **弹层语义**：Dialog/AlertDialog 有 title/description 关联与角色语义；可用 `portal` 放在根层级；`popup` 的 `pointer-events: none`、内部可见内容再 `pointer-events: auto`，让视觉上超出彩色背景的内容仍可点、可 Tab、可被读屏发现；触摸读屏用户需要 Popup 内可关闭，因此 `modal` 模式要求在 Popup 内渲染 `Dialog.Close`（可视觉隐藏）。
- **状态播报**：Toast 默认低优先级礼貌播报（`aria-live` polite 语义），`data-limited` 保留超限项以便动画退出；Progress/Meter 有 status 语义；Dialog 打开时背景 `aria-hidden`，v1.10 还会隐藏模态外 `aria-live="off"` 内容。
- **目标尺寸（文档示例，非保证）**：按钮 32px、Checkbox 16px、Switch 高 20px、Slider 命中高约 40px；均不满足顺码 44/48px 要求。Base UI 不会阻止你放大，但也不会提醒你放大。
- **强制颜色**：没有内置媒体查询或系统色 token 表；需要应用自行处理 `@media (forced-colors: active)`，并自行验证 `outline` 是否保留。
- **减弱动效**：不自动处理，见第 5 节。

→ **顺码裁决**：Base UI 的行为与焦点合同很强，但视觉无障碍几乎全交给应用。顺码必须补齐 3px 焦点环、44/48px 目标、forced-colors、状态播报与 reduced-motion，不能因为“用了 Base UI 思路”就认为无障碍完成。

## 8. 反模式

- **只写 `:focus`、不写 `:focus-visible`**：Base UI 明确把视觉焦点指示留给开发者，键盘用户会失去定位；也不要把 outline 去掉后用低对比 box-shadow 代替。
- **直接照抄演示的 32px 控件/16px 复选框/20px 高开关**：这是桌面 demo 密度，触屏与戴手套场景不合格；`any-pointer-coarse` 应整体抬高交互尺寸，而不只是输入字号。
- **只写 `data-starting-style` 不写 `data-ending-style`**：会正常淡入、关闭时突然消失；两边需要同一组隐藏态并配真实 `transition` 属性，否则过渡静默失效。
- **本可中断却用 keyframes**：keyframes 无法平滑反向；关闭途中重新打开或快速连点会跳变。
- **忘记 `prefers-reduced-motion`**：Base UI 不会自动归零时长；必须自己写媒体查询或主题开关。
- **`render` 目标不 forward ref、不展开 props**：焦点管理、定位、事件全部失效；同时注意 render 元素上的普通属性会覆盖部件属性，`disabled` 不能靠它传。
- **给 Popover 开 `modal` 却没在 Popup 内放 `Popover.Close`**：焦点陷阱不会启用，触摸读屏用户也可能无路退出；Dialog 模态应始终提供可见或 `sr-only` 的 `Dialog.Close`。
- **只靠 Esc 或点背景关闭**：Base UI 文档也要求提供可见关闭控件；Backdrop 点击、Escape 只应作为加速路径。
- **忘了 `isolation: isolate` 与 iOS 26 backdrop 规则**：portal 可能被页面 z-index 压住；iOS 26+ 需要 `position: absolute` 的 backdrop 与全局 `body { position: relative; }`，否则视口覆盖不完整。
- **在横向轮播/滑块里不标 `data-base-ui-swipe-ignore`**：Drawer/Toast 的横向手势与内部拖动打架；仅当某轴自己处理触摸时才写 `x` 或 `y`。
- **用 Base UI 做数据网格**：它没有 Table/DataGrid，虚拟化、列宽、键盘网格语义都要自建。
- **把 `eventDetails.cancel()` 当作延迟控制**：受控组件里被取消的请求会保持 pending 直到 `open` prop 变化；异步关闭应使用 `preventUnmountOnClose()` + `actionsRef.unmount()`，且不要在 await 之后再调用前者。

## 9. 工程代价

- **运行时依赖**：`@base-ui/react@1.10.0` 有 5 个运行时依赖：`@base-ui/utils`、`@floating-ui/react-dom`、`@floating-ui/utils`、`use-sync-external-store`、`@babel/runtime`；npm 解包约 **11.1MB / 3738 文件**，`sideEffects: false`，按组件入口 tree-shakable。没有 CSS 包、没有样式引擎运行时，但仍有 React 渲染、浮层测量与焦点管理成本。
- **每个组件单独 JSON 导入**：`import { Drawer } from '@base-ui/react/drawer'`；所有组件同包发布，便于版本对齐，但未用到的组件要靠 tree-shaking 去除。浮层定位依赖 Floating UI，不在零依赖原生项目里可用。
- **平台适配成本**：portal 需要根 `isolation: isolate`；iOS 26 的 backdrop 需 absolute；iOS 软键盘与滚动锁定有专门 `Drawer.VirtualKeyboardProvider`；CSP 严格时需 `CSPProvider` 或禁用内联 `<style>`；Shadow DOM/portal 场景有专门的 outside-press 修复。这些细节正是“自己实现行为层”最容易漏的部分。
- **稳定度**：1.0 于 2025-12 才稳定，2026 年仍在频繁发 minor；Drawer 1.3 才稳定、OTP 1.6 才稳定，Listbox/Password Field 在 1.10 仍是 preview。组件 API 比 Material UI 年轻，升级需读 release notes。
- **零依赖原生可借鉴的成本**：状态属性、CSS transition 生命周期、焦点陷阱/回收、Escape 顶层关闭、手势豁免区都可以用纯原生 JS + CSS 实现；难点是 typeahead、嵌套弹层、滚动锁定、虚拟键盘 inset、跨浏览器焦点边界。顺码只需要 Dialog/Sheet、Menu/Listbox、Tabs、Field、Toast 几个行为，不需要复刻 39 个组件。
- **原生实现建议**：用 `transitionend` + 计算样式时长做关闭卸载兜底；用 `inert` 处理模态背景；用 `role="dialog" aria-modal="true"`；把 `reason` 加入自定义事件 `detail`；在 `pointerdown` 记录，`pointermove` 只写 CSS 变量，不在移动中读布局。

→ **顺码裁决**：不引入 Base UI 运行时；把它的 1.0→1.10 发布记录当作“行为层坑位清单”，用原生实现覆盖顺码实际用到的 5–6 个组件即可。

## 10. 审美取向与辨识度

- **没有自有审美**：Base UI 不输出任何像素。官网演示采用黑白单色、1px 实线、零圆角、4px 硬偏移阴影、32px 控件、2px 焦点环的“线框/新粗野主义”风格；这只是文档视觉，不是 Base UI 的默认皮肤。
- **辨识度来自行为**：正确到近乎无感的焦点回收、键盘列表、弹层打断过渡、手势冲突仲裁、`data-*` 状态命名。用户通常说不出“这是 Base UI”，但能感到“这个弹层很跟手、关闭后焦点没丢”。
- **下游审美由使用方决定**：shadcn/ui 等有样式方案以 Base UI 作为无样式基础；同一行为层可以长出完全不同的视觉系统。这证明 Base UI 的“零识别度”是产品策略，不是缺陷。
- **对顺码的启示**：把 Base UI 当作“交互质量基准”而非“UI 套件”；顺码的辨识度应建立在扫描节奏、强光可读、防错反馈和等宽数据上，同时用 Base UI 式的行为严谨度托底。

## 11. 对顺码的可借鉴清单 Top 8

| # | 机制 / 取值 | 顺码用法设想 | 风险 |
|---|---|---|---|
| 1 | **data-* 状态语法**：`data-open/closed`、`starting/ending-style`、`checked/unchecked`、`pressed`、`highlighted`、`invalid/dirty/touched/filled`、`side/align` 等 | 所有原生组件以 `data-state` 族驱动样式，禁止业务 JS 切类名；状态属性成为测试与读屏之外的第三套可观测接口 | 属性过多会膨胀 DOM 与选择器；命名冲突、旧状态未清除会导致样式残留 |
| 2 | **可中断过渡**：`data-starting-style`/`data-ending-style` + CSS transition 150ms；关闭时保留 closing phase，结束再卸载并触发 `onOpenChangeComplete(false)` | Sheet/Dialog/菜单的进入退出统一用 transition；快速连点可反向；数据提交在关闭动画前完成，不把动画当业务完成信号 | 需自实现动画结束检测（transitionend + 时长兜底）；`display:none`/时长 0 时事件不触发 |
| 3 | **焦点合同**：`initialFocus` 默认首个 tabbable，触摸打开落到 Popup；`finalFocus` 默认回 trigger，函数可区分 mouse/touch/pen/keyboard；Escape 只关最上层；focus guards | 扫码页弹出 Sheet 时不自动聚焦输入框；键盘用户由列被恢复焦点；提交中按 reason 拦截关闭 | 触摸设备上若强制聚焦输入会顶起软键盘；触发元素卸载时需要显式 fallback |
| 4 | **`eventDetails` 原因与取消**：`reason`、`event`、`cancel()`、`allowPropagation()`、`preventBaseUIHandler()`；受控被取消请求保持 pending 直到 `open` 变化 | 扫码提交中拒绝 `escape-key`/`outside-press` 关闭；埋点记录关闭原因；父子弹层用 `allowPropagation` 控制 Escape 只关一层 | 自定义事件系统复杂；调用时机错误会让弹层无法关闭；`preventBaseUIHandler` 对原生事件不保证生效 |
| 5 | **滑动冲突仲裁**：`data-base-ui-swipe-ignore`（全轴/`x`/`y`）；`--drawer-swipe-progress` 0–1、`--drawer-swipe-movement-x/y`；无 snap 时阈值 `max(50% 尺寸,10px)` 或速度 0.5px/ms | 扫码列表的横向滑动区标 `data-swipe-ignore="x"`，避免触发页面级手势；底部 Sheet 只暴露进度变量给样式层；顺码仍用 25% 位移阈值，不采用速度关闭 | 手势与点击/纵向滚动竞争；速度判定与顺码“无惯性/无速度”规范冲突；误豁免会破坏页面滑动 |
| 6 | **运行时几何 CSS 变量**：`--available-height`、`--anchor-width`、`--transform-origin`、`--drawer-swipe-progress`、`--toast-index`、`--drawer-keyboard-inset` | 弹层可用高度、锚点尺寸、Sheet 进度、窗口软键盘 inset 全部写 CSS 变量；移动阶段零布局读取 | 变量未定义时需 `var(--x, 0px)` 兜底；嵌套/变换容器会影响坐标；调试需看 computed style |
| 7 | **Field 表单语义**：`validationMode` 默认 `onSubmit`，可选 `onBlur/onChange`；`validationDebounceTime`（示例 300ms）；原生约束走隐藏 input；服务端 `errors` 按字段名合并；`dirty/touched/invalid/valid/filled` | 扫码配码表单按“提交校验为主、失焦校验为辅”配置；异步校验防抖 300ms；错误摘要与行内错误共用同一状态；`aria-describedby` 自动关联 | 异步校验延迟会造成瞬时错误/闪烁；隐藏 input 的 label 与焦点顺序要实测；校验模式过多会增加测试矩阵 |
| 8 | **弹层默认值与 Toast**：Dialog `modal=true`、Popover `false`、Menu/Select `true`；`modal='trap-focus'` 只陷阱焦点；Toast `limit=3`、`timeout=5000ms`、低优先级礼貌播报 | 顺码默认：底部确认 Sheet 模态、筛选 Popover 非模态、菜单模态；Toast 最多 3 条、5s 自动消失、扫码成功用短暂状态而非长时间 toast；关闭按钮必须可见或 `sr-only` | 模态过多会打断连续扫码；`trap-focus` 不锁滚动仍可能误触背景；Toast 过长会遮住主操作 |

## 2030–2040 演进预判

1. **无样式行为层会成为前端“标准库”，设计系统收缩为令牌 + 组合层**。依据：Base UI 1.0（2025-12）到 1.10（2026-12）一年内从 35 到 39 个组件族，补齐 Drawer、OTP、Listbox 等；MUI 把 Base UI 定为长期基础层并让 Material UI 组件构建其上；shadcn/ui 也提供以 Base UI 为无样式基础的路径。未来团队不会再从零实现焦点与键盘，而是组合行为原语 + 自有令牌。
2. **手势与软键盘细节被行为库吸收，Web 弹层向原生平台体验靠齐**。依据：Drawer 从 v1.2 preview 到 v1.3 stable，随后加入 `SwipeArea`、嵌套抽屉、snap points、`VirtualKeyboardProvider`、`data-base-ui-swipe-ignore` 的 `x/y` 细分；文档专门处理 iOS 26 视口与 Android 软键盘。到 2030 年代，底部面板的手势/键盘/安全区行为会成为基础原语的标准能力，而不是各业务自行拼装。
3. **动效契约继续向 CSS 状态属性收敛，JS 只负责生命周期**。依据：Base UI 当前以 `data-starting-style`/`data-ending-style` 驱动 CSS transition，靠 `onOpenChangeComplete` 管理卸载；官方明确推荐可中断的 transition 而非 keyframes。随着浏览器原生 `@starting-style`、`interpolate-size` 等能力成熟，部分“起始态属性”可能被原生 CSS 吸收，但“关闭等待/取消/完成”的生命周期仍需 JS 协调。
4. **无障碍从“行为正确”扩展到“视觉与动效默认正确”**。依据：Base UI 已把 ARIA、键盘、焦点做到库内，但当前仍把焦点可见、对比度、reduced-motion、forced-colors 全部留给开发者；其文档明确说视觉焦点由开发者负责。法规与采购要求会迫使无样式库提供可选的 a11y baseline 或机器可验的检查钩子，而不是只提供无障碍的“骨架”。
5. **设计系统会同时面向人类与 AI 代理，状态与几何契约机器可读**。依据：Base UI 导出 `*DataAttributes`、`*CssVariables` 类型，并提供 `llms.txt` 与每页 Markdown 版本；这类接口让代理无需读截图即可知道“哪些状态存在、哪些 CSS 变量可用”。到 2030 年代，状态图、属性表、焦点规则将与视觉令牌一样成为设计系统的一等交付物。

## Sources

- Base UI About（哲学、团队、Baseline 30 个月、React 17+）：https://base-ui.com/react/overview/about.md
- Base UI Quick start（包名、组件表、`isolation: isolate`、shadcn/ui、iOS 26 说明）：https://base-ui.com/react/overview/quick-start
- Base UI Accessibility（WAI-ARIA APG、键盘、焦点责任、对比度）：https://base-ui.com/react/overview/accessibility.md
- Base UI Releases（1.0 2025-12-11；1.10.0 2026-12-18；版本时间线）：https://base-ui.com/react/overview/releases
- Base UI v1.10.0 release notes：https://base-ui.com/react/overview/releases/v1-10-0.md
- Base UI v1.0.0 release notes（包重命名、稳定版）：https://base-ui.com/react/overview/releases/v1-0-0.md
- Base UI v1.3.0 / v1.6.0 release notes（Drawer、OTPField 稳定）：https://base-ui.com/react/overview/releases/v1-3-0.md ；https://base-ui.com/react/overview/releases/v1-6-0.md
- Styling handbook（className/style 回调、data 属性、CSS 变量、Tailwind/CSS Modules/CSS-in-JS）：https://base-ui.com/react/handbook/styling.md
- Animation handbook（starting/ending style、transition vs keyframes、onOpenChangeComplete、preventUnmountOnClose）：https://base-ui.com/react/handbook/animation.md
- Composition handbook（render、useRender、props/ref 合并、preventBaseUIHandler）：https://base-ui.com/react/handbook/composition.md
- Customization handbook（受控/非受控、eventDetails、cancel、allowPropagation）：https://base-ui.com/react/handbook/customization.md
- Forms handbook（Field/Form/Fieldset、validationMode、debounce、server errors）：https://base-ui.com/react/handbook/forms.md
- TypeScript handbook（命名空间类型、DataAttributes/CssVariables 导出）：https://base-ui.com/react/handbook/typescript.md
- Drawer 文档（parts、swipe、snapPoints、CSS 变量、data-base-ui-swipe-ignore、virtual keyboard）：https://base-ui.com/react/components/drawer.md
- Dialog 文档（modal、initialFocus/finalFocus、focus trap、pointer-events、嵌套）：https://base-ui.com/react/components/dialog.md
- Popover 文档（定位变量、modal 默认 false、trap-focus、sideOffset=8 示例）：https://base-ui.com/react/components/popover.md
- Slider 文档（thumb 16px、padding 12px、step/largeStep、data 属性）：https://base-ui.com/react/components/slider.md
- Toast 文档（limit=3、timeout=5000、data-limited、aria-live）：https://base-ui.com/react/components/toast.md
- Drawer 滑动阈值源码（v1.10.0：50%/10px、速度 0.5px/ms、snap 常量）：https://github.com/mui/base-ui/blob/v1.10.0/packages/react/src/drawer/viewport/DrawerViewport.tsx
- useSwipeDismiss 源码（40px 阈值、10px 反向取消、采样窗口）：https://github.com/mui/base-ui/blob/v1.10.0/packages/react/src/utils/useSwipeDismiss.ts
- DrawerRoot / DialogPopup 源码（modal 默认、role、aria 关联）：https://github.com/mui/base-ui/blob/v1.10.0/packages/react/src/drawer/root/DrawerRoot.tsx ；https://github.com/mui/base-ui/blob/v1.10.0/packages/react/src/dialog/popup/DialogPopup.tsx
- Base UI llms-full 文档（data 属性与 CSS 变量全集、Toast 默认值、CSPProvider）：https://base-ui.com/llms-full.txt
- MUI 2026 路线（Base UI 长期方向、Material UI 基于 Base UI 的 NumberField）：https://mui.com/blog/2026-and-beyond/
- npm 包元数据（依赖数、解包体积、文件数、sideEffects）：https://registry.npmjs.org/@base-ui/react/1.10.0
- MUI X Data Grid 作为对照（Base UI 无数据网格）：https://mui.com/x/react-data-grid/
