# React Aria 调研档案

> 调研日期：2026-12-29 ｜ 版本基线：`react-aria-components@1.23.0`（2026-12-02）、`react-aria@3.54.0`
> 口径：官方文档、Release Notes 与 `adobe/react-spectrum` 仓库源码交叉核对；标注“顺码判断”的内容不是 React Aria 的既有结论。

## 1. 设计哲学与定位

**一句话**：Adobe 出品的无样式无障碍行为层，用 hooks 与组件把 WAI-ARIA APG、跨输入方式和跨浏览器差异封装成可组合的交互契约，样式完全交给使用方。

**三条原则**

1. **可访问性是行为，不是皮肤**：角色、键盘、焦点、读屏播报和输入归一化内建；官方以 WAI-ARIA 1.2 与 APG 为实现基线。
2. **Bring your own styles**：不发布视觉主题、间距刻度或字体系统；只给默认类名、状态属性、render props、slots 与少量尺寸 CSS 变量。
3. **跨模态、跨浏览器、跨语言归一化**：同一组件同时服务鼠标、触摸、键盘、读屏虚拟点击，覆盖 30+ 语言、13 种历法、5 种数字系统与 RTL。

**边界**：它不解决“看起来怎样”，只解决“如何可靠地操作、如何被辅助技术理解”。2025-03 的 `usePress` 重构、2026-10 的 `Sheet` 与 2026-12 的 `Wizard`/`ProgressList` 说明其重点在交互原语与流程组件，不在视觉资产。

## 2. 度量体系

React Aria 没有颜色、字号、圆角、密度令牌；可量化的只有**交互几何、时序与规模**。

| 类别 | 具体取值或机制 |
| --- | --- |
| 规模 | 50+ 组件；30+ 语言；13 种历法；5 种数字系统 |
| 弹层定位 | `offset` 默认 8；`crossOffset` 默认 0；`containerPadding` 默认 12；`shouldFlip` 默认 true；箭头 SVG 12×12，边距 6px |
| 弹层动效 | 示例进入 200ms / 退出 150ms；位移 ±8px；Toast 滑入/滑出各 400ms，宽度示例 230px |
| 集合导航 | 单 Tab 停靠点；方向键逐项；PageUp/PageDown 翻页；Home/End 行首尾，Ctrl/Meta+Home/End 全集合；typeahead 1000ms 窗口 |
| 按压 | 触摸按下后指针移出目标即取消；页面滚动即取消；`touch-action: pan-x pan-y pinch-zoom` |
| 焦点 | `contain`、`autoFocus`、`restoreFocus`；恢复目标可为 ref 或 `{defaultTarget, modality}` 回调 |
| 数字输入 | ArrowUp/Down 与 PageUp/Down 走 `step`；Home/End 到 min/max；默认 `commitBehavior="snap"` |
| Toast | 建议最短 5000ms；悬停或聚焦暂停；关闭后焦点移到下一 Toaster，最后一个关闭恢复先前焦点 |

**度量结论**：没有 44px、48px 之类的触控尺寸强制项；官方只在指南中要求“sufficient hit target sizes”。这类数字必须由顺码自己的令牌层补齐，不能把 React Aria 当作尺寸规范。

## 3. 令牌架构

**没有设计令牌层，只有“状态契约 + 测量 CSS 变量”两层。**

- **状态属性即语义令牌**：`data-hovered`、`data-pressed`、`data-focused`、`data-focus-visible`、`data-selected`、`data-disabled`、`data-invalid`、`data-open`、`data-expanded`、`data-entering`、`data-exiting`、`data-dragging`、`data-drop-target` 等。官方 Tailwind 映射表列出 50 余个，例如 `data-selected` → `selected:`、`data-orientation="vertical"` → `orientation-vertical:`。
- **默认类名是稳定钩子**：`.react-aria-Select`、`.react-aria-ListBoxItem` 等；自定义 `className` 会替换默认类名，可用 `defaultClassName` 保留。
- **尺寸变量由组件写入**：例如 Popover 暴露 `--trigger-width`，可直接 `width: var(--trigger-width)`；这类变量是组件测量结果，不是全局主题变量。
- **render props 与 slots**：`className={({isSelected}) => ...}`；`slot="increment"`/`"decrement"` 区分复合部件；`slot="close"`、`slot="drag"`、`slot="selection"` 是常见插槽。
- **样式分层靠外部**：官方 starter kit 提供 Vanilla CSS、Tailwind CSS、Storybook 三套实现；Tailwind v4 用 `@plugin "tailwindcss-react-aria-components"`，可加 `prefix: rac`，生成 `rac-selected:` 等变体。
- **顺码判断**：这套架构适合“CSS 状态协议”，不适合“令牌源”。顺码仍应以 `tokens/spec.json` 为颜色/间距/字阶唯一源，只把 React Aria 的 data 属性命名与状态组合方式借过来。

## 4. 组件语法

### 4.1 状态模型

组件是受控/非受控双模式；状态来自 `@react-stately` 集合与选择管理器，DOM 侧由 hooks 计算 ARIA 与事件属性。`usePress` 返回 `{isPressed, pressProps}`；`FocusScope` 用 `contain`/`restoreFocus`/`autoFocus`；集合用 `useSelectableCollection` + `useSelectableItem`，焦点键 `focusedKey` 与选择键 `selectedKeys` 分离。

### 4.2 组合方式

- 复合组件为“根 + 具名部件”，如 `DialogTrigger > Button + Modal > Dialog`、`Popover`、`MenuTrigger`、`Table` + `TableHeader`/`Column`/`TableBody`/`Row`/`Cell`、`NumberField` + `Group` + `Button slot="increment"`。
- 提供三层用法：完整组件（RAC）、状态 hooks（react-stately）、ARIA hooks（react-aria）；不强制单一层次。
- `render` 可替换 DOM 根，但必须渲染单一根元素；`className`/`style`/`children` 可接收状态函数。

### 4.3 表单规则

- 使用原生表单语义；`validationBehavior="native"` 为默认，可切 `"aria"`。`FieldError`、`isInvalid`、`isRequired`、`isReadOnly` 由组件接线。
- `NumberField` 用 `Intl.NumberFormat` 的 `formatOptions` 同时决定显示格式与可键入字符；提交 `name` 时发送原始数字而非格式化字符串。
- 可访问名称优先 `aria-label`/`aria-labelledby`，否则渲染 `<Label>`；缺失时开发环境给出警告。

### 4.4 列表与表格规则

- 集合组件统一走 `useSelectableCollection`；`selectionMode` 为 `none|single|multiple`，`selectionBehavior` 为 `toggle|replace`，`shouldSelectOnPressUp` 可调。
- 键盘选择时机：键盘在 keydown 选择；鼠标无主操作时按下选择；触摸与双指/读屏虚拟点击在抬起或点击时选择；Enter 在有主操作时于 keyup 触发 `onAction`。
- Table 默认 `keyboardNavigationBehavior="arrow"`，单元格内可交互内容用 `"tab"`；`focusMode` 支持 `cell|child`；`Escape` 默认清空选择，`isRowHeader` 列会在行导航时被读屏播报。
- 支持列排序、列宽拖拽、`ResizableTableContainer`、虚拟化 `Virtualizer`、树形行与加载更多项。

### 4.5 弹层规则

- `Modal`/`Popover` 默认模态；`Popover isNonModal` 只建议给 Combobox 等场景。
- 关闭路径：Escape（可禁）、外部交互（可过滤）、隐藏的 `DismissButton`（读屏专用）、`slot="close"`。
- `Dialog` 不用 `aria-modal`：源码注释说明 Safari iframe 中会强制聚焦首个可聚焦元素；改由 `ModalProvider` 给外部子树加 `aria-hidden`，并保持焦点在 `FocusScope` 内。
- `Popover` 默认 `placement="bottom"`、`shouldFlip=true`，关闭后焦点回到触发器；可用 `restoreFocus` 回调改目标。

### 4.6 导航规则

- Toolbar 用 `role="toolbar"` + FocusScope 的 `focusNext({wrap:true})`/`focusPrevious({wrap:true})` 做方向键循环。
- 集合整体只占一个 Tab 停靠点；内部 Tab 被接管并跳到第一个/最后一个可 Tab 元素，避免在单元格与控件之间死循环。
- 链接只在 Enter 触发；Space 不激活链接；复选框/单选框的 Enter 留给隐式表单提交。

## 5. 动效规律

- **库只给状态，不给默认时长**：`data-entering`/`data-exiting`、`isEntering`/`isExiting` 覆盖一帧，CSS transition 写在默认态；官方示例 200ms 进入、150ms 退出，popover 位移 ±8px。
- **优先 transition，少用 keyframes**：官方明确“keyframe animations are not interruptible, unlike transitions”。需要可中断的弹层与按压反馈应使用 transition，或 Motion 的 `AnimatePresence` + `isExiting` 延长退出元素。
- **Sheet 用原生滚动手势**：v1.22.0（2026-10）新增的 Sheet 基于浏览器原生滚动手势，天然继承触摸惯性、取消与滚动中断。
- **Toast 用 View Transition API**：`document.startViewTransition()` 配合 `flushSync`，不可用时回退；进入/退出各 400ms，`view-transition-class: toast`。
- **reduced-motion 不是自动的**：库没有内置媒体查询；官方指南要求“respect motion preferences”，使用方需写 `@media (prefers-reduced-motion: reduce)`。顺码若借其状态机，应把“归零”写在自己的 CSS 基线里。
- **2025 按压时序变化**：`usePress` 不再 `preventDefault` 或手动管理焦点；鼠标/键盘先 `onPressStart` 后聚焦，触摸在 `onPressEnd` 后聚焦，与原生浏览器一致，修复 15+ 个兼容问题。

## 6. 信息密度与排版策略

- **零视觉密度主张**：没有紧凑/舒适档位，没有字号阶、行高、表格行高；密度由消费方 CSS 决定。
- **结构上支持高密度**：集合组件配合 Virtualizer 时可只渲染可见行，roving tabindex 让 1000 行只保留一个 Tab 停靠点；Table 表头、行、单元格、列宽调整器各自有焦点样式钩子。
- **排版只保证语义标签**：可见 `<Label>` 自动关联；无可见标签时必须显式 `aria-label`；表格用 `isRowHeader` 把行标题暴露给读屏。
- **顺码判断**：React Aria 无法回答“15px 正文还是 13px 次级”“行高 48px 还是 32px”。它提供的是高密度列表的可导航骨架；视觉密度仍按顺码的 4px/8px 节律与 48px 触控盒执行。

## 7. 可访问性（重点）

### 7.1 APG 与实测矩阵

官方定位为 WAI-ARIA 1.2 + APG 模式；Quality 页面给出实测组合：VoiceOver（macOS Safari/Chrome）、JAWS（Windows Firefox/Chrome）、NVDA（Windows Firefox/Chrome）、VoiceOver（iOS）、TalkBack（Android Chrome）。官方提醒自动化工具会误报，维护了 known false positives 清单。

### 7.2 键盘表（集合与按压）

| 场景 | 按键 | 行为 |
| --- | --- | --- |
| 按压 | Enter / Space | 统一触发 `onPress`；Enter 在 keydown 激活，Space 在 keyup；链接只认 Enter |
| 列表/网格 | ↑ ↓ ← → | 按键盘委托移动；左右在行内或跨列；支持 Shift 扩展选择 |
| 列表/网格 | PageUp / PageDown | 翻页移动焦点 |
| 列表/网格 | Home / End | 首/尾；加 Ctrl（Mac 为 Meta）跳到整个集合首尾 |
| 多选 | Ctrl/Alt/Shift + 箭头、Mod+A | 切换/连续/全选；`disallowSelectAll` 可禁 |
| 多选 | Escape | 默认清空选择，除非 `disallowEmptySelection` |
| 列表/网格 | Tab / Shift+Tab | 集合作为单一停靠点，移出集合 |
| typeahead | 可打印字符 | 1000ms 缓冲；同字符重复循环匹配；空格延续搜索 |
| 弹层 | Escape | 关闭；`isKeyboardDismissDisabled` 可禁 |
| Toast 区域 | F6 / Shift+F6 | 在 Toast 地标间前后跳转 |

### 7.3 焦点管理

- `FocusScope` 在首尾放哨兵 `<span>`，用 `focusin`/`focusout`、Tab 键接管与 `contain` 把焦点锁在作用域内；子作用域可成为活动作用域，关闭后回到父级。
- `restoreFocus` 支持布尔、ref、回调；回调参数含 `defaultTarget` 与 `modality`（keyboard/pointer/virtual），可返回新元素、`true` 或 `false`。目标被删除时回退到默认目标。
- `autoFocus` 聚焦作用域内首个可聚焦元素；`useFocusManager()` 提供 `focusNext/focusPrevious`，支持 `wrap`。
- 焦点环只对键盘可见：`data-focus-visible` 不会在鼠标点击输入框或程序聚焦时出现；`data-focused` 表示确实拥有焦点。
- `DismissButton` 是视觉隐藏的 1×1 按钮，`tabIndex=-1`，供读屏用户在无可见关闭按钮时关闭弹层。

### 7.4 读屏与强制颜色

- Modal 通过上下文计数给所有父级 `ModalProvider` 子树加 `aria-hidden`，嵌套弹层只暴露最上层；这比仅写 `aria-modal` 更稳，也避免 Safari bug。
- Toast 关闭后焦点移动到下一条，最后一条关闭恢复先前焦点；关闭按钮应是 `ToastContent` 的兄弟节点，避免读屏先读“关闭”。
- `data-hovered` 不在触摸设备应用，避免粘滞 hover；`data-pressed` 在指针拖离后清除，模拟原生 `:active`。
- **缺口**：无内置 `forced-colors`/高对比样式；因完全无样式，必须由消费方补 `@media (forced-colors: active)`、系统颜色与可见边框。库也不强制 44px 触控目标。

### 7.5 触控、指针、键盘统一 press 语义

`usePress` 统一处理鼠标、触摸、键盘、读屏虚拟点击；按压期间禁用文本选择，页面滚动立即取消，触摸移出目标取消，指针在目标上抬起才触发 `onPress`；支持 `onPressStart/onPressEnd/onPressChange/onPressUp` 并携带 `pointerType`。右键、上下文菜单、重复 keydown、macOS Meta keyup 丢失等边界均有专门处理。2025 重构后不再劫持浏览器默认事件，第三方库兼容性明显改善。

### 7.6 拖动取消

- 键盘：Enter 进入拖动态；Tab 在可接收的放置目标间循环；Enter 放下；Escape 取消；每一步有读屏播报。
- 触摸读屏：双击进入拖动态，滑动选目标，再双击放下。
- 集合被视为单个放置目标，便于 Tab 越过；集合内部用 ↑/↓ 选择“项上/项间”位置。
- 指针拖动可限定 `pointerDragSource: 'handle'`，只从拖拽手柄起拖，保留行内文本选择与其他指针交互；键盘/读屏仍可聚焦拖拽按钮发起。
- 键盘/读屏拖拽仅在浏览器窗口内有效，官方要求为跨应用场景另提供上传或复制粘贴路径。

## 8. 反模式

- **只用 `:hover`/`:active` 写状态**：会丢失键盘焦点环、触摸无 hover、拖离后状态残留；必须消费 `data-*`。
- **用 keyframes 做可中断弹层**：中断时元素可能直接跳变；进入/退出优先 transition 或受控 `isExiting`。
- **给所有 Dialog 无条件写 `aria-modal="true"`**：React Aria 源码明确规避 Safari iframe bug；应使用外部 `aria-hidden` + 焦点约束。
- **把 `data-focus-visible` 当 `data-focused`**：前者只表示键盘/虚拟焦点可见，后者才是焦点位置；混用会让焦点环在触摸时乱闪。
- **在触摸设备依赖 hover 提示**：`data-hovered` 被刻意禁用；关键信息必须有常驻文本或按下后可见的等价路径。
- **只看键盘拖拽而忽略取消**：没有 Escape 取消与读屏播报的拖拽，对工业误操作是高风险。
- **把 React Aria 当样式库**：它不提供令牌与尺寸；期待“开箱即用视觉”会导致大量隐性 CSS 债。
- **绕过 `ModalProvider` 直接 portal**：外部 `aria-hidden` 计数失效，嵌套弹层读屏顺序错乱。

## 9. 工程代价（无框架原生 JS 可借鉴的状态机与属性语法）

- **直接复用成本高**：需要 React、`@react-stately` 状态包与大量 hooks；样式、动效、forced-colors、reduced-motion 均需自建。适合借“契约”，不适合移植代码。
- **可移植的 1：press 状态机**：状态可用 `idle → pressing → pressed → released/cancelled`；输入源 `pointerType` 四值；取消条件“滚动 / 移出目标 / pointercancel / 失焦”；对外只暴露 `isPressed` 与 `onPress*`。原生 JS 约 150–250 行可覆盖核心路径。
- **可移植的 2：集合导航委托**：把 `keyboardDelegate` 抽象成 `getFirstKey/getLastKey/getKeyAbove/getKeyBelow/getKeyLeft/getKeyRight/getKeyPageAbove/getKeyPageBelow/getKeyForSearch`；DOM 层只维护 `focusedKey` 与 `selectedKeys`。这比给每个格子绑键监听更易测。
- **可移植的 3：焦点作用域树**：`FocusScope` 的哨兵 + 作用域树 + `restoreFocus` 回调，可翻成原生类；关键是把“恢复目标可能已被删除”作为一等公民。
- **可移植的 4：属性连接器**：每个部件输出 `{role, aria-*, tabIndex, data-*, on*}` 的纯函数，事件处理与 DOM 查询分离；便于在 WebView 内做单元测试。
- **成本提醒**：React Aria 的 typeahead 1000ms、Toast 400ms、popover 200/150ms 是示例不是硬规范；照搬到工业扫码会偏慢（见第 11 节）。

## 10. 审美取向与辨识度

- **无风格即风格**：默认没有颜色、圆角、阴影、字体；Demo 与 starter kit 是中性、克制的系统字体界面，视觉辨识度接近零。
- **辨识度来自“完整度”**：任意组件都能用键盘走通、焦点可见、读屏有播报、触摸不粘滞、RTL 镜像正确；这种“没有坑”的手感是它的品牌。
- **与顺码的关系**：顺码不需要它的皮相，正需要它的行为纪律。若把 React Aria 的交互契约与顺码的强光高对比视觉结合，可形成“工业外壳 + 无障碍内核”的辨识度。

## 11. 对顺码的可借鉴清单 Top 8

| # | 机制与取值 | 顺码用法设想 | 风险 |
| --- | --- | --- | --- |
| 1 | `usePress`：统一指针/触摸/键盘/虚拟点击；滚动、移出目标、`pointercancel` 即取消 | 扫码确认按钮、列表行、跳转格共用一个 `PressGesture`；只有目标上抬起才确认，避免滑动列表误触“已扫，下一件” | 触摸滚动取消与长按拖动逻辑冲突；需定义滚动阈值与 90ms 按压反馈 |
| 2 | `FocusScope`：`contain` + 哨兵 + `restoreFocus({defaultTarget, modality})` | 底部面板、确认弹窗、跳转弹层统一焦点约束；关闭后回到触发它的行/按钮，目标消失则回退到列表 | 原生 `<dialog>` 已带部分行为；自研需处理嵌套作用域与 WebView TalkBack 差异 |
| 3 | 集合键盘表：单 Tab 停靠点、方向键、PageUp/Down、Home/End（Ctrl/Meta 全集合）、Escape 清选、1000ms typeahead | 料号库虚拟列表与整单序号网格共用 `keyboardDelegate`；跳转网格保持单 Tab 停靠点 | 1000ms typeahead 对慢速用户偏短；中文料号需拼音/首字母索引，不能只靠首字符 |
| 4 | `data-*` 状态契约：`pressed`/`focus-visible`/`selected`/`disabled`/`entering`/`exiting`/`dragging`/`drop-target` | 设计令牌之外加一层“状态属性协议”；CSS 只写 `[data-pressed]` 等，不在 JS 里切类名 | 状态属性与原生 `:active`/`:focus-visible` 重复；需规定唯一写入口，防止双写打架 |
| 5 | Modal 外部 `aria-hidden` 计数 + 隐藏 `DismissButton`（1×1，`tabIndex=-1`）+ 不用 `aria-modal` | 原生 `<dialog>` 之外的底部面板/抽屉补齐读屏关闭路径；多层弹层只暴露最上层 | 自研 `aria-hidden` 计数易漏恢复；`<dialog>` 的 `showModal()` 与 inert 语义已覆盖多数场景，勿重复造 |
| 6 | Toast：全局队列、最短 5000ms、悬停/聚焦暂停、F6/Shift+F6 地标、关闭后焦点转移 | 离线保存、批量补码完成、导入结果用统一 Toast 队列；长任务不自动消失 | 5000ms 对车间“扫完即走”偏长；连续扫码时 Toast 会遮挡 48px 行，应改顶部状态条或可收起的非模态提示 |
| 7 | 键盘拖拽：Enter 进入、Tab 选目标、Enter 放下、Escape 取消、读屏播报；`pointerDragSource:'handle'` | 批量管理排序/移动时提供键盘等价路径；仅手柄起拖，保留行内文本选择 | 交互步骤多、认知负担高；工业场景优先“上移/下移”显式按钮，拖拽只作增强 |
| 8 | `NumberField`：step 从 `minValue` 起算，默认 snap，Home/End 到边界，Intl 数字系统 | 数量/编号输入用明确 step、边界与提交时钳制；输入框保持 `inputMode` 与等宽数字 | Intl 格式化会让“0042”这类前导零料号失去原样；编号不可当 Number 处理，数量才可 |

## 2030–2040 演进预判

1. **浏览器原生原语吸收无样式逻辑**：2026 年 `Sheet` 已建立在原生滚动手势上，Toast 使用 View Transition API；到 2030 年代，Popover API、`<dialog>`、inert、锚点定位与滚动驱动动画会吃掉大量焦点/定位/手势代码，headless 库退居“属性补丁 + 跨浏览器策略层”。依据：v1.22 Release Notes 与 2025 `usePress` 删除 `preventDefault` 重构。
2. **无障碍从“合规声明”变成“可执行契约”**：APG 实测矩阵、`@react-aria/test-utils`、MCP/Agent Skills/llms.txt 已在 2025–2026 出现；企业采购会要求机器可读的焦点顺序、键盘表与状态机导出，而非只交一份 VPAT。依据：Quality 页面矩阵与 Getting Started 的 AI guide。
3. **多模态与代理操作成为默认输入**：触控、键盘、读屏、语音、自动化代理共用同一状态机；组件需要暴露“可操作语义 + 确定性状态”，否则代理无法安全确认。依据：2026 v1.20 的 `TokenField`（提示词/结构化 token 输入）与 v1.23 的 `Wizard` 流程组件方向。
4. **动效全面转向可中断原生过渡**：keyframes 逐步只用于不可中断的装饰；弹层、Toast、Sheet 以 transition/view transition/scroll-driven 为主，reduced-motion 成为默认分支而非补丁。依据：官方“keyframes are not interruptible”与 Toast/Sheet 的原生机制选择。
5. **高密度专业界面“去装饰、强状态”**：在可访问性法规与老龄化劳动力推动下，44px+ 目标、键盘完备、非颜色状态编码会普及；但消费级视觉库仍以圆角与弹性动效为主，专业工具的分化会加剧。依据：React Aria 无样式定位与 30+ 语言/13 历法的国际化投入。

## Sources

- React Aria 官网与 Getting Started（50+ 组件、30+ 语言、Starter Kits、Tailwind/Storybook）：https://react-aria.adobe.com/ ；https://react-aria.adobe.com/getting-started
- Quality / 无障碍矩阵与状态语义：https://react-aria.adobe.com/quality
- usePress 文档：https://react-aria.adobe.com/usePress
- FocusScope 文档：https://react-aria.adobe.com/FocusScope
- useMove 文档：https://react-aria.adobe.com/useMove
- Styling / data 属性 / Tailwind 插件：https://react-aria.adobe.com/styling
- Popover：https://react-aria.adobe.com/Popover
- Table：https://react-aria.adobe.com/Table
- Toast：https://react-aria.adobe.com/Toast
- NumberField：https://react-aria.adobe.com/NumberField
- Drag and Drop：https://react-aria.adobe.com/dnd
- Modal：https://react-aria.adobe.com/Modal
- v1.6.0 / v1.7.0 / v1.20.0 / v1.22.0 / v1.23.0 Release Notes：https://react-aria.adobe.com/releases/v1-6-0 ；https://react-aria.adobe.com/releases/v1-7-0 ；https://react-aria.adobe.com/releases/v1-20-0 ；https://react-aria.adobe.com/releases/v1-22-0 ；https://react-aria.adobe.com/releases/v1-23-0
- 源码（usePress、FocusScope、useSelectableCollection、useTypeSelect、useDialog、DismissButton）：https://github.com/adobe/react-spectrum/tree/main/packages/react-aria/src
- React Aria Components 版本时间线（npm）：https://www.npmjs.com/package/react-aria-components
