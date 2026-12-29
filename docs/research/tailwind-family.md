# Tailwind 生态设计体系横向档案

> 调研日期：2026-12-29 · 版本（npm registry 实测）：`tailwindcss` 4.3.5 · `@headlessui/react` 2.2.10 / `@headlessui/vue` 1.7.23 · `@nuxt/ui` 4.13.3 · `@park-ui/panda-preset` 0.43.1 · `open-props` 1.7.23 · `@picocss/pico` 2.1.1 · 旁证 `unocss` 66.15.0、`@ark-ui/react` 5.40.3
> 范围：以 Tailwind CSS v4 为轴，横向对比 Headless UI、Nuxt UI v4、Park UI、Open Props、Pico CSS 六套；UnoCSS 与 Ark UI 只作机制旁证。
> 一句话：**把设计决策前移到 CSS 令牌与状态属性，把行为交给无样式原语，把样式留给构建期生成的原子类/配方。**

## 1. 设计哲学与定位

全族一句话：令牌是唯一源（`@theme` / preset），行为以 `data-*` 状态暴露，样式只在构建期计算、运行期只剩 CSS 变量与静态类。

三条原则：

1. **令牌是唯一源**：`@theme` / Panda preset / CSS 变量定义一次，工具类、配方、主题都只是令牌的消费者；运行期改主题 = 改 CSS 变量，不是改类名。
2. **行为与样式分离**：Headless UI、Ark UI、Reka UI 提供可访问行为与键盘逻辑，状态通过 `data-*` / `aria-*` 暴露；样式系统只写状态选择器，不碰行为。
3. **构建期计算、运行期零开销**：原子类与配方在构建时生成静态 CSS；运行期没有 CSS-in-JS，只有 DOM 与变量。

| 体系 | 一句话定位 | 层 | 运行时 |
| --- | --- | --- | --- |
| Tailwind CSS v4 | 原子 CSS 引擎 + CSS-first 主题（`@theme` 直接写在 CSS 里） | 样式/令牌 | 无 |
| Headless UI | 无样式、可访问的交互原语；React v2.2 / Vue v1.7 | 行为 | React 18+ / Vue 3 |
| Nuxt UI v4 | Nuxt/Vue 的完整组件库（125+ 组件），建在 Tailwind v4 + Reka UI + Tailwind Variants 上 | 组件/主题 | Vue |
| Park UI | Ark UI + Panda CSS 的设计系统：语义令牌 + recipes + 条件 | 令牌/配方/行为 | 框架运行时 + 构建期 |
| Open Props | 无组件的 CSS 自定义属性库（500+ props，全量 4.0 kB brotli） | 令牌 | 零 |
| Pico CSS v2.1.1 | 类少（<10 个）、风格语义 HTML 的框架；149 个 CSS 变量、20 主题；官网声明已停止维护 | 样式 | 零 |
| UnoCSS（旁证） | 按需原子 CSS 引擎，功能全由 preset 提供（Wind4 / Icons / Attributify） | 样式引擎 | 可选 runtime |
| Ark UI（旁证） | 状态机驱动的无样式组件，`data-scope` / `data-part` / `data-state` | 行为 | 框架运行时 |

## 2. 度量体系

| 体系 | 基数与阶梯 | 其他数字 |
| --- | --- | --- |
| Tailwind v4 | `--spacing: 0.25rem`，任意整数 `calc(var(--spacing) * n)`（`w-17`、`pr-29`、`grid-cols-15` 动态可用） | 字号 12/14/16/18/20/24px 且每档绑定 `--text-*--line-height`；圆角 xs 2 / sm 4 / md 6 / lg 8 / xl 12 / 2xl 16 / 3xl 24 / 4xl 32px；断点 40/48/64/80/96rem；容器 16–80rem；阴影 2xs–2xl |
| Headless UI | 无度量 | 锚点只用 CSS 变量：`--anchor-gap`、`--anchor-offset`、`--anchor-padding`（外加匹配触发器的 `--button-width` / `--input-width`） |
| Nuxt UI v4 | `--ui-radius: 0.25rem` 派生全部圆角 | xs 0.5× / sm 1× / md 1.5× / lg 2× / xl 3× / 2xl 4× / 3xl 6×；额外断点 3xl 1920 / 4xl 2560 / 5xl 3840px；按钮尺寸靠 padding + 字号（xs `px-2 py-1 text-xs` → xl `px-3 py-2 text-base`） |
| Park UI | 间距 0.5–96（0.125rem 起、后接 0.25/0.5rem 步进） | 字号 2xs 8px → 9xl 128px；圆角 0/1/2/4/6/8/12/16/24px + full；断点 640/768/1024/1280/1536；时长 50–500ms 七档；阴影 xs–2xl 六档 |
| Open Props | `--size-1..15` = 0.25/0.5/1/1.25/1.5/1.75/2/3/4/5/7.5/10/15/20/30rem（另有 px 孪生与负值）；fluid 1–10 用 `max/min` 夹取 | 内容宽 20ch / 45ch / 60ch；断点 240/360/480/768/1024/1440/1920px；时长 0/80/120/180/260/320/420ms；阴影 1–6 |
| Pico CSS | `--pico-spacing: 1rem`、`--pico-border-radius: 0.25rem`、`--pico-transition: 0.2s ease-in-out` | 根字号随断点放大：100% → 106.25%（576）→ 112.5%（768）→ 118.75%（1024）→ 125%（1280）→ 131.25%（1536）；h1 2rem 到 h6 1.125rem |

要点：只有 Tailwind 提供「任意整数 × 一个基数」的连续刻度；其余要么是固定阶梯（Park / Open Props），要么把尺寸交给 padding（Nuxt UI）。

## 3. 令牌架构

**Tailwind CSS v4**：`@theme` 同时声明 CSS 变量并生成对应工具类（必须写在顶层，不能进选择器/媒体查询）：

```css
@import "tailwindcss";
@theme {
  --color-mint-500: oklch(0.72 0.11 178);
  --spacing: 0.25rem;
  --radius-box: 0.5rem;
  --ease-productive: cubic-bezier(0.2, 0, 0.38, 0.9);
}
```

- 命名空间（节选）：`--color-*`、`--font-*`、`--text-*`、`--font-weight-*`、`--tracking-*`、`--leading-*`、`--breakpoint-*`、`--container-*`、`--spacing-*`、`--radius-*`、`--shadow-*`、`--inset-shadow-*`、`--drop-shadow-*`、`--blur-*`、`--perspective-*`、`--aspect-*`、`--ease-*`、`--animate-*`。
- 默认色板 26 族 × 11 阶（50–950）+ black/white，全部 OKLCH：`blue-500: oklch(62.3% 0.214 259.815)`、`red-500: oklch(63.7% 0.237 25.331)`、`emerald-500: oklch(69.6% 0.17 162.48)`；透明度修饰 `bg-blue-500/50` 编译为 `color-mix(in oklab, var(--color-blue-500) 50%, transparent)`。
- 三个修饰：`@theme inline`（引用其它变量时直接把表达式内联进工具类，避免在父级解析拿到错值）、`@theme static`（未被使用的变量也输出）、`--*: initial` / `--color-*: initial`（清空默认值）。
- 普通 `:root` 变量不生成工具类；官方给的「运行时可换主题」写法是：`:root { --acme-canvas-color: … }`、`[data-theme="dark"] { --acme-canvas-color: … }`、`@theme inline { --color-canvas: var(--acme-canvas-color); }`。
- v4.2 新增 `mauve` / `olive` / `mist` / `taupe` 四套中性色板（共 26 族）与逻辑属性工具类（`pbs-*` / `mbs-*` / `inset-s-*` 等）。

**Nuxt UI v4**：语义变量 = 颜色阶的别名。`:root` 下 `--ui-primary: var(--ui-color-primary-500)`，`.dark` 下 `--ui-primary: var(--ui-color-primary-400)`；文字 6 级（dimmed / muted / toned / text / highlighted / inverted）、背景 5 级（bg / muted / elevated / accented / inverted）、边框 4 级（border / muted / accented / inverted），另有 `--ui-radius: 0.25rem`、`--ui-container`、`--ui-header-height`、`--ui-chart-1..6`。浅色 `--ui-text: neutral-700`、`--ui-text-highlighted: neutral-900`、`--ui-bg: white`、`--ui-bg-elevated: neutral-100`、`--ui-border: neutral-200`；深色对应 200 / white / neutral-900 / neutral-800 / neutral-800。语义别名在 `app.config.ts` 的 `ui.colors` 里映射（primary、secondary、success、info、warning、error、neutral，默认 green/blue/green/blue/yellow/red/slate）；自定义色必须给全 50–950。

**Park UI**：Radix 风格灰阶 1–12 → 语义三轴：`bg.{canvas,default,subtle,muted,emphasized,disabled}`、`fg.{default,muted,subtle,disabled,error}`、`border.{default,muted,subtle,disabled,outline,error}`，外加 `accent.{default,emphasized,fg,text,a2,a4}` 与 6 级 alpha 阴影（浅色 `0 1px 2px gray.a5, 0 0 0 1px gray.a7` 之类）；每个语义值带 `_light` / `_dark` 两套。条件系统把 `data-state="on|off"`、`data-current`、`data-collapsed`、`aria-invalid`、`data-today`、`data-state="under-value"` 映射为样式条件。

**Open Props**：124 个 `.min.css` 文件、出现 1001 个不同自定义属性名（官网称 500+ props）。颜色用 `--color-hue` 变量 + OKLCH 生成整条色阶：`--color-0: oklch(99% .03 var(--color-hue, 0))` … `--color-15`；阴影由 `--shadow-color`、`--shadow-strength` 参数化；另有 `@custom-media` 命名查询（`--motionOK`、`--forcedColors`、`--highContrast`、`--portrait`…）。

**Pico CSS**：`pico.min.css` 中 149 个 `--pico-*` 变量（`--pico-primary`、`--pico-spacing`、`--pico-border-radius`、`--pico-transition` 等）；`data-theme="light|dark"` 与 `prefers-color-scheme` 自动切换，20 个手工主题。

**Headless UI**：没有令牌，只有状态属性与锚点 CSS 变量；样式完全归使用者。

## 4. 组件语法

- **Tailwind v4**：HTML 上的原子类 + 变体。v4 新增 `data-*` 变体（`data-current:opacity-100`）、`in-*`（免 `group` 类）、`not-*`、`nth-*`、`starting:`（配 `transition-discrete` 实现 `@starting-style`）、`open:`（含 `:popover-open`）、`inert:`、`@container` + `@sm:` / `@max-md:`；v4.1 加 `details-content:`、`user-valid:` / `user-invalid:`、`pointer-fine:` / `pointer-coarse:`、`inverted-colors:`、`noscript:`；指令有 `@utility`、`@custom-variant`、`@source` / `@source inline(...)` / `@source not`。
- **Headless UI**：`<Dialog open onClose>` + `DialogPanel` / `DialogTitle` / `Description` / `CloseButton`；`Menu` / `MenuButton` / `MenuItems` / `MenuItem`；`Listbox`、`Combobox`、`Popover`、`Disclosure`、`Tabs`、`RadioGroup`、`Switch`、`Transition`、`Fieldset`、`Input`、`Button`。状态直接写在 DOM 上供 CSS 选择：实测 Menu 文档出现 `data-open`、`data-closed`、`data-focus`、`data-active`、`data-selected`、`data-disabled`；`Transition` 用 `data-enter` / `data-leave`。`anchor` 属性（如 `anchor="bottom start"`，或 `{ to, gap, offset, padding }`）自动 portal，并输出 `--anchor-gap` 等变量。Dialog 是受控组件：`open` + `onClose` 自己管理；**不是**原生 `<dialog>`。
- **Nuxt UI v4**：`<UButton color="primary" variant="solid" size="md" loading icon="i-lucide-search" />`；颜色 7 种（primary / secondary / success / info / warning / error / neutral）× 变体 6 种（solid / outline / soft / subtle / ghost / link）× 尺寸 5 种（xs–xl）。插槽 `base`、`label`、`leadingIcon`、`leadingAvatar`、`trailingIcon`；`ui` 属性按插槽覆盖；全局在 `app.config.ts` 的 `ui.button` 下配 `slots`、`variants`、`compoundVariants`、`defaultVariants`。变体实现靠 Tailwind Variants，行为靠 Reka UI，图标靠 Iconify（`i-lucide-*`）。
- **Park UI**：Ark UI 的 anatomy + Panda CSS recipe（`size`、`variant` 变体）；状态选择器走 `data-state` / `aria-invalid`（`conditions` 里 `hover` 仅在 `@media (hover: hover) and (pointer: fine)` 生效，`invalid: '&:is([aria-invalid])'`）；accent 调色通过 `colorPalette` 切换。
- **Open Props**：没有组件，只有变量；示例 `.card { border-radius: var(--radius-2); padding: var(--size-fluid-3); box-shadow: var(--shadow-2); }`，动效用 `@media (--motionOK) { animation: var(--animation-fade-in); }`。
- **Pico CSS**：直接给语义标签上样式（`<form>`、`<input>`、`<button>`、`<table>`、`<dialog>`、`<details>`），全局类 <10 个；有 class-less 版本；`role="button"`、`aria-current`、`data-theme` 是主要钩子；官网列 30+ 模块化组件。
- **旁证**：UnoCSS 66.15.0 提供 `presetWind4`、`presetIcons`（纯 CSS 图标）、`presetAttributify`、Variant Groups、`@unocss/runtime` CDN；Ark UI 5.40.3 用 `data-scope` / `data-part` / `data-state` 三属性暴露状态机。

## 5. 动效规律

| 体系 | 关键取值 |
| --- | --- |
| Tailwind v4 默认 | `--ease-in` `(0.4,0,1,1)`、`--ease-out` `(0,0,0.2,1)`、`--ease-in-out` `(0.4,0,0.2,1)`；`spin 1s linear`、`ping 1s (0,0,.2,1)`、`pulse 2s (.4,0,.6,1)`、`bounce 1s`；`@keyframes` 可写在 `@theme` 的 `--animate-*` 块内 |
| Headless UI | `Transition` 通过 `data-enter` / `data-leave` 交给 CSS 过渡；文档示例 `duration-200`；无内置时长令牌 |
| Nuxt UI v4 | 进出场用 `--ease-out`，不确定态加载用 `--ease-in-out`；`prefers-reduced-motion` 下遮罩原地淡入，位移动画禁用 |
| Park UI | 时长：fastest 50 / faster 100 / fast 150 / normal 200 / slow 300 / slower 400 / slowest 500ms；easing：default `(0.2,0,0,1)`、emphasized-in `(0.05,0.7,0.1,1)`、emphasized-out `(0.3,0,0.8,0.15)`、pulse `(0.4,0,0.6,1)`；动画：backdrop 250/200、dialog 400/200、drawer 400/200、fade-in 400、collapse 250/200、skeleton 2s、spin 1s |
| Open Props | `--duration-instant: 0ms`、quick-1 80、quick-2 120、moderate-1 180、moderate-2 260、gentle-1 320、gentle-2 420ms，另有按元素尺寸估算的 `--duration-calculated`；easing 分 ease / in / out / in-out 各 5 档 + elastic 5 档；以 `@media (--motionOK)` 门控 |
| Pico CSS | `--pico-transition: 0.2s ease-in-out`；没有按组件分级的动效令牌 |

## 6. 信息密度与排版策略

- Tailwind：唯一提供连续密度刻度的体系——任意整数 × `--spacing`，动态值免配置；字号与行高成对（`--text-sm: 0.875rem` + `--text-sm--line-height: calc(1.25/0.875)`）；`tabular-nums` 工具类可用。
- Nuxt UI：按钮/控件尺寸靠 padding 与字号（xs–xl 五档），基础字号 `text-sm`；无 density 档位；`--ui-container` 控制内容宽。
- Park UI：`textStyles` xs–7xl 固定行高；间距到 96（24rem）；无 density 档位。
- Open Props：行宽用 `ch` 表达（`--size-content-1/2/3` = 20ch / 45ch / 60ch），fluid 尺寸用 `max(下限, min(视口比例, 上限))`；无组件，密度完全自定。
- Pico：根字号随断点放大（见 §2），正文与间距同比例放大；无 density 档位。
- Headless UI：不涉及。

结论：六套里没有任何一套提供「密度模式」；只有 Tailwind 的 `--spacing` 乘数能让密度成为变量。顺码 2.0 的 `data-density="comfortable|compact"` 是差异化能力，3.0 应保留并只改容器间距、不动 48px 目标。

## 7. 可访问性

- **Headless UI**：WAI-ARIA 行为（焦点陷阱、Esc 关闭、方向键、typeahead、滚动锁、`aria-*` 同步）；状态用 `data-*` 暴露给样式；Dialog 自己实现焦点管理而不用原生 `<dialog>`；锚点定位由 JS 计算，不是 CSS anchor positioning。
- **Tailwind v4**：`motion-safe:` / `motion-reduce:`、`contrast-more:` / `contrast-less:`、`forced-colors:`、`pointer-coarse:` / `pointer-fine:`、`user-valid:` / `user-invalid:`、`inert:`、`starting:` 等变体把可访问性偏好变成可写条件；v4.1 起建议用它写 `forced-colors:` 与 `pointer-coarse:` 分支。
- **Nuxt UI / Reka UI**：组件自带焦点管理与 `focus-visible` 轮廓；`prefers-reduced-motion` 下遮罩原地淡入、位移动画禁用；加载态按钮 `loading-auto` 期间自动禁用。
- **Park UI / Ark UI**：Zag 状态机负责键盘与焦点；`aria-invalid` 是一等条件；`hover` 条件限定在 `(hover: hover) and (pointer: fine)`，避免触屏粘滞。
- **Open Props**：把可访问性媒体查询做成命名变量（`--motionOK/--motionNotOK`、`--opacityOK/--opacityNotOK`、`--highContrast/--lowContrast`、`--forcedColors`、`--invertedColors`、`--OSdark/--OSlight`、`--portrait/--landscape`、`--HDcolor`），用不用由使用者决定。
- **Pico CSS**：语义 HTML 优先、自动深浅色；文档未见 forced-colors 专门规则，属于「靠浏览器默认」的路线。

## 8. 反模式

1. **只写工具类、不立语义令牌**：换主题要全局替换类名，组件无法独立演化；`@theme` 只是命名空间，语义角色（surface / primary / on-*）仍要自己定义。
2. **在零依赖原生项目里为 Headless UI / Ark UI / Reka UI 引入 React/Vue 运行时**：违背约束。正确姿势是提取其状态属性协议、焦点回收、键盘表，手写小状态机。
3. **`@theme inline` 与普通 `@theme` 混用**：`--font-sans: var(--font-inter)` 不在 inline 块里时会在父级解析，拿到错值（官方文档专门示例）。
4. **把 `@theme` 写进媒体查询或选择器**：必须顶层；按主题变化的变量放 `:root` / `.dark` / `[data-theme]`，再用 `@theme inline` 映射。
5. **把 `@custom-media`（Open Props 命名查询）直接搬进零构建原生 CSS**：它不是可用的原生特性，需要构建期展开；零构建应写完整 `@media (prefers-reduced-motion: reduce)`。
6. **用 Pico 做高密度工业界面**：classless 语义优先，表格与表单无法精细控制；且官网已声明停止维护（2026），只能当机制参考。
7. **用 `--ui-radius` 派生全站圆角**：Nuxt UI 文档明确 `--ui-radius` 同时影响 `rounded-xs` 到 `rounded-3xl` 与第三方标记，改一个值全局变；品牌圆角应只作用于自有组件。
8. **`data-*` 属性驱动样式却频繁整行重写**：长列表里反复改属性会触发大量样式失效；只在状态转变时改一个属性，必要时用 rAF 合批。
9. **把 26 族 × 11 阶的默认色板直接当语义色用**：换肤要全局替换类名，且没有 `on-*` 配对保证对比度。
10. **为了「免费组件」引入整套框架（Nuxt UI / Park UI / Ark UI）**：构建与运行时成本远超收益；它们的价值在机制不在代码。

## 9. 工程代价

| 体系 | 版本 | 构建 | 运行时 | 关键数字 | 零依赖可移植性 |
| --- | --- | --- | --- | --- | --- |
| Tailwind CSS v4 | 4.3.5（v4.0 2025-01-22；v4.1 2025-04-03） | Node / Vite / PostCSS / CLI | 无 | v4.0 全量构建 378ms → 100ms（约 3.8×）、增量 44ms → 5ms、无新 CSS 增量 35ms → 192µs（>100×，官方口径「全量 5×、增量 100×」）；浏览器底线 Chrome 111 / Safari 16.4 / Firefox 128 | 令牌命名与 CSS 变量可借；构建链不可 |
| Headless UI | React 2.2.10；Vue 1.7.23 | 无 | React 18+ / Vue 3 | 无样式、无体积门槛数据；v2 仅 React，Vue 仍 v1 | 只借 data-* 协议与键盘/焦点规则 |
| Nuxt UI v4 | 4.13.3 | Nuxt/Vue + Tailwind v4 | Vue | 125+ 组件；建立在 Reka UI + Tailwind Variants 上 | 只借 CSS 变量命名与色阶对调 |
| Park UI | preset 0.43.1 | Panda CSS | Ark UI（框架） | 依赖 `@ark-ui/anatomy` 3.5.0、`effect` 3.10.15，peer `@pandacss/dev` >0.22 | 只借语义三轴与条件命名 |
| Open Props | 1.7.23 | 无（CDN / npm） | 零 | 全量 4.0 kB min+brotli，normalize 1.3 kB；包内 124 个 `.min.css` | 最贴近零依赖，可直接拷变量 |
| Pico CSS | 2.1.1 | 无 | 零 | `pico.min.css` 83,319 B；149 个 `--pico-*` 变量；20 主题；30+ 组件；官网声明停止维护 | 只借单变量节律，不引依赖 |
| UnoCSS（旁证） | 66.15.0 | 可选（CDN runtime） | 可选 | 约 6 kB min+brotli；声称比 Windi CSS / Tailwind JIT 快 5× | 旁证 |

## 10. 审美取向与辨识度

- **Tailwind v4**：默认无风格（只有 Preflight 重置）；辨识度来自 OKLCH 高饱和默认色板与紧密的字阶—行高配对。
- **Headless UI**：零视觉身份，纯行为。
- **Nuxt UI v4**：SaaS 清爽风——`rounded-md`、6 种变体（solid / outline / soft / subtle / ghost / link）、默认 primary 绿 + secondary 蓝；辨识度高，但可换色。
- **Park UI**：冷静的中性灰 + accent 调色板，1px 环形描边式阴影（`0 0 0 1px gray.a7` + 低透明投影）、6 级阴影；Radix 系审美。
- **Open Props**：sub-atomic、无观点；几何尺寸阶 + hue 变量 OKLCH 色阶是它的签名。
- **Pico CSS**：类少、响应式字号、20 个手工主题的「极简语义 HTML」审美。
- **UnoCSS**：引擎，无视觉。
- 对顺码：只借中立令牌层与语义命名；六套的皮肤一律不借。顺码的辨识度应来自「准线」网格、等宽数字与四重编码，而不是别人的圆角与阴影。

## 11. 对顺码的可借鉴清单 Top 8

| # | 体系 | 机制 / 取值 | 用法设想 | 风险 |
| --- | --- | --- | --- | --- |
| 1 | Tailwind v4 | `@theme` 命名空间 + 单一 `--spacing: 0.25rem`（任意整数动态生成） | `tokens/spec.json` 采用同构命名空间（`--color-*`、`--spacing`、`--text-*`、`--radius-*`、`--shadow-*`、`--ease-*`、`--animate-*`）；生成器同时出变量与所需工具类 | 零构建项目没有 JIT，需由脚本同时产出 CSS 变量与手写小工具集；命名空间别混入非令牌值 |
| 2 | Tailwind v4 | OKLCH 色板 + `color-mix(in oklab, …)` 透明度 + `@theme inline` 语义映射（`--acme-canvas-color` 分主题 → `--color-canvas`） | 3.0 分两层：原始色阶（`--pf-blue-500`）→ 语义角色（`--color-primary`），`[data-theme]` 只重绑语义层；hover/disabled 用 `color-mix` 从角色色派生 | `inline` 的解析位置容易踩坑；`color-mix` 结果也必须进对比度审计 |
| 3 | Nuxt UI v4 | 逐模式色阶对调（浅色 primary-500 / 深色 primary-400；文字 700→200；背景 white→neutral-900）+ `--ui-radius: 0.25rem` 派生 0.5/1/1.5/2/3/4/6× 圆角 | 生成器按明暗自动选 500/400 并抬升对比；圆角从一个 `--radius-base` 派生（6/8/12/20px 用 1.5/2/3/5×） | 换色阶后 8 套主题全部要重跑对比度审计；圆角派生别外溢到第三方 DOM |
| 4 | Nuxt UI + Park UI | 语义三轴：表面（canvas/default/subtle/muted/emphasized/disabled）× 文字（default/muted/subtle/disabled/error）× 边框（default/muted/subtle/disabled/outline/error） | 3.0 把 7 角色扩成 3 轴约 17 个语义令牌，组件只引用轴名；新旧名做映射表 | 令牌数从 7 涨到约 17，需保持 `audit-contrast.py` 的 20 组配对不丢；别造两套近义名 |
| 5 | Headless UI | 状态属性协议：`data-open` / `data-closed` / `data-focus` / `data-active` / `data-selected` / `data-checked` / `data-disabled`，`Transition` 用 `data-enter` / `data-leave`；锚点变量 `--anchor-gap/offset/padding` | 列表行加 `data-state="idle / scanning / ok / error"`，面板加 `data-open/closed`，CSS 只写 `[data-state=…]`；JS 只切一个属性，不碰 class | 长列表批量改属性会触发样式失效，需 rAF 合批；状态词表要小且固定；Headless UI 的锚点仍是 JS 计算 |
| 6 | Park UI / Ark UI | 条件命名：`data-state="on / off"`、`data-current`、`data-collapsed`、`aria-invalid`、`data-state="under-value"`；Ark 的 `data-scope` / `data-part` / `data-state` | 定一份顺码状态属性规范（state / current / invalid / collapsed），与 `aria-*` 一一对应，写进组件矩阵；CSS 选择器与测试共用同一词表 | 不要 aria 与 data 双写却不一致；`aria-invalid` 必须保留给读屏，data 属性只做样式钩子 |
| 7 | Open Props | 语义时长（instant 0 / quick 80/120 / moderate 180/260 / gentle 320/420ms）+ 命名 a11y 媒体查询 + 内容宽 20/45/60ch | 3.0 动效令牌改用语义名（press/state/geometry/sheet）并映射到 90/150/240/280ms；正文行宽用 ch 限制（≤40 汉字）；媒体查询全部内联书写 | `@custom-media` 不是原生特性，不能直接用于零构建；时长命名与现有 90/150/240/280ms 要有一张对照表 |
| 8 | Tailwind v4.1 | 变体 `pointer-coarse:` / `pointer-fine:`、`user-invalid:`、`details-content:`、`starting:` + `transition-discrete` | 用 `@media (pointer: coarse)` 保证 48px 目标、`@media (hover: hover)` 才启用悬停；表单校验态只在 `user-invalid` 后出现；面板进场用 `@starting-style` | 这些是 CSS 原生能力不是 Tailwind 专利，零构建可直接写媒体查询；`@starting-style` 需较新 Chromium，保留无动画回退 |

## 12. 2030–2040 演进预判

1. **原生 CSS 继续吸收原子框架的能力，框架退居「令牌与裁剪」**：容器查询、`@starting-style`、anchor positioning、`field-sizing`、逻辑属性、`details-content`、`user-invalid`、`pointer-coarse` 都已是 CSS 标准，Tailwind v4 直接建在原生 cascade layers、`@property`、`color-mix()` 上。依据：v4.0 发布说明的现代 CSS 基础；v4.1 新增变体清单；v4.2 新增逻辑属性工具类；MICL 用 typed `attr()`、anchor positioning 实现零 JS 组件。
2. **状态属性协议标准化：`data-*` + `aria-*` 成为跨库通用接口**：行为库（Headless UI、Ark UI、Reka UI）只负责状态机与可访问性，样式层只认属性；框架绑定会被剥离成「规范 + 可移植状态机」。依据：Headless UI 的 `data-*` 属性；Ark UI 的 `data-scope/part/state`；Park UI 的 conditions 直接以这些属性做条件；Nuxt UI 建在 Reka UI 上。
3. **令牌管线走向「单源多出」**：一份令牌图同时产出 CSS 变量、类型、文档、Figma、对比度审计与工具类。依据：Tailwind `@theme` 同时生成变量与工具类；Panda preset（Park UI）生成 recipes 与语义令牌；Nuxt UI 用 `app.config.ts` 映射语义色；顺码的 `spec.json → tokens.css/tokens.js + audit-contrast.py` 已具雏形。
4. **设计系统交付「机器可读 + 可拷贝所有权」**：文档以 `llms.txt` / skill / MCP 形式供代理消费，组件源码复制进项目而非运行时依赖；主题构建器导出可粘贴的变量块。依据：daisyUI 提供 `llms.txt`、MCP/skill 与主题生成器；Tailwind 文档有 agent 友好的完整参考；shadcn 式「拷贝即拥有」已成主流分发方式。
5. **可访问性偏好升为一等主题维度，并在构建期被校验**：reduced-motion、forced-colors、prefers-contrast、pointer coarse、reduced-transparency 都成为令牌/变体条件，审计脚本直接报错。依据：Open Props 的命名媒体查询；Tailwind 的 `motion-reduce:` / `contrast-more:` / `forced-colors:` / `pointer-coarse:` 变体；Nuxt UI 的 reduced-motion 处理；Park UI 的 `aria-invalid` 条件。

## Sources

- Tailwind CSS 主题变量（`@theme`、命名空间、`@theme inline/static`）：https://tailwindcss.com/docs/theme
- Tailwind CSS 颜色（OKLCH 色阶、透明度修饰、`--color-*`）：https://tailwindcss.com/docs/colors
- Tailwind CSS v4.0 发布（2025-01-22；构建速度、CSS-first、容器查询、`@starting-style`）：https://tailwindcss.com/blog/tailwindcss-v4
- Tailwind CSS v4.1 发布（2025-04-03；text-shadow、mask、`details-content`、`user-invalid`、`pointer-coarse`）：https://tailwindcss.com/blog/tailwindcss-v4-1
- Tailwind CSS 变更新增（v4.2 色板与逻辑属性，CHANGELOG）：https://github.com/tailwindlabs/tailwindcss/blob/main/CHANGELOG.md
- Tailwind CSS 浏览器兼容：https://tailwindcss.com/docs/compatibility
- Headless UI Dialog：https://headlessui.com/react/dialog
- Headless UI Menu（data-*、anchor 变量）：https://headlessui.com/react/menu
- Headless UI 仓库：https://github.com/tailwindlabs/headlessui
- Nuxt UI 主题（语义色别名、断点、动效）：https://ui.nuxt.com/docs/getting-started/theme
- Nuxt UI CSS 变量（浅/深色定义、`--ui-radius` 派生）：https://ui.nuxt.com/docs/getting-started/theme/css-variables
- Nuxt UI Button（颜色/变体/尺寸/插槽）：https://ui.nuxt.com/docs/components/button
- Nuxt UI 官网（125+ 组件、Reka UI、Tailwind Variants）：https://ui.nuxt.com/
- Park UI 仓库：https://github.com/cschroeter/park-ui
- Park UI Panda preset（语义令牌与条件，0.43.1 实包）：https://www.npmjs.com/package/@park-ui/panda-preset
- Open Props 官网（500+ props、4.0 kB、命名媒体查询）：https://open-props.style/
- Open Props 仓库：https://github.com/argyleink/open-props
- Pico CSS 官网（v2.1.1、130+ 变量、20 主题、停止维护声明）：https://picocss.com/
- Pico CSS 文档：https://picocss.com/docs
- UnoCSS 官网（preset、~6 kB）：https://unocss.dev/
- Ark UI：https://ark-ui.com/
