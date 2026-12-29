# HeroUI 调研档案

> 调研日期：2026-12-29 ｜ 版本基线：HeroUI v3.0.0（2026-03 正式发布）；`@heroui/styles` 3.2.9（npm 最新）；Release 3.2.7（2026-10-28）对应 `react-aria-components@1.22.1`
> 对比对象：HeroUI v2（`@heroui/theme` 2.4.26，React Aria Hooks + Tailwind 插件 + Framer Motion）
> 口径：官方 v3 Release、Design Principles、迁移指南与 npm 产物 CSS 源码；标明“顺码判断”的内容为推论。

## 1. 设计哲学与定位

**一句话**：面向消费级 React 产品的“有主张但可拆开”的设计系统：v3 把行为交给 React Aria Components、把视觉拆成独立 CSS 包，用语义意图、复合组件和 OKLCH CSS 变量提供开箱即用的柔和界面。

**三条原则**

1. **语义意图优先于视觉描述**：按钮变体叫 `primary / secondary / tertiary / danger`，不叫 `solid / flat / bordered`；组件向使用方暴露“做什么”，而不是“长什么样”。
2. **组合优先于配置**：v3 从 v2 的“黑盒组件”改为复合组件，每个内部部件都是可样式化的真实元素；`Popover.Trigger`、`Modal.Dialog` 等均可单独替换。
3. **可访问性是地基，样式与逻辑分离**：行为基于 React Aria Components，官方称面向 WCAG 2.1 AA；`@heroui/styles` 可独立使用，去掉样式导入即得到 headless 行为层。

**边界**：HeroUI 不是工业高密度系统。它的默认尺寸、圆角、留白面向 Web/SaaS 消费场景；v3 的设计原则有 10 条，其中“Progressive Disclosure”“Predictable Behavior”“Type Safety First”明显偏 React 工程体验，而非工业防错。

## 2. 度量体系

| 类别 | v3 取值 | v2 对照 |
| --- | --- | --- |
| 间距基准 | `--spacing: 0.25rem`（4px），Tailwind 间距工具按倍数生成 | Tailwind 默认 4px，无独立 `--spacing` 令牌 |
| 圆角基准 | `--radius: 0.5rem`（8px）；`--radius-xs/sm/md/lg/xl/2xl/3xl/4xl` = 2/4/6/8/12/16/24/32px | small/medium/large = 8/12/14px |
| 表单圆角 | `--field-radius: calc(var(--radius) * 1.5)` = 12px；Input 常见 12–16px | 组件默认 12px |
| 组件圆角 | Button、Card `rounded-3xl` = 24px；Chip `rounded-2xl` = 16px | 默认 `rounded-medium` = 12px |
| 按钮高度 | sm 36（移动）/32（桌面）；md 40/36；lg 44/40 | sm 32 / md 40 / lg 48 |
| 输入高度 | md 36（仅一档） | md 40 |
| 焦点环 | 2px ring + 2px offset（`--ring-offset-width: 2px`）；字段环 2px、无偏移 | 2px outline + 2px offset |
| 边框 | `--border-width: 1px`；`--field-border-width: 0px`，字段默认透明边框 | 1/2/3px 三档；字段有边框 |
| 小目标补偿 | `touch-target` 用伪元素扩到 24×24px，仅覆盖 WCAG 2.5.8 最低线 | 无统一补偿 |
| 禁用态 | `--disabled-opacity: 0.5` | 0.5 |
| Tooltip 延迟 | 打开 1500ms；关闭 500ms | 未逐项核对，不引用 |
| 阴影 | 语义化 `--surface-shadow` / `--overlay-shadow` / `--field-shadow` | small/medium/large 三级 |
| 动效 | 按钮按压缩放默认 0.97、sm 0.98、lg 0.96、CloseButton 0.93 | 统一 `data-[pressed=true]:scale-[0.97]` |

**关键结论**：v3 默认按钮 40px 高、CloseButton 24×24px、圆角 24px、字段零边框，这些都不适合“强光车间 + 单手 + 逐件确认”。可借的是它的度量派生方法（单基准 + 比例），不是具体档位。

## 3. 令牌架构

### 3.1 v3：CSS 变量 + `@theme inline` + `data-theme`

- **颜色全部为 OKLCH**：`--background: oklch(0.9702 0 0)`、`--foreground: oklch(0.2103 0.0059 285.89)`、`--accent: oklch(0.6204 0.195 253.83)`、`--surface: oklch(100% 0 0)`、`--danger: oklch(0.6532 0.2328 25.74)`；深色另设 `--background: oklch(12% 0.005 285.823)` 等。
- **语义角色**：`background`、`foreground`、`surface` / `surface-secondary` / `surface-tertiary`、`overlay`、`muted`、`accent`（含 hover/soft/foreground）、`default`、`success`/`warning`/`danger`（各含 foreground/hover/soft）、`border`/`separator`/`focus`/`link`、`backdrop`。
- **字段令牌**：`--field-background`、`--field-foreground`、`--field-placeholder`、`--field-border`、`--field-focus`、`--field-border-hover`、`--field-border-focus`；另设 `--radius-field`、`--border-width-field`。
- **Tailwind 映射**：`@theme inline` 把 `var(--accent)` 映射成 `--color-accent`，于是 `bg-accent`、`text-foreground`、`rounded-lg`、`shadow-overlay` 直接解析到 CSS 变量；主题不是 JS 对象。
- **切换机制**：`:root, .light, .default, [data-theme="light"]` 与 `.dark, [data-theme="dark"]` 两组变量；自定义主题只需 `[data-theme="ocean"] { --accent: ...; --radius: 0.75rem; }`。无 Provider，支持 SSR 首帧防闪。
- **组件变体只设自定义属性**：如 `.button--primary { --button-bg: var(--accent); --button-bg-hover: var(--accent-hover); --button-bg-pressed: ...; --button-fg: ... }`，基类消费 `background-color: var(--button-bg)`。这是“变体即令牌重绑定”的干净做法。

### 3.2 v2：Tailwind 插件 + HSL 变量

- `heroui()` 插件在 `tailwind.config.js` 中生成 `--heroui-*` 变量：HSL 色板、`primary/secondary/success/warning/danger` 各 50–900、`content1–4`、`dividerWeight`、`radius`、阴影等。
- 主题在 JS 配置中声明 `themes.light/dark`、`layout`、`defaultTheme`；由 `HeroUIProvider` 注入。v3 已取消 Provider 与编号色阶，改为 `accent`、`surface/overlay`、`-soft` 变体。

**顺码判断**：HeroUI v3 的“一个 `--radius` 派生 8 档、一个 `--spacing` 派生所有间距、变体只改局部变量”可直接迁移到顺码的原生 CSS；但顺码已经采用显式 0/4/6/8/12/20/999 半径，应保留显式令牌，避免比例派生意外产生 2px/16px 等不符合工业语境的圆角。

## 4. 组件语法

### 4.1 状态模型

- **v2**：基于 React Aria Hooks；组件接收 `onPress`、`isPressable`、`color`、`variant`、`radius`、`size`、`classNames`；动画由 Framer Motion 驱动。
- **v3**：基于 React Aria Components；使用 `onPress` 与 RAC 状态属性；`useOverlayState()` 返回 `{isOpen, open, close, toggle, setOpen}`，可受控或非受控。
- **状态属性**：`:hover` 或 `[data-hovered="true"]`、`:active` 或 `[data-pressed="true"]`、`:focus-visible` 或 `[data-focus-visible="true"]`、`:disabled` 或 `[aria-disabled="true"]`、`[data-pending]`、`[data-entering]`、`[data-exiting]`、`[data-placement]`。
- **展开态保护**：按钮 `[data-pressed="true"]:not([aria-expanded="true"])` 才缩放，避免 Menu/Popover/Dialog 触发器在打开期间保持“按下缩小”。
- **复合部件**：`Popover` → `Popover.Trigger` + `Popover.Content`（+ `Arrow`）+ `Popover.Dialog` + `Popover.Heading`；`Modal` → `Backdrop > Container > Dialog > Header/Icon/Heading + Body + Footer + CloseTrigger`。普通 `Button` 可直接作为 `Popover` 的触发子元素。

### 4.2 BEM 与变体语法

- 类名：`.button`、`.button--sm`、`.button--primary`、`.button--icon-only`、`.popover__trigger`、`.popover__dialog`、`.modal__backdrop`。
- 变体规则只写自定义属性与状态选择器，不靠 JS 生成类名；`tailwind-variants` 的 `buttonVariants` 可扩展。
- 支持 `render` 替换 DOM 根；`className` 是标准字符串（v2 的 `classNames` 对象已移除）；支持 `@layer components` 全局覆写。

### 4.3 表单规则

- 字段默认无可见边框（`--field-border-width: 0px`、`--field-border: transparent`），靠背景色与焦点环区分；强光下这是高风险设计。
- 焦点：`status-focused` = 2px ring；字段 `focus-field-ring` = 2px、无偏移；无效态未聚焦为 1px danger outline，聚焦切 2px danger ring。
- `Field`/`Description`/`ErrorMessage` 使用 RAC 语义与 `slot="description"` 等插槽；Button 等控件 `isPending` 时 `pointer-events: none`。
- Select 的 `ClearButton` 渲染为 `aria-hidden` 的 span（按钮子节点对读屏是展示性的），键盘用户用 Backspace/Delete 清除；这是必须写进文档的等价路径。

### 4.4 列表与弹层规则

- ListBox、Table、Virtualizer 继承 RAC：方向键/Home/End/PageUp/PageDown、typeahead、多选修饰键、单 Tab 停靠点；官方示例用 Virtualizer 演示 1000 行。
- Modal 实现 WAI-ARIA Dialog：焦点陷阱、Tab 循环、Escape 关闭（可禁）、body 滚动锁定、`role="dialog"` 与 `aria-label/labelledby/describedby`；`isDismissable` 默认 true，`isKeyboardDismissDisabled` 默认 false。
- Modal `size` 为 `xs/sm/md/lg/cover/full`；`placement` 为 `auto/center/top/bottom`；`scroll` 为 `inside/outside`；`cover` 移动端留 16px、桌面 40px，`full` 无圆角无阴影。
- 2026-10 v3.2.7 新增 `Sheet`：bottom/top/left/right 四向、snap points、嵌套 sheet、受控状态、detached 布局与拖拽/滚动协同关闭。
- v3 原生库另有 37 个组件，Popover/Select/Menu 支持 `presentation` 在 `popover / bottom-sheet / dialog` 间按设备切换，体现“同一语义、不同呈现”的方向。

### 4.5 导航规则

- Tabs、Breadcrumbs、Pagination、Toolbar 由 RAC 提供键盘与 ARIA；Toolbar 暴露 `role="toolbar"`。
- 日期支持 Gregorian、Buddhist、Persian 等历法；RTL 通过组件内 `rtl:` 变体与逻辑属性处理。
- 未发现 HeroUI 自建的导航状态机；它把导航语义完全委托给 RAC，这与 v3 “行为不重造”的分工一致。

## 5. 动效规律

- **v3 全面 CSS 化**：官方明确“v2 每个动画都用 Framer Motion；v3 换成原生 CSS transition 与 keyframes”，无 JS 动画运行时，状态由 data 属性驱动。
- **按钮**：`transition: transform 250ms var(--ease-smooth), background-color 100ms var(--ease-out), box-shadow 100ms var(--ease-out)`；`--ease-smooth` 就是 `ease`。按下默认 `scale(0.97)`，sm 0.98、lg 0.96、CloseButton 0.93。
- **Popover**：源码进入 `150ms var(--ease-smooth)`、退出 `100ms var(--ease-smooth)`（`heroui-overlay-enter-90` / `heroui-overlay-exit`）；文档 Tailwind 示例写的是进入 200ms、退出 150ms。两个口径并存，应以源码为基线。
- **Modal**：容器进入 250ms `--ease-out-quad`，退出 100ms `--ease-out-quad`；backdrop 淡入 150ms / 淡出 100ms。`--ease-out-quad = cubic-bezier(0.25, 0.46, 0.45, 0.94)`，另有 `--ease-out-quart = cubic-bezier(0.165, 0.84, 0.44, 1)`、`--ease-out-fluid = cubic-bezier(0.32, 0.72, 0, 1)`。
- **退出不可点**：`[data-exiting="true"] { pointer-events: none }`，即使退出动画被打断也不会误点关闭中的浮层。
- **可中断性**：按钮的颜色/变换与触发器 transition 可中断；浮层进入/退出用 animation/keyframes，靠“退出态不可交互 + 重新进入覆盖”规避中断问题，而非真正可中断过渡。
- **reduced-motion**：`motion-reduce` 是自定义变体，优先级为 `data-reduce-motion="true"` → 系统 `prefers-reduced-motion: reduce`；`data-reduce-motion="false"` 可强制开animation。源码要求 `motion-reduce:transition-none` 必须写在 `transition` 之后以取得正确特异性；官方称“每个动画组件都遵守，无需 opt-in”。
- **v2 对照**：`.transition-transform-colors-opacity` 等工具类默认 250ms `ease`；`disableAnimation` 变体关闭缩放并加 `transition-none`；Framer Motion 负责浮层与共享布局。

**顺码判断**：v3 的“CSS-only + 退出不可点 + motion-reduce 写在 transition 之后”值得照搬；250ms 按压变换与 0.97 缩放不适合逐件扫码，应压到 90ms 且只变色调、不缩放。

## 6. 信息密度与排版策略

- **无密度档位**：没有 `compact/comfortable` 概念，只有组件 `sm/md/lg` 尺寸与 Tailwind 间距；密度靠页面作者组合工具类。
- **字阶是 Tailwind 默认**：`text-xs` 12/16、`text-sm` 14/20、`text-base` 16/24、`text-lg` 18/28（v2 对应 tiny/small/medium/large 同值）；没有独立字体令牌或 CJK 行宽规则。
- **数字排版**：ProgressBar、Slider、Meter、NumberField 等数值组件显式 `tabular-nums`；`Kbd` 与代码块用 `font-mono`；这与其“消费级但精致”的取向一致。
- **留白倾向**：Card 内边距 16px、header/content/footer 间距 12px、按钮图文间距 8px、Chip 元素间距 6px；按钮默认 24px 圆角与 40px 高度构成“松软”的触感。
- **顺码判断**：这套密度对“强光、单手、逐件确认”偏松。可借的是数值组件用 `tabular-nums` 与状态驱动，不应借 Card/Button 的默认 padding 与高度。

## 7. 可访问性（重点）

### 7.1 继承的 APG 能力

- 官方称“Built on React Aria Components for WCAG 2.1 AA compliance”，自动带 ARIA、键盘导航与读屏支持；因此列表/菜单/对话框/日期等 APG 模式与第 3 份 React Aria 档案一致。
- Modal 明确实现 WAI-ARIA Dialog：焦点陷阱、Tab 循环、Escape、body 滚动锁、`role="dialog"`、可访问名称与描述、关闭后焦点回到触发元素。
- Select 文档写明 listbox 模式、完整键盘导航、选择变化播报、焦点管理、typeahead 与 HTML 表单集成。
- 2026-10 的 3.2.7 集中修复可访问性：装饰性 Separator 可对辅助技术隐藏；DatePicker 对话框名称移到自动包装层；Calendar 避免嵌套 banner 地标；ToggleButtonGroup 不再给 `group` 角色加不受支持的 `aria-orientation`；CloseButton 不再硬编码 `aria-label="Close"`。

### 7.2 键盘与焦点

| 场景 | 按键 | 行为（继承 RAC） |
| --- | --- | --- |
| 按钮 | Enter / Space | 统一 `onPress`；链接只用 Enter |
| 列表 / 菜单 | ↑ ↓ ← →、Home/End、PageUp/PageDown | 逐项/翻页/首尾；Ctrl/Meta+Home/End 跳全集合 |
| 列表 / 菜单 | Shift + 方向键、Ctrl/Alt + 点击、Mod+A | 连续选择、不连续多选、全选 |
| 列表 | 可打印字符 | typeahead，1000ms 缓冲；同字符循环 |
| 列表 | Escape | 默认清空选择（`escapeKeyBehavior="clearSelection"`） |
| Modal / Popover | Escape | 关闭；`isKeyboardDismissDisabled` 可禁 |
| Modal | Tab / Shift+Tab | 焦点陷阱内循环；关闭后回到触发元素 |
| Select | Backspace / Delete | 清除选择（ClearButton 对读屏隐藏） |

- 焦点环只在 `:focus-visible` 或 `[data-focus-visible="true"]` 出现；鼠标点击不显示。焦点环为 2px + 2px offset，字段为 2px 无偏移，视觉上比顺码的 3px + 2px 弱。
- Modal 焦点陷阱在 RAC 层，HeroUI 只负责样式；关闭后恢复触发元素焦点。`isKeyboardDismissDisabled` 可禁 Escape，`isDismissable` 可禁背景点击。
- 复合组件必须保持可访问名称：图标按钮需 `aria-label`；Popover trigger 若只有图标也要显式标签。
- **拖动取消**：HeroUI 自身没有 DnD 实现；若业务通过 RAC `useDragAndDrop` 接入 Table/ListBox，则继承 Enter 起拖、Tab 选目标、Enter 放下、Escape 取消与读屏播报；未接入时不存在任何拖动取消语义。

### 7.3 触控与指针

- 默认按钮高度 40px，低于 WCAG 2.2 AAA 的 44px 与顺码的 48px 底线；`touch-target` 仅把小于 24px 的控件扩到 24×24，用于满足 WCAG 2.5.8，不是工业触控方案。
- RAC 的 press 语义继承：滚动取消、移出目标取消、`data-pressed` 模拟 `:active`、`data-hovered` 不在触摸设备应用；HeroUI 仅额外加缩放与颜色过渡。
- CloseButton 24×24px 且仅 0.93 缩放；放在扫码界面会成为误触与难触目标。

### 7.4 读屏、RTL 与缺口

- Toast、Dialog、Popover 的读屏行为来自 RAC；HeroUI 的样式不覆盖 ARIA。
- RTL：部分组件用 `rtl:` 变体与逻辑属性（Calendar、Breadcrumbs、Pagination、Table、Tabs、Toast 等 CSS 可见 `rtl:`），但未形成全局 `dir` 令牌文档。
- **缺口 1**：未检索到 `forced-colors` 或 `prefers-contrast` 规则；高对比模式需应用层补。
- **缺口 2**：`data-reduce-motion="false"` 可强制动画，覆盖系统偏好；若产品误用，会伤害前庭敏感用户。
- **缺口 3**：默认 40px 目标、24px CloseButton、24px touch-target 都不足以支撑“单手 + 强光 + 工业手套”场景。
- **缺口 4**：Select.ClearButton 对键盘/读屏不可见，只能靠 Backspace/Delete；必须在可见标签或帮助文本中说明等价操作。

## 8. 反模式

- **把 24px 圆角与 40px 按钮当通用默认**：消费级观感会稀释工业界面的边界感与触控安全。
- **对所有按钮套 `scale(0.97)`**：扫码确认是高频、低容错操作；缩放造成视觉位移与“按钮在躲手指”的错觉。
- **在强光下使用零边框字段**：`--field-border-width: 0px` 与透明边框让输入框在反光屏幕上失去形状，只剩背景色差。
- **用 `data-reduce-motion="false"` 强制动画**：把产品动效置于系统无障碍偏好之上。
- **只读文档示例的 200/150ms**：源码 Popover 是 150/100ms，Modal 内容 250/100ms；实现前应核对实际 CSS。
- **把 v2 与 v3 的 token/类名混用**：`primary-50`、`content1`、`transition-transform-colors-opacity` 在 v3 已移除；迁移必须一次完成。
- **把 HeroUI 当无 React 方案**：`@heroui/styles` 可单独用，但行为层与复合组件仍绑定 React 与 RAC；原生项目只能借架构。
- **依赖 1500ms Tooltip**：车间操作等不起 1.5 秒；关键提示应常驻或以 200–300ms 内联反馈呈现。

## 9. 工程代价（无框架原生 JS 可借鉴的状态机与属性语法）

- **v3 的实际依赖**：Tailwind CSS v4（`@theme inline`、`@custom-variant`）+ React Aria Components；`@heroui/styles` 独立 CSS 可脱离 React 使用，但组件行为、复合上下文、`useOverlayState` 不能直接搬。
- **v2 的代价更高**：Tailwind JS 插件、`HeroUIProvider`、Framer Motion 运行时、`classNames` 槽对象；v3 的迁移正是为了去掉这些运行时耦合。
- **原生可借 1：CSS 状态协议**：`data-pressed="true"`、`data-focus-visible="true"`、`data-entering`、`data-exiting`、`data-placement` 直接写选择器；原生 JS 只需设属性，不切类名。
- **原生可借 2：变体重绑定变量**：按钮基类只消费 `--button-bg/-fg/-bg-hover/-bg-pressed`，变体类只重绑这些变量；换成顺码即 `.btn--primary { --btn-bg: ... }`，主题切换零 JS。
- **原生可借 3：BEM 部件名**：`.popover__trigger` / `.popover__dialog` / `.modal__backdrop` 与原生 `data-part` 可一一对应；对无构建项目，BEM 比 CSS Modules 更稳。
- **原生可借 4：单基准比例**：`--radius: 0.5rem` 派生 8 档，`--spacing: 0.25rem` 派生全部间距；但顺码应只借“单基准”思想，最终令牌仍显式化。
- **原生可借 5：退出期间 `pointer-events:none`** 与“motion-reduce 规则写在 transition 之后”的层叠顺序，可直接写成 CSS 基线。
- **工作量提醒**：HeroUI 75+ Web 组件背后是完整的 RAC 状态层与大量 CSS 部件文件；原生项目若照搬全部状态属性而不建状态机，会得到“有属性、没行为”的空壳。

## 10. 审美取向与辨识度

- **关键词**：柔和、圆润、轻盈、消费级 SaaS。24px 胶囊感按钮、16px Chip、12px 字段圆角、零边框输入、OKLCH 柔和底色、语义阴影与 0.97 按压缩放共同构成“好按、好摸”的观感。
- **辨识度来源**：不是装饰图形，而是“大圆角 + 按压回弹 + 柔和语义色 + 复合部件可拆”的组合；在消费级产品中一眼可认。
- **与顺码的冲突**：顺码的“准线”是 6px 控件 / 8px 表面 / 12px 卡片、1px 细线、强对比与 48px 目标；HeroUI 的 24px 按钮与零边框字段会直接破坏工业语义。可取其“柔和焦点环 + 语义变体命名 + CSS-only 动效”的做法，不取其皮相。

## 11. 对顺码的可借鉴清单 Top 8

| # | 机制与取值 | 顺码用法设想 | 风险 |
| --- | --- | --- | --- |
| 1 | CSS-only 浮层：Popover 进入 150ms / 退出 100ms；Modal 内容 250/100ms；退出态 `pointer-events:none` | 底部面板、下拉、确认框统一由 `[data-entering]`/`[data-exiting]` 驱动，无 JS 动画库；退出中禁止点击 | 进入用 keyframes 不可中断；连续开关时需用 `animationcancel` 或直接切状态，避免残留 |
| 2 | 变体只重绑自定义属性：`--button-bg/-fg/-bg-hover/-bg-pressed` + `.button--primary` | 原生 `.btn.primary/.tonal/.outline/.text/.danger` 用同一基类 + 局部变量；主题切换不动结构 | 变量过多会增加 CSS 阅读成本；应限制为 4–6 个并写入令牌文档 |
| 3 | `--spacing: 0.25rem` + 单一 `--radius` 派生 2/4/6/8/12/16/24/32 | 借“单基准派生”思想，但顺码保留显式 0/4/6/8/12/20/999 半径，不用 24px 胶囊按钮 | 比例派生会生成 2px、16px 等不合适的圆角；必须白名单化 |
| 4 | 语义令牌：`background/surface/overlay/accent/muted/default/soft` + `[data-theme]` 切换 | 顺码已有 paper/surface/layer/layer-2；可补 `overlay` 与 `-soft` 角色，避免弹层与卡片共用 surface | 令牌角色膨胀会让 8 套色板对比度审计翻倍；新增角色必须自动过 4.5:1/3:1 |
| 5 | 焦点环 `ring-2 + 2px offset`、字段 2px 无偏移；`touch-target` 24px 伪元素 | 作为可访问性下限参考；顺码提升到 3px ring + 2px offset，触控仍用 48px | 2px 焦点环在强光下偏弱；24px 伪元素不能替代 44px 真实目标 |
| 6 | 复合部件命名与 BEM：`Popover.Trigger/Content/Dialog`、`popover__trigger`、`modal__backdrop` | 原生弹层用 `data-part="trigger|content|dialog|backdrop"` + BEM 双轨，读屏与样式各取所需 | 双轨命名需生成器保证一致；手写易漂移 |
| 7 | `isPending` / `[data-pending]` + `pointer-events:none`；按钮 pending 态 | 校验清单、写入 IndexedDB、生成二维码时按钮进入 pending，阻止重复提交 | 离线 WebView 操作通常 <100ms；pending 闪烁反而显得卡，应只在 >150ms 时显示 |
| 8 | `useOverlayState`：`isOpen/open/close/toggle/setOpen` + 受控/非受控双模式 | 原生弹层用统一状态对象；与 `<dialog>` 的 `open` 状态单向同步 | 与原生 `<dialog>` 的 `showModal/close` 双状态易不同步；应选一个为真源 |

## 2030–2040 演进预判

1. **主题彻底 CSS 化、运行时归零**：v3 删除 JS 主题对象、Provider 与 Framer Motion，用 `@theme inline` + OKLCH + `[data-theme]`；到 2030 年代，设计令牌将以纯 CSS/Design Tokens 文件为单一源，构建期生成工具类，运行时只切属性。依据：v3 Release 的“No provider component. No JavaScript theme object.”
2. **Web 与原生共用一套令牌**：v3 已有 75+ Web 与 37 原生组件、共享设计令牌，并用 `presentation` 在 popover/bottom-sheet/dialog 间按设备切换；未来十年“同一语义、按设备选呈现”会替代固定断点布局。依据：v3 Release 的原生组件与 adaptive presentation。
3. **意图级 API 取代视觉级 API**：变体从 `solid/flat/bordered` 迁到 `primary/secondary/tertiary/danger`，并配合 Theme Builder 与语义 token；下一步是把“意图 + 场景 + 无障碍约束”作为组件输入，由系统生成变体。依据：Design Principles 第 1 条与迁移指南。
4. **动效回归 CSS 原生能力**：从 Framer Motion 到 CSS transitions/keyframes，再到 View Transitions、scroll-driven animations；减少运行时、天然可被 `prefers-reduced-motion` 与用户级 `data-reduce-motion` 控制。依据：v3 Animation 指南与 Release 的 CSS-only 声明。
5. **设计系统成为 AI 可读契约**：MCP Server、Agent Skills、`/llms.txt` 已上线；到 2030 年代，组件文档会同时服务人与代码生成器，变体、状态属性、可访问名称规则会以机器可校验格式发布。依据：v3 Release 的 AI tooling 段落。

## Sources

- HeroUI v3.0.0 发布说明（75+ Web / 37 原生、React Aria Components、CSS-only、OKLCH、令牌值）：https://heroui.com/en/docs/react/releases/v3-0-0
- Design Principles（10 条原则、WCAG 2.1 AA、语义变体）：https://heroui.com/en/docs/react/getting-started/design-principles
- Styling 迁移（v2→v3 类名、圆角、颜色、尺寸、过渡工具对照）：https://heroui.com/en/docs/react/migration/styling
- Button 文档（变体、尺寸、状态属性、BEM）：https://heroui.com/en/docs/react/components/button
- Popover 文档（复合结构、offset 8、data 状态）：https://heroui.com/en/docs/react/components/popover
- Modal 文档（复合结构、尺寸、焦点陷阱、Escape、滚动锁）：https://heroui.com/en/docs/react/components/modal
- Animation 指南（data 属性、scale 0.97、reduced-motion、GPU）：https://heroui.com/docs/react/getting-started/animation.mdx
- Release 3.2.7（2026-10-28；RAC 1.22.1；Sheet；可访问性修复）：https://heroui.com/en/docs/react/releases/v3-2-7
- npm `@heroui/styles`（3.2.9，源码 CSS：button/popover/modal/theme/variables）：https://www.npmjs.com/package/@heroui/styles
- npm `@heroui/theme`（v2 2.4.26，default layout 8/12/14、250ms 过渡）：https://www.npmjs.com/package/@heroui/theme
- HeroUI GitHub：https://github.com/heroui-inc/heroui
- React Aria Components 版本与 Release（peer 依赖）：https://www.npmjs.com/package/react-aria-components
