# shadcn/ui 调研档案（2025–2027）

> 调研日期：2026-12-29。快照口径：shadcn CLI v4.x、8 种 style（vega / nova / maia / lyra / mira / luma / rhea / sera）、3 种底层（Base UI 默认、Radix、React Aria）、Tailwind v4、registry schema（2025-02 更新，2026 增 include/validate）。
> 一句话结论：2026 年的 shadcn/ui 已不是「Radix + Tailwind 的复制粘贴组件集」，而是「代码归你、令牌语义化、底层可换、风格与令牌分离、经 registry 分发」的组件体系。

## 1. 设计哲学与定位

**一句话**：把组件源码、样式层与令牌一起复制进使用方仓库，用语义 CSS 变量换肤，用可替换 headless 底层承载行为，用开放 registry 做分发与治理的「代码所有权组件体系」。

三条原则：

1. **代码归你（copy-in, not dependency）**：组件是仓库里的文件而非 npm 依赖；升级走 `add --diff` / `migrate`，本地定制不会被版本覆盖。`shadcn eject`（2026-05）可把共享的 `shadcn/tailwind.css` 也内联，彻底去掉 `shadcn` 包依赖。
2. **语义令牌优先**：颜色只认 `background` / `foreground` 这类角色变量，不认色值；换主题 = 改 `:root` / `.dark` 的 CSS 变量，不重写组件类名。
3. **开放协议 + 可换底层**：`registry.json` 是分发协议（12 种 item 类型）；Base UI（2026-07 起默认）、Radix（未弃用）、React Aria（2026-07 新增）三套底层共享同一套 style 与令牌。

### 2025–2026 关键变化（据官方 changelog）

| 时间 | 变化 | 对顺码的启示 |
| --- | --- | --- |
| 2025-02 | Tailwind v4 支持：`@theme inline`、OKLCH、`data-slot`、去 `forwardRef` | 令牌 = CSS 变量直接可用 |
| 2025-08 | CLI 3.0 + MCP Server | 组件库进入 agent 工作流 |
| 2026-01 | Base UI 文档、RTL、inline start/end 样式 | 第二底层成为一等公民 |
| 2026-02 | `new-york` 改用统一 `radix-ui` 包 | N 个 Radix 包收敛为 1 个 |
| 2026-03 | CLI v4（preset / skills / `--dry-run` / `--diff` / `--view` / `info` / `docs`）、Luma 风格 | 预设成为一串可解码的配置码 |
| 2026-04 | Sera 风格、component composition 文档、preset 命令 | 文档给出结构化组件树 |
| 2026-05 | Rhea 风格（更紧凑的 Luma）、`eject`、registry include/validate | 风格分叉出密度档 |
| 2026-06 | GitHub 仓库即 registry、chat 组件 | registry 去中心化 |
| 2026-07 | **Base UI 成为默认**、**React Aria 加入**、`shadcn/typeset`、Toast 重做 | 三底层时代；排版独立成节奏系统 |
| 2026-08 | 私有 GitHub registry、Questionnaire、`@shadcn/helpers` | 企业内网可自建 registry |
| 2026-09 | `cn` 包（替代 `@/lib/utils`） | 工具函数也包化 |
| 2026-10 | Trace / Code Block / AI Elements（21 个） | 面向 agent 界面的组件族 |

## 2. 度量体系

| 维度 | 取值（2026-12 源码/文档核对） | 说明 |
| --- | --- | --- |
| 间距 | Tailwind v4 `--spacing: 0.25rem`（4px）；`--spacing(8)=32px`、`--spacing(5)=20px` | 组件内边距由 style 层决定：Rhea 卡片 `--card-spacing: 20px`（`size=sm` 时 16px），Dialog `p-6 gap-6`，Rhea 表格单元 `p-2`、表头 `h-10 px-2` |
| 圆角 | `--radius: 0.625rem`（10px）单源派生：`sm 0.6×=6px`、`md 0.8×=8px`、`lg 1×=10px`、`xl 1.4×=14px`、`2xl 1.8×=18px`、`3xl 2.2×=22px`、`4xl 2.6×=26px` | Rhea 表面用 `rounded-[min(var(--radius-4xl),24px)]` 把上限锁在 24px；Vega 按钮 `rounded-md`、Nova `rounded-lg`、Rhea `rounded-2xl` |
| 字阶 | Tailwind `text-xs 12 / sm 14 / base 16 / lg 18`；组件正文默认 `text-sm 14px`；输入 `text-base` 再 `md:text-sm`（16px 防 iOS 聚焦缩放） | 长文另用 typeset：`--typeset-size: 1em`、`--typeset-leading: 1.75`、`--typeset-flow: 1.25em`；preset 示例 docs 15px/1.75/1.25em、compact 14px/1.6/1em |
| 阴影 | `shadow-xs / sm / md / lg / xl`；Rhea 卡片 `shadow-sm` + `ring-1 ring-foreground/5`（深色 `/10`），Dialog `shadow-xl` + `ring-1` + 遮罩 `bg-black/30 backdrop-blur-sm` | 层级主要靠 ring（1px）+ surface 色差，不靠大阴影；Vega 按钮额外 `shadow-xs` |
| z 层级 | 浮层 `z-50`（dialog / popover / tooltip / sheet），侧栏 `z-10` / `z-20` | **没有集中 z 标尺**，直接用 Tailwind 工具类；顺码需保留自己的 `--z-*` |
| 目标尺寸 | Rhea 按钮默认 `h-8`（32px）：xs 24 / sm 28 / lg 36；icon 24/28/32/36；输入框 `h-8`；菜单项 `h-8`；checkbox 16px（`rounded-[5px]`）；switch 20×32；表头 40px；Vega 按钮 36/40，Nova 32/36，Mira 28 | **默认档最大 32px**，没有 ≥44px 触控档；顺码必须另立 48px 档，不能照搬 |
| 断点 | Tailwind `sm 640 / md 768 / lg 1024 / xl 1280 / 2xl 1536`；`useIsMobile(768)` 以 `max-width: 767px` 判定 | 仅 Sidebar 等块级组件消费断点 |

## 3. 令牌架构

**语义变量对**：背景不带后缀，前景加 `-foreground`；`--primary` 管 `bg-primary`，`--primary-foreground` 管 `text-primary-foreground`。

| 组 | 变量 | 用途 |
| --- | --- | --- |
| 表面 | `background/foreground`、`card/card-foreground`、`popover/popover-foreground` | 页面壳、卡片、浮层 |
| 动作 | `primary/primary-foreground`、`secondary/secondary-foreground`、`accent/accent-foreground`、`destructive`（早期版本带 `-foreground`）、`muted/muted-foreground` | 高强调 / 次强调 / 悬停选中 / 破坏性 / 弱化 |
| 线 | `border`、`input`、`ring` | 分隔线、表单边框、焦点环 |
| 图表 | `chart-1` … `chart-5` | 5 色默认图表盘（浅深各自一套） |
| 侧栏子主题 | `sidebar`、`sidebar-foreground`、`sidebar-primary(-foreground)`、`sidebar-accent(-foreground)`、`sidebar-border`、`sidebar-ring` | **8 个变量自成一套**，是「作用域令牌」范例 |
| 圆角 | `radius` | 唯一圆角源 |

默认 `neutral` 主题抽样（OKLCH，`oklch(L C H)`）：

| 变量 | 浅色 `:root` | 深色 `.dark` |
| --- | --- | --- |
| `--background` | `oklch(1 0 0)` | `oklch(0.145 0 0)` |
| `--primary` | `oklch(0.205 0 0)` | `oklch(0.922 0 0)` |
| `--muted-foreground` | `oklch(0.556 0 0)` | `oklch(0.708 0 0)` |
| `--destructive` | `oklch(0.577 0.245 27.325)` | `oklch(0.704 0.191 22.216)` |
| `--border` / `--input` | `oklch(0.922 0 0)` | `oklch(1 0 0 / 10%)` / `15%` |
| `--ring` | `oklch(0.708 0 0)` | `oklch(0.556 0 0)` |

- **baseColor 7 选 1**：`neutral / stone / zinc / mauve / olive / mist / taupe`，init 后不可改。
- **`@theme inline` 映射**：`--color-background: var(--background)` … `--radius-sm: calc(var(--radius) * 0.6)` …；`@layer base` 里 `* { border-color: var(--border); outline-color: … }`，`body { background: var(--background); color: var(--foreground) }`。深色用 `@custom-variant dark (&:is(.dark *))`，`.dark` 内覆盖同名变量。
- **三条主题覆盖路径**：① 直接改 `:root` / `.dark`；② registry item 的 `cssVars { theme, light, dark }`（安装时注入）；③ preset 码（`version / style / baseColor / theme / chartColor / iconLibrary / font / fontHeading / radius / menuAccent / menuColor`）→ `shadcn apply --preset <code>`。注意 `style` 本身不可在 init 后修改。
- **typeset 令牌**：`--typeset-size / --typeset-leading / --typeset-flow / --typeset-font-body / --typeset-font-heading / --typeset-font-mono`；标题、列表缩进、块间距全部由前三者级联派生。
- **chart 令牌**：`chartConfig` 每项 `{ label, icon?, color | theme: { light, dark } }`；DOM 内用 `var(--color-<key>)` 引用，`ChartContainer` 必须带 `min-h-*`/`h-*`。

## 4. 组件语法

- **`data-slot`**：每个部件带 `data-slot="<component-part>"`（如 `card-header`、`dialog-content`、`sidebar-wrapper`、`tooltip-content`）。样式表用 `has-data-[slot=alert-action]` 等结构化选择器；测试与覆盖拿它当稳定锚点。
- **变体**：`cva` 定义 `variant`（default / outline / secondary / ghost / destructive / link）× `size`（xs / sm / default / lg / icon / icon-xs / icon-sm / icon-lg）；2026 起组件里的 base 类只是 `cn-button` 等占位，几何与颜色在 `.style-rhea .cn-button-size-default { @apply h-8 gap-1.5 px-3 … }` 这类 style CSS 里；组件同时输出 `data-variant`、`data-size`。按钮细节：`disabled:opacity-50`、`[&_svg:not([class*=size-])]:size-4`、`active:not-aria-[haspopup]:translate-y-px`（1px 按压位移，不缩放）。
- **三底层适配**：Radix 用 `asChild` + `Slot.Root`（迁移到 Base UI 时为 `asChild → render`）；Base UI 用 `render={<Button/>}` 与布尔型 `data-open / data-closed / data-checked / data-unchecked / data-starting-style / data-ending-style`；React Aria 用 `data-selected / data-focused / data-focus-visible / data-invalid`（样式表里是 `-aria` 后缀类）。
- **状态属性归一化**：共享 `shadcn/tailwind.css` 提供变体——`data-open` 同时匹配 `[data-state="open"]` 与 `[data-open]:not([data-open="false"])`；`data-closed`、`data-checked`、`data-unchecked`、`data-disabled`、`data-active` 同理；`data-selected` 匹配 `[data-selected="true"]`；`data-horizontal` / `data-vertical` 匹配 `[data-orientation]`。换底层不改样式。
- **复合组件树**（2026-04 composition 文档）：`Dialog > DialogTrigger / DialogContent > DialogHeader > DialogTitle + DialogDescription / DialogFooter`（`showCloseButton` 默认 true，关闭键带 `sr-only` 的 “Close”）；`Card > CardHeader[CardTitle, CardDescription, CardAction] + CardContent + CardFooter`；`FieldSet[FieldLegend] > FieldGroup > Field[FieldLabel → 控件 → FieldDescription → FieldError]`。
- **表单规则**：`Field` 渲染 `role="group"`；`data-invalid` 加在 `Field`（只负责样式），`aria-invalid` 加在控件（读屏）；`FieldError` 接 `errors` 数组或 Standard Schema（Zod / Valibot / ArkType）的 `issues`，多条渲染为列表；`orientation: vertical | horizontal | responsive`，`FieldGroup` 用 `@container/field-group` 容器查询切换。输入：`aria-invalid` → `ring-destructive/20` + `border-destructive` + `ring-3`。
- **列表规则**：`SidebarMenuButton` = cva(`variant: default | outline` × `size: default | sm | lg`) + `data-active` 着色 + `peer/menu-button` 供 badge/action 定位 + 折叠态 `group-data-[collapsible=icon]:size-8!`；菜单按钮 `h-8 text-sm rounded-xl duration-200`（Rhea）。表格行 `hover:bg-muted/50`、`data-[state=selected]:bg-muted`、行间 `border-b`。
- **弹层规则**：Portal + Overlay + Content；Rhea 统一 `duration-100`、`data-open:zoom-in-95 data-closed:zoom-out-95` + 淡入淡出；Dialog `max-w-[calc(100%-2rem)] sm:max-w-md p-6 gap-6 shadow-xl ring-1`；Drawer 嵌套时用 `--drawer-stacked-shadow`，`data-[swipe-direction=down]:data-nested-drawer-open` 才生效；Base UI 弹层打开时背景 inert。
- **导航块（Sidebar）**：常量 `SIDEBAR_WIDTH 16rem`、`MOBILE 18rem`、`ICON 3rem`；cookie `sidebar_state` 保留 7 天；快捷键 `cmd/ctrl+b`；`useIsMobile(768)`；`variant: sidebar | floating | inset`；`collapsible: offcanvas | icon | none`；Provider 注入 `--sidebar-width` / `--sidebar-width-icon`；移动端 `data-mobile="true"` 走 Sheet。`dashboard-01` 由 SidebarProvider + SidebarInset + SectionCards + ChartAreaInteractive + DataTable 组成。
- **图表块（Chart）**：`ChartContainer` 包 Recharts，`chartConfig` 提供 label/icon/color，`ChartTooltip` 的 `indicator: dot | line | dashed`，`ChartLegend`；建议开 `accessibilityLayer`（键盘 + 读屏）。

## 5. 动效规律

- **时长**：Rhea/Nova/Vega 弹层遮罩与内容 `duration-100`（100ms）；输入框/复选框 `transition-[color,box-shadow] duration-200`；侧栏菜单按钮 `transition-[width,height,padding] duration-200`；少量 `duration-300`。没有全局时长令牌，时长写在各 style 规则里。
- **曲线**：默认 Tailwind `ease-out` / `ease-in`；`tw-animate-css` 提供 `animate-in / animate-out / fade-in-0 / zoom-in-95`；手风琴用 `@keyframes accordion-down/up`，高度取 `--radix-accordion-content-height`（Radix）或 `--accordion-panel-height`（Base UI）。
- **可中断**：Base UI 用 CSS transition + `data-starting-style` / `data-ending-style` 天然可中断；Radix 用 `data-state` 翻转 + `Presence`（监听 `animationstart/animationend`，退出动画期间保留挂载，`animation-fill-mode: forwards` 防闪）。shadcn 自己不提供 JS 动画编排。
- **按压反馈**：`translate-y-px`（1px 位移）+ 颜色加深 `hover:bg-primary/80`；**不做 scale 缩放**（与 HeroUI 的 0.97 相反）。
- **减少动效**：vega / nova / rhea 三份 style CSS 均未检出 `motion-reduce` 或 `forced-colors` 规则；需调用方用 `motion-safe:` / `motion-reduce:` 或全局 `@media (prefers-reduced-motion: reduce)` 归零。三份 CSS 也都没有 `@media (hover: hover)` 包裹（Rhea 有 63 处 `hover:`），触屏上可能粘滞。
- **层级动效语言**：仅「淡入 + 95%→100% 缩放 + 1px 按压位移」，无弹簧、无惯性。

## 6. 信息密度与排版策略

- **默认偏紧**：Rhea style CSS 的文字类统计：`text-sm` 92 处、`text-xs` 28 处、`text-base` 10 处、`text-lg` 2 处 → 组件层以 14px 为主。
- **style 即密度档**（同一令牌、不同几何；Vega/Nova/Rhea 的按钮、圆角、焦点环已对源码，其余列与其余 style 为社区实测，随版本可能漂移）：

| style | 按钮高/水平内边距 | 正文 | 卡片内边距 | 圆角 | 焦点环 | 定位 |
| --- | --- | --- | --- | --- | --- | --- |
| Vega | 36 / 10px | 14 | 24 | `rounded-md` | 3px @50% | 经典（原 New York） |
| Nova | 32 / 10px | 14 | 16 | `rounded-lg` | 3px @50% | 默认，紧凑 |
| Rhea | 32 / 12px | 14 | 20 | `rounded-2xl`，上限 24px | 3px @30% | 紧凑版 Luma |
| Mira | 28 / 8px | 12 | 16 | `rounded-md` | 2px @30% | 最密 |
| Luma / Maia / Lyra / Sera | 36–40 | 12–14 | 24–32 | 4xl / 无 / 下划线 | 1–3px | 柔圆 / 锐利 / 编辑风 |

- **表格**：`text-sm`；表头 `h-10 px-2 font-medium`；单元 `p-2`；行 `border-b transition-colors`；无斑马纹。
- **数字对齐**：style CSS 中仅 1 处 `tabular-nums`（代码块），表格与数字列**没有**系统化等宽规则 → 顺码需自定为料号/数量/日期统一 `--font-mono` + `tabular-nums`。
- **typeset 节奏系统**：三变量控制全部垂直节奏；`:where()` + `components` 层零特异性 → 工具类直接覆盖；`not-typeset` / `data-not-typeset` 逃逸；不使用 `:last-child` / `:has()` / `:empty`，块间距走 `margin-block-start` → 追加内容不重排（streaming-stable）；默认不设 `max-width`（需自加 Measure）。
- **行高**：typeset 默认 1.75（chat 1.6、compact 1.6）；组件内由 `text-sm` 的默认行高（20px）承担，无单独行高令牌。

## 7. 可访问性

- **分工**：键盘、焦点、ARIA、读屏语义由底层原语（Radix / Base UI / React Aria）提供；shadcn 层只补：`sr-only` 的可访问名（图标按钮、Dialog 关闭键 “Close”）、`aria-invalid` 着色、`role="group"` 的 Field、Chart 的 `accessibilityLayer`。
- **焦点可见**：`focus-visible:ring-3`（3px）+ `ring-ring/30`（Rhea/Luma/Sera）或 `/50`（Vega/Nova）+ `focus-visible:border-ring`；Mira 为 2px@30%。ring 不占布局（box-shadow），无 offset。焦点环带 alpha，对比度不保证 3:1（靠 `border-ring` 补）。
- **错误**：控件 `aria-invalid` 驱动 `aria-invalid:ring-destructive/20` + `aria-invalid:border-destructive` + `ring-3`；`data-invalid` 只管样式，不能替代 `aria-invalid`。
- **弹层**：Dialog 打开时背景 inert（Base UI）；焦点陷阱与归还由原语负责；关闭键有文本。
- **RTL**：2026-01 起 `rtl: true` 在安装期把物理类改写成逻辑类（`left/right → start/end`、`ml/pr → ms/pe`、`text-left → text-start`、`slide-in-from-left → slide-in-from-start`），方向性图标加 `rtl:rotate-180`。
- **强制颜色**：style CSS 未检出 `forced-colors` 规则 → 需自补。
- **对比度**：默认 neutral 与 7 个 baseColor 用 OKLCH 生成，但 shadcn 不内置对比度校验脚本；焦点环 alpha 30–50% 是已知薄弱点。
- **目标尺寸**：默认 32px 档，无 44/48px 触控档；触屏产品需在 style 层自建 ≥44px 控件规格。

## 8. 反模式

- 把 style 当主题在运行时切换：`style` 初始化后不可改，换风格 = 重装组件或 `apply --preset`。
- 多主题（`[data-theme]`）场景用 `@theme inline`：值在构建期被固化，切换不生效（单 `.dark` 类例外，社区已踩坑）。
- 对单一底层硬编码 `data-[state=open]`：换 Base UI / React Aria 即失效；应使用 `data-open` / `data-closed` 归一化变体。
- 用 `<Button render={<a/>}>` 做链接（Base UI）：会被强加 `role="button"`；应用 `buttonVariants` + 普通 `<a>`。
- 变量二次包裹 `hsl(var(--x))`：Tailwind v4 的变量已是完整颜色值。
- 保留 `forwardRef` / `displayName` 旧写法；继续逐个安装 `@radix-ui/react-*`。
- 把 32px 控件当触控目标；把 `ring/30` 的 alpha 焦点环当唯一焦点指示。
- 用颜色单独表意（红字/红点）而不配图标与文案。
- 把 `data-slot` 当稳定 API 依赖（它是样式锚点，不是版本承诺）。
- 表单只写 `data-invalid` 忘了 `aria-invalid`。
- 期待 shadcn 自带 reduced-motion、forced-colors、z 标尺、等宽数字（它都不带）。

## 9. 工程代价与零依赖可借鉴性

- **所有权模型的代价**：没有 semver 升级，组件演进靠 `add --diff`（检查 registry 更新）与 `migrate radix | rtl | cn`；官方用 agent skill 做底层迁移（实测 60+ 组件、其中 36 个 Radix 组件约 25 分钟，每组件约 10k tokens，产物含 `.migration/` 报告与每组件一次提交）。
- **依赖栈**：React 19 + Tailwind v4 + `class-variance-authority` + `tailwind-merge` / `clsx` + `cn` 包 + 底层（`@base-ui/react` / `radix-ui` / `react-aria-components`）+ 生态（cmdk、recharts、lucide 等）。`shadcn/tailwind.css` 约 637 行，含状态变体、`no-scrollbar`、`scroll-fade-*`、`shimmer*`，可 `eject` 内联。Rhea 一份 style CSS 约 79.8KB（源文件字节）。
- **registry 的治理价值**：12 种 item 类型（base / block / component / font / lib / hook / ui / page / file / style / theme / item）；`registryDependencies` 支持裸名、`@namespace/name`、`owner/repo/name#tag`、URL、相对路径；target 支持 `~` 与 `@ui/` `@components/` `@lib/` `@hooks/` 前缀；私有源用 `headers: { Authorization: "Bearer ${REGISTRY_TOKEN}" }`，`${VAR:-default}` 展开，CLI 不打印凭证，schema 校验、不执行任意代码。
- **零依赖原生能直接搬的**：语义变量对命名法、7 档 radius 派生公式、`data-slot` 锚点、`data-open/data-closed` 归一化属性表、style 层 class（`.style-comfortable` / `.style-compact`）、typeset 三变量、Field 的 `data-invalid`/`aria-invalid` 分工、registry JSON → 本地生成脚本。
- **搬不动的**：cva（可用 30 行对象映射替代）、Tailwind `@theme inline`（构建期固化，顺码用运行时 CSS 变量）、React 组件树、Base UI / Radix 状态机、`asChild`（可用 `composeProps` 替代）。
- **结论**：shadcn 对顺码的价值是「协议与命名」，不是代码。一个 `tokens/spec.json → registry.json → make-*.mjs` 的本地链路即可复刻其治理收益，运行时成本为 0。

## 10. 审美取向与辨识度

- **底色**：中性灰（`oklch(L 0 0)` 零彩度）+ 单一 primary（浅色近黑 `0.205`、深色近白 `0.922`）+ 1px ring（`ring-foreground/5–10`）+ 轻阴影；大圆角（Rhea 上限 24px）与 32px 控件；留白中等偏紧。
- **谱系**：经典 Vega → 紧凑 Nova（默认）→ 柔圆 Maia → 锐利等宽 Lyra → 高密 Mira → macOS 柔圆 Luma → 编辑排版 Sera（衬线标题、全大写、下划线输入框）→ 紧凑 Luma Rhea。**结构相同、几何与密度不同**，这就是它的「风格即配置」。
- **辨识度来源**：不是某个视觉符号，而是「中性 + 1px 线 + 可预测的部件命名（`data-slot`）+ 可换风格」。2026 年风格下沉到 `.style-*` CSS 后，视觉辨识度进一步变成可替换的 preset 码（`/create?preset=…`）。
- **气质**：克制、工程化、可审计；适合作为顺码 3.0 的「结构参照系」，不适合照搬视觉（32px 控件与偏松的 1.75 行高都不适合强光车间单手操作）。

## 11. 对顺码 3.0 的可借鉴清单 Top 8

| # | 机制 / 取值 | 用法设想 | 风险 |
| --- | --- | --- | --- |
| 1 | 语义变量对 + 子作用域令牌（`sidebar-*` 8 个变量自成一套） | 在现有 7 角色之外加 `stage-*`（扫码舞台）、`dock-*`（导航条）、`list-*` 子主题，各含 `-foreground / -accent / -border / -ring`，切主题只改一处 | 变量数膨胀、漏配前景色 → 必须纳入 `audit-contrast.py` |
| 2 | 单 `--radius` 派生 7 档（0.6/0.8/1/1.4/1.8/2.2/2.6×）+ 上限 `min(4xl, 24px)` | 以 `--radius-base: 10px` 派生顺码的 4/6/8/12/20px 档，表面圆角由 `--radius-2xl` 封顶，避免越改越圆 | 状态条/数据标记必须保持 0px，派生链不能作用于它们 |
| 3 | `data-slot="<part>"` 部件锚点 | 原生 DOM 给每个部件挂 `data-slot="row-status"` / `data-slot="sheet-grip"`，CSS 与视觉测试用 `[data-slot=…]` 而非类名 | 属性膨胀；只用于部件级、不用于每个元素 |
| 4 | `data-open / data-closed` 归一化变体（同时匹配 `[data-state]` 与布尔 data 属性） | 顺码统一状态属性表：`data-state="open\|closed"`、`data-checked`、`data-active`、`data-invalid`，一个 `setState(el, key, val)` 助手集中写入；样式只写 `[data-open]` | 双写（属性 + 类）会漂移 → 只留属性一条路 |
| 5 | style 层与令牌层分离（`.style-*` + `cn-*` 类；Rhea 32 / 20 / 24 上限） | 3.0 的「舒适 / 紧凑」做成两个 style 容器类，只改容器内边距与组间距（16/12/8px），令牌与 48px 触控盒不动 | 密度档不能缩控件高度，否则在强光车间误触率上升 |
| 6 | Field 复合树：`data-invalid`（样式）+ `aria-invalid`（读屏）+ `role="group"` + `errors` 数组 | 表单/逐件确认面板照此分工：容器 `data-invalid` 画红边，控件 `aria-invalid`，错误列表紧贴控件；错误摘要仍按 GOV.UK 规则置顶并移焦点 | 只标 `data-invalid` 不标 `aria-invalid` 会读屏失声 |
| 7 | Sidebar 常量集中 + 状态持久化（16rem / 18rem / 3rem、cookie 7 天、`cmd/ctrl+b`、768px） | Dock 与底部面板的高度/宽度、返回栈、上次页签集中为常量并持久化到 `localStorage`；768px 作为手机/平板分界的唯一断点 | 手机单手场景不应引入侧栏；`cmd/ctrl+b` 对触屏无意义 |
| 8 | typeset 三变量（size 1em / leading 1.75 / flow 1.25em）+ `:where()` + `not-typeset` | 帮助块/向导文案用 `--prose-size/leading/flow` 三变量统一节奏，`:where()` 保证工具类可覆盖，`data-not-typeset` 让嵌入的扫码控件逃逸 | CJK 行高 1.75 偏松、15px 正文偏小 → 取 1.5–1.55 与顺码 15px |

## 2030–2040 演进预判

1. **设计系统变成「可注册、可验证的分发协议」**：组件、令牌、风格、字体都以 registry item 分发，支持任意 GitHub 仓库与私有源、动态搜索与 schema 校验，MCP / CLI 都能读取。依据：2026-06 GitHub registries、2026-08 私有 GitHub registries、2026-09 `cn` 包、registry validate/include。到 2030 年，设计系统的「安装」将与包管理解耦，变成带来源与版本的拉取 + 审计。
2. **行为底层商品化，状态属性成为跨库样式合同**：Base UI 成为默认、React Aria 加入、Radix 继续维护，三者共享 `data-open / data-closed / data-selected` 归一化变体。依据：2026-07 Base UI default、2026-07 React Aria、`shadcn/tailwind.css` 的 custom variants；社区还观察到 Vercel UI SDK 于 2026-11 进入 beta。到 2030–2040，竞争点从「行为实现」转向「状态语义与可访问性一致性」。
3. **风格与密度从令牌中分离成可替换的 style 层**：Luma / Sera / Rhea 在四个月内连续出现，每次都在改几何、间距与密度而非颜色；preset 码把整套设计系统编码为一串可解码配置。依据：2026-03 Luma、2026-04 Sera、2026-05 Rhea、2026-04 preset commands、CLI v4。趋势是「同一结构、多套密度/几何档」，为车间、办公、大屏等情境切换服务。
4. **Agent 成为组件治理的一等用户**：MCP（2025-04）、CLI 3.0（2025-08）、skills + `--diff` + 迁移 skill + `.migration/` 报告（2026-03、2026-07）构成闭环。依据：官方迁移实测 60+ 组件约 25 分钟、每组件约 10k tokens。到 2030 年，依赖升级将由 agent 以「逐组件提交 + 可回滚分支 + 行为差异报告」方式完成。
5. **排版节奏系统化与容器相对化**：typeset 以 `1em` 为基础、按容器查询在 <48rem 放大约 1.125×、追加内容不重排。依据：typeset（2026-07）、Field 的 `@container/field-group`、输入框 `text-base md:text-sm`。未来字阶不再是固定 rem 表，而是随容器、语言（CJK）与设备（强光/大屏）自适应的节奏函数。

## Sources

- https://ui.shadcn.com/docs/theming
- https://ui.shadcn.com/docs/components-json
- https://ui.shadcn.com/docs/tailwind-v4
- https://ui.shadcn.com/docs/registry
- https://ui.shadcn.com/docs/registry/registry-item-json
- https://ui.shadcn.com/docs/registry/namespace
- https://ui.shadcn.com/docs/changelog
- https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default
- https://ui.shadcn.com/docs/changelog/2026-07-react-aria
- https://ui.shadcn.com/docs/changelog/2026-03-cli-v4
- https://ui.shadcn.com/docs/changelog/2026-04-preset-commands
- https://ui.shadcn.com/docs/changelog/2026-04-component-composition
- https://ui.shadcn.com/docs/changelog/2026-03-luma
- https://ui.shadcn.com/docs/changelog/2026-04-sera
- https://ui.shadcn.com/docs/changelog/2026-05-rhea
- https://ui.shadcn.com/docs/changelog/2026-01-rtl
- https://ui.shadcn.com/docs/changelog/2026-02-radix-ui
- https://ui.shadcn.com/docs/changelog/2026-09-cn
- https://ui.shadcn.com/docs/components/sidebar
- https://ui.shadcn.com/docs/components/chart
- https://ui.shadcn.com/docs/components/base/button
- https://ui.shadcn.com/docs/components/base/field
- https://ui.shadcn.com/docs/components/typography
- https://ui.shadcn.com/docs/mcp
- https://ui.shadcn.com/blocks
- https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/bases/radix/ui/button.tsx
- https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/bases/base/ui/button.tsx
- https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/bases/aria/ui/button.tsx
- https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/bases/radix/ui/sidebar.tsx
- https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/styles/style-rhea.css
- https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/styles/style-nova.css
- https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/styles/style-vega.css
- https://github.com/shadcn-ui/ui/blob/main/packages/shadcn/src/tailwind.css
- https://github.com/shadcn-ui/ui/blob/main/apps/v4/hooks/use-mobile.ts
- https://github.com/shadcn-ui/ui/tree/main/apps/v4/content/docs/changelog
- https://base-ui.com/react/handbook/styling
- https://base-ui.com/react/overview/quick-start
