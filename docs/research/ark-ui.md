# Ark UI 调研档案

> 调研日期：2026-12-29 ｜ 版本基线：`@ark-ui/react@5.40.3`（2026-12-10），依赖 `@zag-js/*@1.49.2`；v5.0.0 发布于 2025-03-06；npm `next` 已有 `6.0.0-next.1`（2026-12-27，依赖 Zag 2.0.0-next.9）
> 口径：README、官方文档、npm 产物与 `@zag-js/*` 状态机源码交叉核对；标明“顺码判断”的内容为推论。

## 1. 设计哲学与定位

**一句话**：Chakra 团队出品的无样式组件库，把组件行为拆成 Zag.js 有限状态机，再用 `data-scope`/`data-part` 骨架与 CSS 变量把状态暴露给任意样式方案，实现 React/Solid/Vue/Svelte 四框架同构。

**三条原则**

1. **Unstyled, not opinionated**：零样式、零主题、零间距/字阶/圆角令牌；只提供语义 DOM、ARIA、键盘与状态属性。
2. **状态机驱动**：每个组件是一个显式状态机（props/context/refs/computed/guards/effects/actions），行为可预测、可测试、可跨框架复用。
3. **组合式原始件**：组件以 Root/Trigger/Positioner/Content/Item 等部件暴露，使用方决定结构与样式；不提供“一体化成品组件”。

**边界**：Ark UI 不是设计系统，不回答“按钮多高、圆角多大、焦点环几像素”。它也不提供通用 Data Table / 拖放排序；其强项在弹层、列表、表单、日期、颜色与导航等交互原语。

## 2. 度量体系

Ark 没有视觉度量；以下是**结构与行为**的可量化事实。

| 类别 | 取值或机制 |
| --- | --- |
| 组件规模 | 官方 README 口径 45+；`@ark-ui/react@5.40.3` 实际导出约 62 个组件目录（Accordion 到 Tree View） |
| 框架 | React、Solid、Vue、Svelte 四个适配包，API 同构 |
| 上游 | `@ark-ui/react@5.40.3` 锁定 `@zag-js/*@1.49.2`；v6 预发布切至 Zag 2.0.0-next |
| 集合 typeahead | `list-collection` 默认超时 350ms |
| 数字输入 | 默认 `step=1`；`formatOptions.style="percent"` 且未指定 step 时为 0.01；`largeStep=10×step`，`smallStep=step/10` |
| 层叠 | `--layer-index` 从 0 开始；`--nested-layer-count` 记录同类型嵌套层数；`--z-index` 镜像到 backdrop/positioner |
| 定位 | Positioner 写入 `--x`、`--y`、`--reference-width/height`、`--available-width/height`、`--transform-origin`；箭头另有 `--arrow-size(-half)/--arrow-background/--arrow-offset` |
| Presence | 退出时监听 `animationend`；`animation-name: none`、`animation-duration: 0s` 或 `display:none` 立即卸载 |
| 焦点 | 焦点陷阱栈支持 pause/unpause；`initialFocusEl`、`finalFocusEl`、`restoreFocus`、`preventScroll` |
| 读屏 | Combobox 同时创建 assertive 与 polite 两个 live region；结果计数播报延迟 1000ms |

**结论**：Ark 的数值集中在交互时序与几何变量，视觉尺寸（44/48px、字阶、行高、圆角）完全空白；顺码若借它，必须自带完整令牌层与触控底线。

## 3. 令牌架构

**没有设计令牌，只有“DOM 协议 + 几何变量”**。

### 3.1 Anatomy 协议

- `createAnatomy("dialog").parts("trigger","backdrop","positioner","content","title","description","closeTrigger")` 为每个部件生成 `data-scope="dialog"` 与 `data-part="content"`。
- 选择器形如 `[data-scope="dialog"][data-part="content"]`；anatomy 同时给出“自身 + 后代”两种选择器，方便在任意嵌套层级命中。
- 部件清单是组件的公开 API：Dialog 7 个部件、Popover 10 个（arrow/arrowTip/anchor/trigger/indicator/positioner/content/title/description/closeTrigger）、Select 15 个、Menu 14 个。
- 组件状态也进入属性：`data-state="open|closed"`（Dialog/Popover/Select/Combobox 等）、`data-state="checked|unchecked"`（Select 选项）；存在型属性如 `data-selected`、`data-highlighted`、`data-disabled`、`data-focus`、`data-invalid`、`data-orientation`、`data-placement`、`data-side`、`data-valuetext`。

### 3.2 几何与层叠变量

| 变量 | 写入方 | 用途 |
| --- | --- | --- |
| `--x` / `--y` | Popper 定位 | `translate3d(var(--x,0), var(--y,-100vh),0)` |
| `--reference-width/height` | Popper 定位 | 同宽下拉用 `width: var(--reference-width)` |
| `--available-width/height` | Popper 定位 | `max-width` / `max-height` 适配视口 |
| `--transform-origin` | 定位中间件 | 以箭头中心/锚点计算，动画从触发点展开 |
| `--z-index` | 组件内容计算值镜像 | 让 positioner/backdrop 与内容共享层级 |
| `--layer-index` | `layer-stack` | 当前可关闭层在栈中的零基索引 |
| `--nested-layer-count` | `layer-stack` | 同类型嵌套层数量，配合 `data-nested`/`data-has-nested` |

### 3.3 适用判断

- 这套架构适合“协议层”，不适合当“令牌层”。颜色、字体、间距、圆角、阴影、动效曲线必须来自顺码 `tokens/spec.json` 与 `tokens.css`。
- 可将顺码的组件根写成 `data-scope="pf-scan"`、`data-part="row"`，把状态属性与 CSS 变量连起来，但不要复制 Ark 的 15 部件粒度到简单组件。

## 4. 组件语法

### 4.1 状态模型

- 每个组件由 `createMachine` 定义：`props`（默认值）、`context`（可绑定状态）、`refs`（DOM/服务）、`computed`、`guards`、`effects`（trackDismissableElement、trapFocus、preventScroll、trackLiveRegion 等）、`actions`、`states`。
- DOM 侧由 `connect(service, normalize)` 返回各部件属性包；React/Vue/Solid/Svelte 仅做薄适配，核心逻辑不依赖框架。
- 受控/非受控并存（`open`/`defaultOpen`/`onOpenChange`、`value`/`defaultValue`）；`open` 一旦传入即走受控分支。

### 4.2 组合方式

- 命名空间复合：`Dialog.Root > Dialog.Trigger + Dialog.Backdrop + Dialog.Positioner > Dialog.Content > Dialog.Title/Description/CloseTrigger`；Popover 同理并多 `Anchor`、`Arrow`、`ArrowTip`、`Indicator`。
- 触发器默认渲染 `ark.button`（原生 button），减少键盘与点击语义缺口；图标按钮仍需 `aria-label`。
- `Portal`、`Presence`、`EnvironmentProvider`、`LocaleProvider` 为可插拔外围件；`Presence` 独立成 `data-scope="presence" data-part="root"`。

### 4.3 表单规则

- `Field` 由 Root/Label/Input/Textarea/Select/Item/HelperText/ErrorText/RequiredIndicator 组成；Root 输出 `data-invalid`、`data-required`、`data-disabled`、`data-readonly`。
- Input 自动接 `aria-invalid`、`aria-describedby`、`data-invalid`；ErrorText 以 `aria-live="polite"` 播报，并可从 `aria-describedby` 关联。
- `Select` 在 DOM 内渲染视觉隐藏的原生 `<select>`：`aria-hidden=true`、`tabIndex=-1`、`style=visuallyHiddenStyle`，携带 `name`、`form`、`required`、`disabled`、`multiple`、`defaultValue` 并同步 `onChange/onInput`，保证原生表单提交与重置。
- `NumberInput` 输入聚焦时：ArrowUp/Down 加减 step，Home/End 到边界（带修饰键时忽略 Home/End），Enter 处理选区；`largeStep`/`smallStep` 可配置。

### 4.4 列表与弹层规则

- `Select` 触发器 `role="combobox"`、`aria-haspopup="listbox"`、`aria-controls`、`aria-expanded`；Content 在 composite 模式 `role="listbox"` 并用 `aria-activedescendant`，非 composite 模式改为 `role="dialog"` 并让选项可聚焦；选项 `role="option"`、`aria-selected`。
- `Combobox` 默认 `loopFocus=true`、`openOnClick=false`、`openOnKeyPress=true`、`openOnChange=true`、`composite=true`；单选 `closeOnSelect=true`，多选为 false；`selectionBehavior` 单选 replace、多选 clear。
- 弹层结构固定为 Backdrop + Positioner + Content；Positioner 由 Floating UI 风格中间件完成 flip/shift/size/arrow/transform-origin；可用 `positioning` 传 placement/offset 等。
- 层叠由全局 `layerStack` 管理：同类型嵌套写 `data-nested="dialog"`，有子层写 `data-has-nested="dialog"`；只有栈顶元素响应 Escape；`pointerBlocking` 层阻止下方指针事件。
- 关闭逻辑：外部指针/焦点、Escape、`closeOnInteractOutside`/`closeOnEscape` 可禁；`exclude` 中的触发器被视为层内；`persistentElements` 可豁免。

### 4.5 导航规则

- Tabs 默认 `activationMode="automatic"`、`loopFocus=true`；方向键按 orientation 切换，Home/End 跳首尾，自动模式下聚焦即选中。
- Menu 支持 typeahead、方向键、左/右进入子菜单、Escape 关闭；菜单项高亮用 `data-highlighted`，而不是 `data-state`。
- Tree View、Accordion、Pagination、Navigation Menu、TOC 等同样以“机器 + anatomy”提供；所有部件透传 `dir` 属性，样式需用逻辑属性或 `[dir=rtl]` 选择器。

## 5. 动效规律

- **不规定时长与曲线**：Ark 不发布动效令牌；由消费方 CSS 决定。官方动画指南的模式是：用 `data-state="open|closed"` 写 keyframes/transitions，再用 `Presence` 延迟卸载。
- **Presence 的退出判定**：进入 `unmountSuspended` 后读取 `animationName` 并监听 `animationstart`/`animationcancel`/`animationend`；只有同名退出动画结束才卸载；同时设置 `animation-fill-mode: forwards`。若 `animation-name: none`、`animation-duration: 0s`、`display:none` 或没有运行中的动画，则立即卸载。
- **可中断性**：Presence 显式处理 `animationcancel`；退出途中若 `present` 变回 true，状态从 `unmountSuspended` 回到 `mounted`，保留节点。它是“取消退出”，不是所有属性都可中断的过渡系统。
- **reduced-motion**：无内置媒体查询；但因为 Presence 对 0s 动画立即卸载，消费方在 `@media (prefers-reduced-motion: reduce)` 中把动画设为 `none` 即可同时完成“视觉归零 + 逻辑立即收尾”。这是顺码可借的确定性行为。
- **v5/v6 信号**：v5.40 仍用 Zag 1.49.2；v6 预发布切到 Zag 2.0.0-next（2026-12），说明状态机核心仍在演进，动效/存在性逻辑可能重构，不宜按内部 API 深度定制。

## 6. 信息密度与排版策略

- **零排版主张**：无字体、字号、行高、字距、数字格式令牌；所有文本样式由使用方决定。
- **结构支持密集列表**：Listbox、Tree View、Combobox、Menu 只负责 roving focus / 高亮 / 选择；行高与间距由 CSS 控制。没有 Data Table/Grid 组件，复杂表格（料号库、扫描清单）需自建或借 React Aria 的 Table 语义。
- **数字与格式化**：`Format` 组件封装 Intl 数字/日期等格式化；`NumberInput` 不带任何等宽数字样式，需样式层显式写 `font-variant-numeric: tabular-nums`。Ark 不提供“等宽数字列”规则。
- **顺码判断**：这正好把密度控制权交还给顺码的 `data-density` 与 48px 行高；代价是表格、表头、虚拟滚动、列对齐全部要自建，Ark 只能借状态语法。

## 7. 可访问性（重点）

### 7.1 APG 与实测声明

- README 声明“WCAG compliant components tested with real assistive technologies”，内建：正确 ARIA 角色与属性、键盘导航、焦点管理、读屏播报、RTL。
- 以 WAI-ARIA Authoring Practices 为模式来源：Dialog 用 dialog/alertdialog，Select 用 combobox/listbox，Menu 用 menu/menuitem，Tabs 用 tablist/tab/tabpanel。
- 官方未发布 React Aria 式的“读屏 × 浏览器”矩阵，也未给出自动化测试数量；证据强度弱于 React Aria 的公开矩阵。

### 7.2 键盘表（关键组件）

| 组件 | 按键 | 行为 |
| --- | --- | --- |
| Dialog / Popover / Menu | Escape | 栈顶关闭；`closeOnEscape=false` 可禁 |
| Dialog | Tab / Shift+Tab | 焦点陷阱内循环；`trapFocus=false` 可关 |
| Tabs | ← → ↑ ↓ | 按 orientation 切换；automatic 模式聚焦即激活，manual 需 Enter/Space |
| Tabs | Home / End | 首/尾标签；`loopFocus=true` 环绕 |
| Select / Combobox | ↑ ↓ | 移动高亮项；composite 模式用 `aria-activedescendant`，焦点留在触发器/输入框 |
| Select / Combobox / Menu | 可打印字符 | typeahead，350ms 缓冲 |
| Menu | → / ← | 进入/退出子菜单；Escape 逐层关闭 |
| Popover | Enter / Space | 触发器激活（原生 button 语义） |
| NumberInput | ↑ ↓、Home、End | 加减 step；到 min/max；`largeStep`/`smallStep` 可配 |
| Field 错误 | 聚焦/输入 | ErrorText 通过 `aria-live="polite"` 播报 |

### 7.3 焦点管理

- Dialog 用 `trapFocus`：保存返回焦点，优先 `initialFocusEl`，否则自动找首个可聚焦元素；关闭时按 `finalFocusEl` 或触发器恢复；`preventScroll=true` 避免聚焦引起跳动。
- 焦点陷阱是栈式的：新陷阱激活时暂停旧陷阱，关闭后 `unpause`；并按 `aria-controls`/`aria-expanded` 追踪被控 portal 容器（`followControlledElements`），解决“弹层挂在 body 下但逻辑上属于触发器”的问题。
- 模态 Dialog 同时设置 `aria-modal` 与 `aria-hidden` 外部内容（`hideContentBelow` 仅在 `modal=true` 时启用）；非模态 Dialog 只让内容 `pointer-events:auto`，不加外部隐藏。
- `data-nested`/`data-has-nested`/`--nested-layer-count` 可在样式与测试中识别嵌套层；Escape 只由栈顶消费，避免一次关多层。
- **缺口**：`data-focus` 只表示“拥有焦点”，不是键盘可见焦点；库不自动写 `data-focus-visible`。使用方需用 `:focus-visible` 或 `useFocusVisible()`，否则鼠标/触摸也会出现焦点环。

### 7.4 读屏与强制颜色

- Combobox 创建两个 live region：`assertive` 用于高亮项播报（当前实现仅在 Apple 平台触发），`polite` 用于结果计数；结果不变 1000ms 后才播报，减少输入过程中的噪声。
- Select 的隐藏原生 `<select>` 对读屏 `aria-hidden`，但保留 `name` 与表单语义；读屏用户通过 combobox/listbox 交互，表单提交仍走原生控件。
- ErrorText 用 `aria-live="polite"`，Input 用 `aria-describedby` 关联；错误文案变化会被播报，但需避免重复 id。
- **缺口 1**：无 `forced-colors` 规则，无默认可见边框/焦点环；Windows 高对比模式需自备系统颜色与边框。
- **缺口 2**：无触控目标尺寸规定；默认 `ark.button` 没有最小高度，48px 必须由顺码 CSS 强制。
- **缺口 3**：无内置 reduced-motion 规则；只有 Presence 的 0s 立即卸载特性可借。
- **缺口 4**：没有独立 `usePress` 原语；指针/触摸/键盘归一化程度取决于组件机器，不能假设所有部件都像 React Aria 一样处理滚动取消、触摸移出与虚拟点击。

### 7.5 拖动与取消

- Ark 没有通用 Drag and Drop 组件；拖动类交互分布在 Slider、Splitter、ColorArea、ImageCropper、FloatingPanel、Carousel 等机器中，以指针捕获 + 键盘方向键为主。
- 未检索到“拖动中按 Escape 取消并回滚”的统一机制；`Escape` 关闭主要存在于可关闭层（FloatingPanel 有 `closeOnEscape`，ColorPicker 有 Escape 处理）。
- **顺码判断**：若需要列表拖拽排序，Ark 不是可借样本；React Aria 的 Enter/Tab/Enter/Escape 键盘拖拽方案更完整。Ark 只适合借“层栈 + 焦点陷阱”处理弹层取消。

## 8. 反模式

- **把 `--layer-index` 直接当 z-index**：它是 0、1、2… 的偏移量；必须 `z-index: calc(1000 + var(--layer-index))`，否则浮层落到顶栏/底栏下面。
- **只给 content 设 z-index，忘了 backdrop/positioner**：Zag 会把内容的 computed z-index 镜像成 `--z-index`；若内容没有 stacking level，镜像为空，positioner/backdrop 层级会错。
- **用 `[data-part="content"]` 全局限定样式**：不同组件的 part 同名（content/trigger/item），必须带 `[data-scope="..."]`。
- **假设所有状态都是 `data-state`**：Select 选项用 `data-state="checked|unchecked"`，很多部件只给 `data-selected`、`data-highlighted`、`data-disabled` 等存在型属性；按组件查 anatomy/connect 输出。
- **用 `data-focus` 做键盘焦点环**：鼠标点击也会命中；应用 `:focus-visible` 或 `useFocusVisible`。
- **自己写 ARIA 覆盖 connect 输出**：容易破坏 `aria-controls`、`aria-activedescendant`、`aria-labelledby` 的 id 关联；需要改语义时用组件 props（`aria-label`、`ids`）。
- **嵌套弹层不接入 layer stack**：多个层同时响应 Escape、外部点击误关；必须走机器提供的 dismissable 逻辑。
- **指望无样式库自带无障碍兜底**：Ark 只保证语义与行为骨架；对比度、焦点可见、forced-colors、reduced-motion、44px 目标全在应用层。
- **把 350ms typeahead 当搜索**：只适合首字符快速跳转；中文料号、数字编号、前导零应使用显式搜索输入与虚拟列表。

## 9. 工程代价（无框架原生 JS 可借鉴的状态机与属性语法）

- **直接复用成本**：`@ark-ui/react@5.40.3` 依赖数十个 `@zag-js/*` 包，且状态机与框架适配器耦合；原生 WebView 无法直接 import。v6 预发布（Zag 2）会带来内部 API 变动，进一步说明只能借模式。
- **可借 1：显式状态机**：用 `{initial, states: {idle: {on: {OPEN: 'open'}}}, guards, effects, actions}` 描述弹层/列表；DOM 连接器是纯函数，输入 state，输出 `{role, aria-*, data-*, tabIndex, on*}`。原生 JS 的核心弹层状态机约 300–500 行，比散落的布尔量与事件监听更可测。
- **可借 2：anatomy 表**：先定义 `PARTS = {root, trigger, positioner, content, title, close}`，渲染函数统一加 `data-scope`/`data-part`；CSS 只认协议，不认具体类名。
- **可借 3：layer stack**：全局数组记录 `{node, dismiss, type, pointerBlocking, styleTargets}`；入栈时写 `--layer-index`、`data-nested`、`data-has-nested`，出栈时清理；Escape 监听只判断 `isTopMost(node)`。这是原生 JS 最值得抄的 150 行。
- **可借 4：focus trap 栈**：用数组保存 trap，新 trap `pause` 旧 trap；追踪 `aria-controls` 指向的 portal；关闭时按 `finalFocusEl`/触发器恢复。比每个弹层各自监听 `focusin` 更可靠。
- **可借 5：Presence**：监听 `animationend`/`animationcancel`，读取 `animationName` 与 `animationDuration`；为 0 时立即卸载；退出途中 `present=true` 可恢复。原生 JS 约 120–180 行可替代“setTimeout 猜动画时长”。
- **可借 6：定位器拆分**：`positioner` 只做 `translate3d(var(--x),var(--y),0)` 与尺寸变量，`content` 负责视觉；避免“定位与外观耦合”。原生实现需自己处理 `visualViewport` 与软键盘高度。
- **成本提醒**：Ark 把样式成本完全转嫁给使用方。顺码若采用其协议，必须同时补：48px 触控、3px 焦点环、forced-colors、reduced-motion、RTL、对比度审计；否则只是“语义正确、视觉不可用”。

## 10. 审美取向与辨识度

- **没有审美，只有骨架**：无颜色、无阴影、无圆角；Demo 是裸 HTML 风格。它的“辨识度”是 DOM 可读性：打开 DevTools 能看到 `data-scope="dialog"`、`data-part="positioner"`、`--layer-index="2"`，像一本可执行的交互说明书。
- **生态审美来自上层**：Park UI（Ark + Panda CSS）、Chakra UI v3、Tark UI 各自给视觉；Ark 本身不形成视觉品牌。
- **与顺码的关系**：Ark 的“可检查性”很适合工业软件的调试与自动化测试；但视觉必须完全由顺码“准线”接管，不能把 Park/Chakra 的柔和观感带进来。

## 11. 对顺码的可借鉴清单 Top 8

| # | 机制与取值 | 顺码用法设想 | 风险 |
| --- | --- | --- | --- |
| 1 | `data-scope`/`data-part` anatomy + 纯函数 connector | 扫码页、底部面板、下拉、跳转网格各自定义 scope 与 part；CSS 与测试都按协议查询 | 属性噪声增加 DOM 体积；简单按钮不需要 anatomy，避免过度抽象 |
| 2 | layer stack：`--layer-index` 零基、`--nested-layer-count`、`data-nested/has-nested`、仅栈顶响应 Escape | 底部面板、确认框、下拉、Toast 共用层栈；`z-index: calc(var(--z-dialog) + var(--layer-index))` | 必须统一 z-index 基数；与原生 `<dialog>` 顶层层（top layer）混用时索引与视觉顺序可能不一致 |
| 3 | Positioner/Content 拆分 + `--x/--y/--available-height/--reference-width/--transform-origin` | 扫码输入联想下拉与“从行下方弹出”的菜单：同宽、视口内翻转、限高滚动 | 滚动/resize 时重算会抖动；Android WebView 软键盘改变 visualViewport，需专门适配 |
| 4 | 焦点陷阱栈：pause/unpause、追踪被控 portal、initialFocusEl/finalFocusEl/preventScroll | 多层弹层（如料号详情上再开确认框）时只让最上层可聚焦；关闭回到触发按钮 | 目标被异步删除时恢复失败；需测试 TalkBack 与物理键盘 |
| 5 | Presence：animationend/cancel + 0s 立即卸载 | 面板退出动画与 reduced-motion 用同一机制；动画关闭时立即收尾，不靠定时器 | CSS 动画被浏览器取消或 WebKit 填充模式差异；需要 `animationcancel` 兜底与最短可见时间 |
| 6 | Field：`aria-invalid` + `aria-describedby` + `aria-live="polite"` 错误文本 | 清单校验、批量补码表单统一错误关联；读屏能听到具体字段错误 | 多个错误同时出现会连续播报；需要摘要 + 单字段播报的节奏控制 |
| 7 | NumberInput：step 默认 1、percent 0.01、largeStep 10×、smallStep 0.1×、Home/End | 数量输入支持大步/小步与边界；料号仍用文本输入保留前导零 | 数量与编号混淆会破坏编号；只能用于真实数值字段 |
| 8 | Combobox 双 live region：assertive 高亮、polite 结果计数、1000ms 去抖；`aria-activedescendant` | 料号搜索联想时焦点留在输入框，结果数量延迟播报，避免每键打断 | 1000ms 对扫码节奏偏慢；中文 IME 组合输入会触发多次查询，应监听 compositionend |

## 2030–2040 演进预判

1. **行为层成为可移植“逻辑包”**：Ark 5.40.3 用 Zag 1.49.2 同构驱动 4 个框架，v6 预发布切到 Zag 2.0.0-next；到 2030 年代，交互状态机会从 UI 库中剥离，编译到 Web、原生、嵌入式 HMI 甚至代理工具调用，实现“一次定义、多端执行”。依据：README 的四框架同构与 npm 版本依赖。
2. **DOM 契约成为设计系统的公开 API**：anatomy + data 属性 + CSS 变量 + MCP Server 已让机器可读组件结构成为可能；未来设计系统会发布 anatomy 清单与状态迁移表，供 AI 生成、样式系统与自动化测试共同消费。依据：README 的 MCP Server 与 `createAnatomy` 设计。
3. **浏览器吸收定位与层叠原语**：Popover API、inert、锚点定位、滚动驱动动画成熟后，Positioner/焦点陷阱中的大量代码会下沉平台；Ark 类库收敛为“状态机 + 跨浏览器补丁 + 无障碍策略”，层叠索引可能改为原生 top layer 的补充。依据：当前 Positioning 仍依赖 Popper 中间件、层叠仍靠 JS layer stack。
4. **无障碍合规从“组件属性”升级为“层级仲裁服务”**：嵌套弹层的 Escape 顺序、焦点陷阱暂停、外部 `aria-hidden`、指针阻断会由统一的 layer/focus 服务保证；法规与工业审计会要求可证明的“只关最上层、关闭后必回焦点”。依据：`layerStack` 与 `focus-trap` 已呈现服务化雏形。
5. **Headless 与“合规皮肤”分层**：无样式核负责语义与状态，之上会出现面向 forced-colors、reduced-motion、44px+、CJK 排版的“高保障皮肤/Skin”；纯 unstyled 交付难以独自满足 2030 年代的无障碍与行业合规。依据：Ark 当前将焦点可见、对比度、触控尺寸、强制颜色全部留给消费方。

## Sources

- Ark UI 官网与文档入口：https://ark-ui.com/
- Ark UI Getting Started：https://ark-ui.com/docs/overview/getting-started
- Ark UI About / 组件清单：https://ark-ui.com/docs/overview/about
- Component State 指南（anatomy、data 属性、CSS 变量）：https://ark-ui.com/docs/guides/component-state
- Animation 指南（data-state、Presence）：https://ark-ui.com/docs/guides/animation
- Changelog（v5 迭代与 z-index 修复）：https://ark-ui.com/docs/overview/changelog
- Dialog 文档：https://ark-ui.com/react/docs/components/dialog
- Popover 文档：https://ark-ui.com/react/docs/components/popover
- Select 文档：https://ark-ui.com/react/docs/components/select
- Combobox 文档：https://ark-ui.com/react/docs/components/combobox
- Ark UI GitHub 与 README（45+ 组件、四框架、MCP）：https://github.com/chakra-ui/ark ；https://github.com/chakra-ui/ark/blob/main/README.md
- npm `@ark-ui/react`（5.40.3；v5/v6 发布时间与依赖）：https://www.npmjs.com/package/@ark-ui/react
- npm `@zag-js/core` / `@zag-js/dismissable` / `@zag-js/popper` / `@zag-js/presence`：https://www.npmjs.com/package/@zag-js/core ；https://www.npmjs.com/package/@zag-js/dismissable ；https://www.npmjs.com/package/@zag-js/popper ；https://www.npmjs.com/package/@zag-js/presence
- Zag.js 官网与仓库：https://zagjs.com/ ；https://github.com/chakra-ui/zag
