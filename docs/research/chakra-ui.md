# Chakra UI v3 设计体系档案

> 调研日期：2026-12-29｜主基线：`@chakra-ui/react` **3.38.0**（2026-11-03，当前 latest）｜底层：Ark UI 5.40.0、Zag.js 状态机、Emotion 运行时
> 范围：`@chakra-ui/react` 核心组件 / system / recipes / CLI snippets；不含 Chakra Pro。
> 取值口径：除引用文档外，均从 npm 3.38.0 包的 `dist/esm/theme` 与 `dist/esm/preset-base.js` 逐项核对；源码链接见末尾。

**版本边界（2025–2027）**
- v3.0.0：2024-10-22；v3.30.0：2025-11-22（所有色板新增 `border` 语义 token）；v3.38.0：2026-11-03（新增 `Command` 命令面板、`KbdGroup`、Combobox `loading`→`aria-busy`）。
- v3.38.0 的 `dependencies` 明确锁定 `@ark-ui/react: 5.40.0`、Emotion 系列、`@pandacss/is-valid-prop`；运行时仍是 React + Emotion，不是零运行时。
- 安装文档写明长期方向：**“zero-runtime styling model inspired by Panda CSS, rolled out in phases”**；独立包 `@chakra-ui/panda-preset` 已存在。以下把这一点作为 2030 预判依据，而不当作 v3.38 现状。
- Ark UI 已有 6.0 pre-release（`6.0.0-next.1`）；其迁移资料显示 `data-scope` + `data-part` 正被合并为 `data-popover-trigger` 这类单属性。**不要把 Ark 的 data 属性当稳定公共 CSS API。**

## 1. 设计哲学与定位

**一句话**：Chakra v3 是“**行为交给 Ark UI 状态机、样式写成 Panda 式配方、运行时由 Emotion 输出**”的 React 组件系统——用三层令牌与 `colorPalette` 语义契约，把可访问性、主题化和组件变体统一成可组合的配置。

3 条原则：
1. **行为与样式彻底分层**：Ark UI（Zag.js 有限状态机）产出角色、键盘、焦点管理与 `data-scope/data-part/data-state`；Chakra 的 recipe 只按 anatomy 的 slot 挂样式，不重写交互逻辑。
2. **语义先于颜色**：`tokens`（原始值）→ `semanticTokens`（`_light/_dark` 条件值）→ `colorPalette` 的 8 个语义角色（`solid/contrast/fg/subtle/muted/emphasized/focusRing/border`）；组件只引用角色，不引用 `red.600`。
3. **源码所有权开放**：`npx @chakra-ui/cli snippet add` 把 Provider、Toaster、Dialog、Field 等“预设组合”直接生成为项目内源码（`components/ui/`），可改可读；主题与配方通过 `createSystem` / `defineRecipe` 覆盖，`eject` 可接管默认主题。

配置链固定为 `defineConfig → createSystem → ChakraProvider value={system}`；引擎 API 与 Panda CSS 同构（`css/cva/sva/token/breakpoints`），为未来去运行时留出迁移面。

## 2. 度量体系

| 类别 | 3.38.0 默认精确取值（根字号 16px） | 说明 |
|---|---|---|
| 间距 `spacing` | 基本单位 `1 = 0.25rem = 4px`；含半步：`0.5 2`、`1 4`、`1.5 6`、`2 8`、`2.5 10`、`3 12`、`3.5 14`、`4 16`、`4.5 18`、`5 20`、`6 24`、`7 28`、`8 32`、`9 36`、`10 40`、`11 44`、`12 48`、`14 56`、`16 64`、`20 80`、`24 96`、`28 112`、`32 128`、`36 144`、`40 160`、`44 176`、`48 192`、`52 208`、`56 224`、`60 240`、`64 256`、`72 288`、`80 320`、`96 384` px | 4px 基准但允许 2px 半步；`sizes` 同时合并了 spacing、分数（1/2、1/3…）与命名尺寸 |
| 圆角 `radii` | `none 0`、`2xs 1`、`xs 2`、`sm 4`、`md 6`、`lg 8`、`xl 12`、`2xl 16`、`3xl 24`、`4xl 32`、`full 9999` px | 语义圆角：`l1=radii.xs(2)`、`l2=radii.sm(4)`、`l3=radii.md(6)`；Button/Input 默认 `l2`=4px |
| 字号 `fontSizes` | `2xs 10`、`xs 12`、`sm 14`、`md 16`、`lg 18`、`xl 20`、`2xl 24`、`3xl 30`、`4xl 36`、`5xl 48`、`6xl 60`、`7xl 72`、`8xl 96`、`9xl 128` px | 比 Mantine 多 `2xs` 与 24px 以上展示档 |
| 文本样式 `textStyles` | `2xs 10/12`、`xs 12/16`、`sm 14/20`、`md 16/24`、`lg 18/28`、`xl 20/30`、`2xl 24/32`、`3xl 30/38`、`4xl 36/44`、`5xl 48/60`、`6xl 60/72`、`7xl 72/92` px（字号/行高）；4xl 起字距 −0.025em；`label` = 14/20 + 500 | 行高是显式 rem，而不是无单位倍数；正文全局 `html line-height:1.5` |
| 字重 `fontWeights` | 100/200/300/400/500/600/700/800/900；常用 `normal 400`、`medium 500`、`semibold 600`、`bold 700` | 比 Mantine 多 500，适合工业界面“略强调但不加粗” |
| 行高 `lineHeights` | `shorter 1.25`、`short 1.375`、`moderate 1.5`、`tall 1.625`、`taller 2` | 与 textStyles 的固定 rem 并存，需统一口径 |
| 字体 | `heading`/`body` = `Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, ...`；`mono` = `SFMono-Regular, Menlo, Monaco, Consolas, ...` | Inter 需自行加载；未加载时回退系统；CJK 无专门指定 |
| 阴影 `shadows` | `xs` light `0 1px 2px gray.900/10, 0 0 1px gray.900/20`；`sm` 2/4、`md` 4/8、`lg` 8/16、`xl` 16/24 同构；`2xl` `0 24px 40px gray.900/16 + 0 0 1px /30`；另 `inner`、`inset` | dark 自动换 `black/64` + `gray.300/30`（或 inset）；语义阴影随明暗切换 |
| z-index | `hide -1`、`base 0`、`docked 10`、`dropdown 1000`、`sticky 1100`、`banner 1200`、`overlay 1300`、`modal 1400`、`popover 1500`、`skipNav 1600`、`toast 1700`、`tooltip 1800`、`max 2147483647` | 与 Mantine 的 100–9999 完全不同的阶梯；Dialog 实际取 `popover`=1500 并叠加 `--layer-index` |
| 断点 | `sm 480`、`md 768`、`lg 1024`、`xl 1280`、`2xl 1536` px | 直接用 px，不受用户根字号影响；与 Mantine 的 em 断点相反 |
| 宽度 `sizes` | `3xs 224`、`2xs 256`、`xs 320`、`sm 384`、`md 448`、`lg 512`、`xl 576`、`2xl 672`、`3xl 768`、`4xl 896`、`5xl 1024`、`6xl 1152`、`7xl 1280`、`8xl 1440`；另有 `prose 60ch`、`full`、`dvh/svh/lvh`、`dvw/svw/lvw` | Dialog 的 `maxW` 直接用这些档：xs→384、sm→448、md→512、lg→672、xl→896 |
| Button 高度/内边距 | `2xs 24`、`xs 32`、`sm 36`、`md 40`、`lg 44`、`xl 48`、`2xl 64` px；`px` 8/10/14/16/20/20/28；图标 14/16/16/20/20/20/24 | **默认 `md`=40px**，`variant=solid`；行高 1.2、字重 500、圆角 l2=4px |
| Input/Select 高度 | `2xs 28`、`xs 32`、`sm 36`、`md 40`、`lg 44`、`xl 48`、`2xl 64` px；`px` 8/8/10/12/16/18/20 | 默认 `md`=40、`variant=outline`；圆角 l2=4px；invalid 时聚焦环与边框变 `border.error` |
| Switch 尺寸 | `xs 24×12`、`sm 32×16`、`md 40×20`、`lg 48×24` px | 控件高度仅 12–24px，靠整行 label 扩大热区；默认 md |
| Dialog | 默认 `size=md`（maxW 512）、`placement=top`（上边距 4rem=64px）、`scrollBehavior=outside`、`motionPreset=scale`；内容圆角 l3=6px、阴影 `lg`、`textStyle=sm`；backdrop `blackAlpha.500`≈rgba(0,0,0,.36)；`scrollBehavior=inside` 时 maxH=`calc(100% - 7.5rem)`=120px | header/body/footer padding 由 6/2/4 等 spacing 组合；z-index 取 popover=1500 + layer |
| 时长 `durations` | `fastest 50`、`faster 100`、`fast 150`、`moderate 200`、`slow 300`、`slower 400`、`slowest 500` ms | 仅 7 档；没有“instant=0”令牌（组件可写 0s） |
| 缓动 `easings` | `ease-in cubic-bezier(.42,0,1,1)`、`ease-out (0,0,.58,1)`、`ease-in-out (.42,0,.58,1)`、`ease-in-smooth (.32,.72,0,1)` | 通用过渡工具默认 `cubic-bezier(.4,0,.2,1)` + 150ms |
| 模糊 `blurs` | `sm 4`、`md 8`、`lg 12`、`xl 16`、`2xl 24`、`3xl 40`、`4xl 64` px | 用于 backdrop/浮层；工业强光慎用 |
| 触控目标 | **无 44×44 下限**；默认 Button/Input md=40、lg=44、xl=48、2xl=64；最小 2xs=24（恰好等于 WCAG 2.2 AA 最小 24px） | 典型桌面优先；手套/强光工位应禁用 ≤40px 档 |

## 3. 令牌架构

**三层结构与创建方式**：
```ts
const config = defineConfig({
  globalCss: { html: { colorPalette: "blue" } },   // 全局主色板，默认 gray
  theme: { tokens: { colors: {...} }, semanticTokens: { colors: {...} },
           recipes: { button: buttonRecipe }, slotRecipes: { table: tableRecipe } },
});
const system = createSystem(defaultConfig, config); // <ChakraProvider value={system}>
```
- `defaultConfig` = `defaultBaseConfig`（conditions、utilities、CSS 属性映射）+ `defaultThemeConfig`（`preflight:true`，breaks/keyframes/tokens/semanticTokens/recipes/slotRecipes/textStyles/layerStyles/animationStyles）。`cssVarsPrefix='chakra'`；`cssVarsRoot=':where(html, .chakra-theme)'`。
- 配置项：`globalCss`、`conditions`、`strictTokens`、`preflight`、`cssVarsRoot`、`cssVarsPrefix`。`strictTokens:true` 会在 TS 层拒绝 `color="#4f343e"` 这类裸值，只允许令牌。
- 引擎返回 `token()/token.var()`、`tokens.getVar()`、`tokens.expandReferenceInValue()`、`css()`、`cva()`、`sva()`、`breakpoints`、`isValidProperty` 等；`system` 本身是框架无关 JS 对象。

**原始 tokens（`tokens`）**：
- 颜色：10 个调色板 `gray、red、orange、yellow、green、teal、blue、cyan、purple、pink`，每个 **50–950 共 11 阶**；另有 `black #09090B`、`white #FFFFFF`、`transparent`、`current`、`whiteAlpha`/`blackAlpha`（50–950）。
- `gray` = `50 #fafafa、100 #f4f4f5、200 #e4e4e7、300 #d4d4d8、400 #a1a1aa、500 #71717a、600 #52525b、700 #3f3f46、800 #27272a、900 #18181b、950 #111111`；`red.500 #ef4444、red.600 #dc2626`；`yellow.300 #fde047、yellow.500 #eab308`。
- 其他类别：spacing（见上）、radii、fontSizes、fontWeights、lineHeights、letterSpacings（tighter −.05em / tight −.025em / wide .025em / wider .05em / widest .1em）、shadows、borders（`xs .5px、sm 1px、md 2px、lg 4px、xl 8px solid`）、blurs、durations、easings、aspectRatios、zIndices、cursor、animations、keyframes、fonts、sizes。令牌必须写成 `{ value: "..." }`，可带 `description`。
- 复合值引用语法：`border="1px solid {colors.red.300}"`、`p="{spacing.4} {spacing.6}"`；必须写完整路径 `colors.red.300` 而非 `red.300`。`DEFAULT` 键可作嵌套令牌的默认值（`bg="red"`）。

**语义 tokens（`semanticTokens`）**：
- 值可为 `{ base: ..., _dark: ... }` 或 `{ _light, _dark }`；条件必须是 at-rule 或父选择器条件；引用语义令牌时**始终返回 CSS 变量**，以便切换模式。
- 颜色三组：
  - `bg`：`DEFAULT` white/black、`subtle` gray.50/gray.950、`muted` gray.100/gray.900、`emphasized` gray.200/gray.800、`panel` white/gray.950、`inverted` black/white、`error` red.50/red.950、`warning` orange.50/orange.950、`success` green.50/green.950、`info` blue.50/blue.950。
  - `fg`：`DEFAULT` black/gray.50、`muted` gray.600/gray.400、`subtle` gray.400/gray.500、`inverted` gray.50/black、`error` red.500/red.400、`warning` orange.600/orange.300、`success` green.600/green.300、`info` blue.600/blue.300。
  - `border`：`DEFAULT` gray.200/gray.800、`muted` gray.100/gray.900、`subtle` gray.50/gray.950、`emphasized` gray.300/gray.700、`inverted` gray.800/gray.200，以及 error/warning/success/info 500/400。
  - 语义圆角 `l1/l2/l3 = 2/4/6px`；语义阴影 `xs…2xl、inner、inset`（均已内置明暗两套）。
- **`colorPalette` 契约**（每个色板的 8 个语义角色；以 red 为例）：`contrast` white/white；`fg` red.700/red.300；`subtle` red.100/red.900；`muted` red.200/red.800；`emphasized` red.300/red.700；`solid` red.600/red.600；`focusRing` red.500/red.500；`border` red.500/red.400。yellow 的 `contrast` 为 black，`solid` 用 yellow.300（避免黄底白字）。
- 全局默认 `colorPalette: "gray"`（html 与 Theme 组件都设置）；改全局主色在 `globalCss.html.colorPalette` 指定 `blue/teal/...`，单组件用 `<Button colorPalette="red">`。自定义色板需同时定义 50–950（至少 50–900）与上述 8 个语义角色，否则组件 recipe 的 `colorPalette.*` 会缺值。

**CSS 变量与运行时**：
- 变量名 `--chakra-{category}-{path}`，例如 `var(--chakra-colors-red-200)`、`--chakra-spacing-4`、`--chakra-radii-l2`、`--chakra-font-sizes-sm`；前缀与根选择器可通过 `cssVarsPrefix`/`cssVarsRoot` 改。
- 运行时通过 `ChakraProvider value={system}` 注入；暗色条件编译为 `.dark &, .dark .chakra-theme:not(.light) &`，亮色为 `:root &, .light &`；也可用 `Theme appearance="dark"` 设置 `color-scheme` 与类名。官方 snippet 的 `Provider` 组合 `ChakraProvider + next-themes ThemeProvider`（`attribute="class"`、`disableTransitionOnChange`）。
- **Layer styles** 内置：`fill.muted`（bg=colorPalette.muted, fg）、`fill.subtle`、`fill.surface`（subtle 底+1px 内阴影 colorPalette.muted）、`fill.solid`（solid 底+contrast 字）、`outline.subtle`（1px 内阴影）、`outline.solid`（1px colorPalette.solid 边框）、`indicator.top/bottom/start/end`（默认厚度 2px、偏移 0）、`disabled`（opacity .5、cursor disabled）、`none`。通过 `layerStyle="fill.solid"` 使用。
- **Text styles** 内置 `2xs…7xl` 与 `label`；**Animation styles** 内置 `slide-fade-in/out`、`scale-fade-in/out`；keyframes 含 `spin/pulse/ping/bounce` 以及 overlay 用的 slide/scale/fade 关键帧。
- 版本信号：3.30.0 给所有调色板补 `border` 角色；文档把 token 体系对标 W3C Design Token 格式；长期计划去运行时。

## 4. 组件语法

**状态模型（Ark UI anatomy + Chakra conditions）**：
- 每个部件由 Ark UI 输出 `data-scope="dialog"`、`data-part="content"`、`data-state="open|closed"` 等；交互部件还带 `data-disabled`、`data-invalid`、`data-checked`、`data-focus`、`data-hover`、`data-highlighted`、`data-selected`、`data-placement`、`data-orientation`、`data-expanded`。这些属性与 ARIA 状态镜像；Chakra 的 `_open`、`_checked` 等条件同时匹配伪类、ARIA 与 data 属性。
- **conditions 不是普通类名**：编译为组合选择器。关键映射（3.38.0 默认表）：
  - `_hover` → `@media (hover: hover)` + `&:is(:hover, [data-hover]):not(:disabled, [data-disabled])`（触摸设备不触发 hover 规则）
  - `_focusVisible` → `&:is(:focus-visible, [data-focus-visible])`；`_focus` → `&:is(:focus, [data-focus])`；`_focusWithin` → `&:is(:focus-within, [data-focus-within])`
  - `_disabled` → `&:is(:disabled, [disabled], [data-disabled], [aria-disabled=true])`
  - `_checked` → `&:is(:checked, [data-checked], [aria-checked=true], [data-state=checked])`
  - `_open` → `&:is([open], [data-open], [data-state=open])`；`_closed` 同理
  - `_selected` → `&:is([aria-selected=true], [data-selected])`；`_expanded` → `&:is([aria-expanded=true], [data-expanded], [data-state=expanded])`
  - `_loading` → `&:is([data-loading], [aria-busy=true])`；`_invalid` → `&:is([data-invalid], [aria-invalid=true], [data-state=invalid])`
  - `_motionReduce` → `@media (prefers-reduced-motion: reduce)`；`_motionSafe` → `no-preference`；`_highContrast` → `@media (forced-colors: active)`；`_moreContrast`/`_lessContrast` → `prefers-contrast`
  - `_dark`、`_light`、`_osDark`、`_osLight`、`_first/_last/_even/_odd`、`_group*`、`_peer*`、`_before/_after/_placeholder/_selection`、`_starting`；支持 `@container/@supports/@media` 与嵌套条件。
- **recipes / slot recipes**：
  - `defineRecipe({ className, base, variants, defaultVariants, compoundVariants })` 管单部件；`defineSlotRecipe({ slots, base: { root, item... }, variants: { size: { md: { root: {...}, item: {...} } } }, defaultVariants })` 管多部件；`slots` 建议由 `@chakra-ui/react/anatomy` 的 `xxxAnatomy.keys()` 提供。
  - 注册到 `theme.recipes` / `theme.slotRecipes`；同名覆盖即扩展（可只写新增 variant）；自定义组件用 `useRecipe` / `useSlotRecipe`，或用 `createSlotRecipeContext` 生成 `withProvider/withContext`（需 `"use client"`）。
  - 组件 props 先经 recipe 的 `splitVariantProps`，变体样式由 className 生成，非变体 props 透传；`css` prop 可叠加一次性样式。
- **组件约定**：
  - Button：7 档 size、6 variant（`solid` 默认、`subtle`、`surface`、`outline`、`ghost`、`plain`）；base 为 `borderRadius:l2`、`borderWidth:1px`、`lineHeight:1.2`、`fontWeight:medium`、`transitionProperty:common`、`transitionDuration:moderate`、`focusVisibleRing:outside`、`_disabled:{layerStyle:disabled}`；`loading` 同时设 `data-loading` 与 `disabled`；未给 `loadingText` 时 spinner 由 `AbsoluteCenter` 居中，给了文本则默认 `spinnerPlacement="start"`。
  - Input/Select：Input 3 variant `outline`（默认）/`subtle`/`flushed`，7 档 size，base `outline:0`、`borderRadius:l2`、`height:var(--input-height)`、`--focus-color:colors.colorPalette.focusRing`、`--error-color:colors.border.error`，outline/subtle 用 `focusVisibleRing:inside`，invalid 时聚焦环/边框改用 error。Select 基于 Combobox：`Select.Root/Control/Trigger/ValueText/Indicator/Content/Item/ItemText/ItemGroup`，默认 md+outline；content `bg.panel`、`maxH 96`(384px)、圆角 l2、阴影 md，open `slide-fade-in 150ms`、closed 50ms；item `_highlighted` 用 `bg.emphasized/60`，`_disabled` opacity .5。
  - Field：`Field.Root/Label/Description/ErrorMessage`，通过 `invalid/required/readOnly/disabled` 把 `data-invalid/aria-invalid` 等传给控件；v2 的 `FormControl` 已被 `Field` 取代。
  - Dialog：`Dialog.Root/Trigger/Backdrop/Positioner/Content/Header/Body/Footer/Title/Description/CloseTrigger`；默认 size md、top、outside、scale；backdrop `bg:blackAlpha.500`、`position:fixed` 100dvw/100dvh；content `bg.panel`、`boxShadow:lg`、`borderRadius:l3`、`my:var(--dialog-base-margin)`；open/closed 动画时长见第 5 节；3.38 起 `initialFocusEl` 可返回 `false` 以不移动初始焦点。
  - Command（3.38 新增）：基于 `Combobox + Dialog` 的命令面板，管理 overlay、键盘导航与 `mod+k`；结构 `Command.Root/Trigger/Backdrop/Positioner/Panel/Control/Indicator/Input/List/Item/ItemText/Empty/Loading/Separator`；`onSelect` 后默认关闭（`closeOnSelect=false` 可保留）；`useCommand` + `Command.RootProvider` 供外部触发；内置 `DialogTitle/Description` 为 `srOnly`。
  - Table：slot anatomy `root/header/body/row/cell/columnHeader/caption/footer`；默认 `variant=line`、`size=md`；变体 `interactive`（行 hover `colorPalette.subtle`）、`stickyHeader`（top=`--table-sticky-offset,0`，zIndex 1）、`striped`（奇数行 `bg.muted`）、`showColumnBorder`；`_selected` 行底色 `colorPalette.subtle`；根 `fontVariantNumeric:"lining-nums tabular-nums"` 默认开启。
  - 其他：`Badge` 默认 subtle+sm 且 `tabular-nums`；`Alert` 默认 info+subtle+md；`Card` 默认 outline+md；ButtonGroup `attached` 可无缝拼接；内置 `Tabs/SegmentGroup/Breadcrumb/Steps/Timeline/Stat/DataList/Progress`。**没有 AppShell、DataTable、虚拟列表**；导航壳与数据网格需自组。
- **组合与 Snippets/CLI**：`as` 换底层元素，`asChild`（Radix Slot 思路）把行为合到子元素，要求子组件转发 ref 并展开 props；CLI（Node ≥20.6）`snippet add [provider|toaster|dialog|field...]` / `snippet list` / `snippet add --all` 自动探测输出目录（Next src→`src/components/ui`，Vite→`src/components/ui`）并安装所需依赖；`typegen <theme.ts>` 生成令牌/配方类型；`eject` 接管默认主题。Provider snippet 组合 `ChakraProvider` 与 `next-themes`，暗色由 `.dark` 类驱动。

## 5. 动效规律

- 令牌：7 档时长（50/100/150/200/300/400/500ms）+ 4 条缓动曲线；默认 `transition` 工具产出 `150ms cubic-bezier(0.4, 0, 0.2, 1)`；`common` 过渡属性覆盖颜色/背景/边框/阴影/变换等。
- 组件默认（3.38.0 recipe 源码）：
  - Button：`transitionDuration: moderate` 200ms；`common` 属性。
  - Switch：指示器 `inset-inline-start 0.12s ease`；thumb `translate` `fast` 150ms。
  - Dialog：content 打开 `moderate` 200ms、关闭 `faster` 100ms；backdrop 打开 `slow` 300ms、关闭 `moderate` 200ms。
  - Drawer：content 打开 `slowest` 500ms、关闭 `slower` 400ms，曲线 `ease-in-smooth`；backdrop 300/200ms。
  - Select：打开 `fast` 150ms，关闭 `fastest` 50ms；Combobox 关闭 `0s`；Dropdown 动画风格 `slide-fade-in/out`。
  - Toast：`translate/scale/opacity/height 400ms`、`box-shadow 200ms`；关闭态 200ms；进度条 300ms；圆环 0.6s。
- 动画样式：`slide-fade-in/out` 按 `data-placement^=top|bottom|left|right` 选 `slide-from-*`；`scale-fade-in/out`；`animationStyle` + `animationDuration` 在 recipe 里声明。Dialog `motionPreset` 可选 `scale`（默认）/`slide-in-top|bottom|left|right`/`none`。
- **reduced-motion：有令牌、无条件、无自动执行**。仅提供 `_motionReduce` / `_motionSafe` 条件；默认主题中只有 `marquee` 等极少数 recipe 使用 `_motionReduce`；没有全局 `@media (prefers-reduced-motion: reduce)` 归零规则，也没有像 Mantine 的 `respectReducedMotion` 开关。500ms Drawer、400ms Toast 在逐件扫码节奏里偏慢，必须按场景覆盖。
- 结论：Chakra 的时长/曲线已令牌化（比 Mantine 完整），但组件默认偏展示型；顺码应保留令牌表，重定值为 80–160ms、统一 `ease-out`/`ease-in-smooth`，并把 reduced-motion 做成默认全局规则。

## 6. 信息密度与排版策略

- 默认密度“网页产品中等”：Button md 40、Input md 40；正文 16/24；Table 默认 md：`py 12px ×2 + line-height 20px` = **44px 行高**（sm 为 8+8+20=36px，lg 为 12+12+24=48px）。比 Mantine 表格默认（约 40px）更松。
- **没有 density/紧凑度变体**：只有 size 梯度（Table sm/md/lg；Button 2xs–2xl）。可通过 `size={{ base: "sm", md: "md" }}` 做响应式尺寸对象，或在 recipe 覆写 `py/px`、`textStyle`；顺码的 32/36/40/44 行高需自建槽配方。
- 排版：`textStyles` 行高是固定 rem（14/20、16/24），中文与英文混排时对 CJK 行高不足；`html` 全局 `fontFeatureSettings:"cv11"`；`Heading` 默认 `semibold` + `size=xl`(20px)，没有 h1–h6 的固定字阶映射，需显式传 size。
- 数字与数据：Table 根默认 `lining-nums tabular-nums`，Badge 默认 `tabular-nums`，ProgressCircle 也 `tabular-nums`——**数据展示默认对数字实现等宽**，比 Mantine opt-in 更符合工业数据；Tabular 数字会略宽，需为列留足宽度。
- 数据展示原语：`Table`、`DataList`（键值对）、`Stat`、`Timeline`、`Steps`、`Badge`、`Progress/ProgressCircle`、`EmptyState`、`Skeleton`；没有 DataTable/虚拟化/固定列；复杂队列需自建。`Timeline`/`Steps` 适合工序追溯展示，不适合高频扫描主列表。
- 字体回退：Inter 无 CJK；Android WebView 会落到 Noto Sans CJK，与桌面字形宽度不同；顺码应固定中文栈（如 `system-ui, "Noto Sans SC", "PingFang SC", sans-serif`）并为条码/数量指定等宽数字字体。

## 7. 可访问性

- **基础**：Ark UI 自称 WCAG compliant、以真实辅助技术测试，状态机内置键盘/焦点/ARIA；Chakra v3 的 Dialog、Combobox、Menu、Tabs、Slider 等直接继承 Ark 行为。焦点陷阱、Escape 关闭、关闭后归还焦点、typeahead 属于 Ark 的 `Dialog/Menu/Combobox` 状态机，不在 recipe 里。
- **焦点环**：`focusVisibleRing` 有 4 种值：`outside` = 2px solid `colorPalette.focusRing`、offset 2px；`inside` = 1px、offset 0、并改 borderColor；`mixed` = 3px 外环（`color-mix(in srgb, var(--focus-ring-color), transparent 60%)`，约 40% 不透明）+ 1px borderColor；`none`。可配 `focusRingColor/Offset/Width/Style`。Button 用 outside；Input/Select 用 inside；invalid 输入框把 `--focus-ring-color` 与边框换成 `border.error`。
- **默认焦点环对比度**：全局默认 `colorPalette=gray` 的 `focusRing` 为 gray.400 `#a1a1aa`（明暗都是）；白底对比约 **2.56:1**，低于 WCAG 1.4.11 对 UI 组件 3:1 的要求；选红/蓝等 500 色时约 3.7–4.5:1，仍建议实测。工业界面应把 focusRing 加深到 ≥3:1 或做双环。
- **目标尺寸**：无强制最小值；2xs Button 24px 刚好满足 WCAG 2.2 AA 24px 下限，但远低于 44/48px 触控建议；Switch md 仅 40×20px，主要靠 label 行；默认 md=40px 在手套/强光下偏小。建议只使用 ≥44/48px 档或自定义触控槽。
- **键盘与读屏**：Dialog/Combobox/Menu 的键盘导航由 Ark 状态机提供；`asChild` 必须保留 ref 与事件合并；`Field` 关联 label/description/error，`Dialog.Title/Description` 生成 `aria-labelledby/aria-describedby`，Command 用 `srOnly` 的 Dialog 标题/描述；`VisuallyHidden` 与 `srOnly` 工具可用于仅供读屏的状态播报；Combobox `loading` 设 `aria-busy`；`aria-invalid`、`aria-required`、`aria-readonly` 由状态条件联动。**但没有面向业务状态的通用播报组件**（Toast 之外），扫码确认/NG 的 `aria-live` 需自建。
- **强制颜色与对比度偏好**：条件表有 `_highContrast`（`forced-colors: active`）、`_moreContrast`、`_lessContrast`，但默认 recipes 中**没有一处使用 `_highContrast`**；强制颜色下不会自动加边框/换系统色。`fg.subtle`（gray.400 白底约 2.56:1）不可用于正文；`fg.muted`（gray.600 白底约 7.7:1）可；`red.500` 白底约 3.76:1 只适合大号/图形，正文用 `red.600`（约 4.83:1）或 `fg` 语义角色。
- **减动效**：见第 5 节；只有 `_motionReduce` 条件与极少数 recipe 使用，不是系统级默认。

## 8. 反模式

- 直接写 `[data-scope="dialog"][data-part="content"]` 作为长期样式 API：Ark UI 6 正在改为 `data-popover-trigger` 这类合并属性；应走 recipe/anatomy/slot。
- 把 `fg.subtle`、`border.subtle` 用作关键文字/关键边界：白底对比仅约 2.56:1；默认 gray focusRing 也只有 2.56:1，不满足 3:1 非文本对比。
- 默认用 Button/Input `md`=40px、Switch `md`=40×20px 做手套/潮湿车间主操作；2xs=24px 仅适合桌面密集工具条。
- 自定义 `colorPalette` 只给 50–900 或漏掉 `solid/contrast/fg/subtle/muted/emphasized/focusRing/border` 八角色：recipe 引用的角色会落空，暗色/焦点态不可控。
- 在组件 CSS 里硬编码 `_light/_dark` 或 `gray.xxx`：绕过语义 tokens 后，`Theme appearance`、未来高对比/主题切换都会失效；应只用 `bg/fg/border/colorPalette.*`。
- 以为 v3 已零运行时：实际仍是 React + Emotion + Ark UI 运行时；低端 WebView 上大量动态样式有成本，SSR 还需处理样式注入。
- 忘记 reduced-motion：Drawer 500ms、Toast 400ms、Dialog 200/100ms 全都默认执行，系统不自动关；必须自己加 `_motionReduce` 或全局媒体查询。
- 用 `_focusVisible` 作为扫码输入框唯一焦点提示：键盘楔入/触屏不出现 `:focus-visible`；需 `_focus`/`:focus-within` + 常驻边框/外环。
- 把 snippet 当“自动更新组件”：`snippet add`/`eject` 后源码归项目所有，不随 npm 升级；要固定 CLI 版本并记录与上游的差异。
- 在 `asChild` 子组件上吞掉 ref 或覆盖事件：`Popover.Trigger asChild`、`Dialog.Trigger asChild` 会失去定位/开关逻辑；遵循“转发 ref + 展开 props”。
- z-index 用 1500/1700 等魔法数插入：Chakra 的 1000–1800 语义档固定，嵌套浮层需走 `--layer-index`/自定义变量，否则会压过 toast/tooltip。
- 不启用 `strictTokens` 而到处写 hex；主题类型不跑 `typegen`，变体名/令牌拼写错误到运行时才暴露。

## 9. 工程代价（对零依赖原生的可借鉴性）

- **运行时负担**：核心依赖 `@ark-ui/react`（5.40.0）、Emotion（serialize/use-insertion-effect/...）、`@pandacss/is-valid-prop`、`csstype` 与 React；每个组件都会生成/注入 Emotion 样式，长列表与频繁状态切换在低端 Android WebView 上有 CPU/内存成本；CLI 要求 Node ≥20.6 并需要 `typegen` 保持类型同步。相对 Mantine 的“预编译 CSS + CSS 变量”，Chakra v3 的运行时更重。
- **可移植资产（成本低）**：
  - 三层令牌模型（raw → semantic with `_light/_dark` → component recipes）与 `{colors.red.300}` 引用语法，可直接映射为顺码的 token JSON + CSS 生成器；
  - `colorPalette` 八角色契约（solid/contrast/fg/subtle/muted/emphasized/focusRing/border）——让组件与色相解耦；
  - conditions 组合选择器表（伪类 + data + ARIA）——纯 CSS 可复刻；
  - 焦点环三预设（outside 2px/2px、inside 1px、mixed 3px 40%）与 layerStyles 的填充/描边/指示器定义；
  - 时长/缓动/模糊/阴影/圆角刻度表，以及 Table/Button 的尺寸数字。
- **需要重写（成本中高）**：Ark UI 的焦点陷阱、dismiss、positioner/flip、键盘 typeahead、combobox 虚拟焦点等状态机；Emotion 运行时；snippet 生成器与 typegen。顺码只需把行为写成**状态表与可访问性验收清单**，用原生 JS 实现最小子集（Dialog 确认、命令面板、可筛选列表）。
- **不可直接复用**：`@chakra-ui/react` 组件本身、`next-themes` Provider、`@chakra-ui/panda-preset` 构建链；它们都带 React/Node 依赖。
- **工作量估算**：在顺码里做一套 Chakra 式三层令牌并编译成 `--pf-*` CSS 变量，约 200–400 行构建脚本 + 若干 JSON；若再实现 slot recipe 运行时，需 300+ 行 JS，通常不划算——建议**构建期展开为静态类**；只有浮层焦点管理与命令面板值得用 ~150–250 行原生 JS 实现。

## 10. 审美取向与辨识度

- 默认视觉：zinc 灰（black `#09090B`）、无全局品牌色（`colorPalette` 默认 gray，由产品自选主色）；Inter 字体、4px 圆角、40px 控件、1px 细边框；`solid` 用 600 饱和色 + 白/黑 `contrast`，`subtle/surface/outline/ghost/plain` 形成五级界面层次；阴影轻、分暗色对称。整体是“安静、干净、Tailwind 系产品 UI”，比 Mantine 更中性、更依赖语义灰阶。
- 与 v2 的差别：v2 的 teal 默认色与 `colorScheme` 是强识别；v3 把主色交给 `colorPalette`，识别度转为**深灰线框 + 语义表面 + 大圆角可选**的组件语言。若不加载 Inter、不选主色，默认界面几乎没有品牌痕迹。
- 对顺码：值得吸收的是“语义表面分层（bg.subtle/muted/emphasized/panel）+ 默认等宽数字 + 1px 边框 + 安静的状态色”，这能支撑强光下不靠阴影的层级；应拒绝 Inter 网页感、4px 一刀切圆角、40px 控件、柔和阴影与低对比 `fg.subtle`。顺码的辨识度应来自**扫描确认的大状态带、等宽批次/数量、方形 2–4px 的工业节奏、以及 48–64px 的触控尺度**，而不是 Chakra 的“清爽 SaaS”皮相。

## 11. 对顺码的可借鉴清单 Top 8

| # | 机制与精确取值 | 顺码用法设想 | 风险 |
|---|---|---|---|
| 1 | **三层令牌 + 语义 `_light/_dark` 条件**（raw tokens → semanticTokens → recipes；`--chakra-colors-*`；`token.var` 语义令牌恒为 CSS 变量） | 建 `pf.tokens.json`（raw）→ `pf.semantic.json`（surface/ink/line/status，含 workshop/dim/high-contrast）→ 构建期产出 `pf-tokens.css`；组件只写 `var(--pf-...)`，无运行时 | 令牌层数膨胀、命名漂移；需限制每类角色数量并写 schema/对比度测试 |
| 2 | **colorPalette 八角色契约**（solid/contrast/fg/subtle/muted/emphasized/focusRing/border；如 red：solid red.600、fg red.700、subtle red.100、focusRing red.500；yellow contrast 用黑） | 为 OK/NG/WARN/INFO/OFFLINE 各定义八角色，组件只引用角色；状态按钮、徽标、行底色、边框、焦点环自动成套 | 每个状态 8 角色偏重；部分对比度不达标（red.500 白底约 3.76:1），必须逐角色算对比度，必要时合并角色 |
| 3 | **conditions 组合选择器**（`_checked` 同时匹配 `:checked/[data-checked]/aria-checked/[data-state]`；`_hover` 包 `@media(hover:hover)` 且排除 disabled；`_disabled` 覆盖 `disabled/[data-disabled]/aria-disabled`） | 顺码 CSS 写成 `[data-scan-state=ok]` + `[aria-checked=true]` + `:active` 的统一状态层；JS 只写一个状态属性，CSS 兼容键盘/触屏/读屏三种来源 | 状态属性来源不统一会出现“视觉选中但 ARIA 未选中”；需单一状态写入函数与 lint |
| 4 | **slot recipe + anatomy 部件契约**（Table slots；Button 7 档 24–64px；Table 默认 md 行高 44px，sm 36px；sticky/striped/interactive） | 把“扫码行 / 确认卡 / 异常面板”定义为带 slots 的静态类配方（row/leading/code/qty/state/action），变体用 `data-*`，不引入运行时 sva | 过度抽象成通用 recipe 引擎；每加一个业务组件都写 anatomy 导致 CSS 膨胀 |
| 5 | **焦点环三预设**（outside 2px + offset 2px；inside 1px；mixed 3px、40% 外环 + 1px 边框；invalid 自动换 error 色） | 顺码用“内 1px 边 + 外 3px 高对比环”双环，常驻于扫码框与当前行；错误时外环换红色；焦点环颜色至少 3:1 | 默认 gray.400 焦点环白底仅 2.56:1；`focus-visible` 在触屏/扫码枪不触发；双环占空间需预留 |
| 6 | **时长/缓动令牌表**（50–500ms 七档；4 条缓动；Button 200ms、Dialog 200/100ms、Select 150/50ms、Drawer 500/400ms、Toast 400ms） | 借七档表但把顺码常用值压到 80/120/160ms；确认 160ms、NG 100ms 内出现、列表插入 120ms；全局 `prefers-reduced-motion` 归零 | 原库默认过长且不自动减动效；强光/噪音环境动效过多会干扰扫码节奏 |
| 7 | **Dialog 默认与 Command 结构**（maxW 512、顶部 64px、圆角 6px、shadow lg；backdrop blackAlpha.500≈.36；Command=Combobox+Dialog、mod+k、onSelect 关闭、`useCommand` 外部触发） | 扫码异常用顶部 Dialog（不挡扫码区），命令面板用于“跳批次/重打标签/切工位/查离线队列”；输入即筛、回车确认、Esc 取消、关闭归还焦点 | Dialog 默认 1500 层级会压 toast；离线索引过期、中文 IME 与扫码枪冲突；`initialFocusEl=false` 可能让用户丢失起点 |
| 8 | **snippets/typegen/strict-tokens 的源码所有权**（`snippet add` 生成 `components/ui`；`typegen` 生成类型；`strictTokens` 拒绝裸 hex；Provider 组合 ChakraProvider+next-themes） | 顺码不引入 CLI，但可借机制：模板生成器输出少量可审阅的静态 HTML/CSS/JS 片段；令牌 JSON 生成 TS 类型/JSON Schema 并在 CI 做“禁止裸色值/禁止 <44px 热区”检查 | 复制源码后与上游脱节；工具链 Node 依赖与维护成本；schema 过严拖慢迭代 |

## 2030–2040 演进预判

1. **零运行时编译式样式成为主流，运行时 CSS-in-JS 退为过渡方案**。依据：Chakra 安装文档明确“长期方向是 Panda CSS 式 zero-runtime，分阶段推进”，且已维护独立 `@chakra-ui/panda-preset`；Mantine v7 起也已去掉 Emotion 运行时。到 2030，设计系统会以构建期提取的静态 CSS/原子类 + CSS 变量交付，运行时只保留状态机与极少内联变量；这对 Android WebView 的毫秒级交互是硬约束。
2. **行为契约（状态机）与视觉令牌彻底分家，跨框架复用**。依据：Ark UI 以 Zag.js 状态机提供 React/Solid/Vue/Svelte 同一套行为，Chakra 只做 recipe；Ark UI 6 pre-release 又把 `data-scope/data-part` 合并成单属性，说明 data 属性仍在演进。未来设计系统交付物将是“可执行 WAI-ARIA 状态表 + 稳定部件语义 + 静态样式”，而不是绑定 React 的组件包；顺码可只移植状态表与 CSS，不移植框架。
3. **可访问性/环境策略进入令牌层并默认执行**。依据：Chakra 已定义 `_motionReduce`、`_highContrast`、`_moreContrast`、`_lessContrast` 条件，但默认 recipes 几乎未使用；默认 gray focusRing 白底仅约 2.56:1，说明“有钩子、无强制”。2030–2040 的监管（WCAG 2.2/3、EN 301 549）与工业安全会推动 contrast/motion/target-size 作为**策略令牌**在构建期校验并在默认配方强制执行，`prefers-reduced-motion` 与 `forced-colors` 不再靠业务补丁。
4. **“交互模态/密度”成为与颜色并列的主题轴**。依据：Chakra 的 Button/Input 已有 24–64px 七档 size 与响应式 size 对象，但默认仍是 40px 鼠标尺度；Switch 仅 20px 高；Mantine v9 也在补 compact 档。触摸、手套、扫码枪、语音/外设将要求主题声明目标尺寸、间距密度、反馈时长与焦点可见性；顺码可把 `touch/glove/dense` 作为一等主题维度，提前于通用库落地。
5. **命令式入口与“可复制源码”成为设计系统的交付形态**。依据：Chakra 3.38 新增内置 `Command`（Combobox+Dialog、`mod+k`、`useCommand`），CLI 同时提供 `snippet add`、`eject`、`typegen`，把组件变成项目可拥有、可改写的源码与命令注册表。2030 后的设计系统更像“令牌 schema + 行为蓝图 + 可生成片段 + 机器可读文档（LLM/typegen）”，而不是只发 npm 包；顺码应把“扫码/异常/换班”等高频动作注册成可检索命令，而不是散落按钮。

## Sources

- Tokens 文档：https://chakra-ui.com/docs/theming/tokens
- Semantic Tokens 文档：https://chakra-ui.com/docs/theming/semantic-tokens
- Layer Styles 文档：https://chakra-ui.com/docs/theming/layer-styles
- Recipes 文档：https://chakra-ui.com/docs/theming/customization/recipes
- Conditional Styles 文档：https://chakra-ui.com/docs/styling/conditional-styles
- Theming Overview（architecture / createSystem / cssVarsRoot / strictTokens）：https://chakra-ui.com/docs/theming/overview
- Installation（Emotion 运行时与 zero-runtime 方向、snippet 设置）：https://chakra-ui.com/docs/get-started/installation
- CLI（snippet/typegen/eject）：https://chakra-ui.com/docs/get-started/cli
- Button 文档：https://chakra-ui.com/docs/components/button
- Composition（as / asChild）：https://chakra-ui.com/docs/components/concepts/composition
- 修改默认 colorPalette 指南：https://chakra-ui.com/guides/theming-change-default-color-palette
- spacing tokens 源码：https://github.com/chakra-ui/chakra-ui/blob/main/packages/react/src/theme/tokens/spacing.ts
- colors tokens 源码：https://github.com/chakra-ui/chakra-ui/blob/main/packages/react/src/theme/tokens/colors.ts
- radius tokens 源码：https://github.com/chakra-ui/chakra-ui/blob/main/packages/react/src/theme/tokens/radius.ts
- z-index tokens 源码：https://github.com/chakra-ui/chakra-ui/blob/main/packages/react/src/theme/tokens/z-indices.ts
- breakpoints 源码：https://github.com/chakra-ui/chakra-ui/blob/main/packages/react/src/theme/breakpoints.ts
- semantic colors 源码：https://github.com/chakra-ui/chakra-ui/blob/main/packages/react/src/theme/semantic-tokens/colors.ts
- button recipe 源码：https://github.com/chakra-ui/chakra-ui/blob/main/packages/react/src/theme/recipes/button.ts
- input recipe 源码：https://github.com/chakra-ui/chakra-ui/blob/main/packages/react/src/theme/recipes/input.ts
- table recipe 源码：https://github.com/chakra-ui/chakra-ui/blob/main/packages/react/src/theme/recipes/table.ts
- layer styles 源码：https://github.com/chakra-ui/chakra-ui/blob/main/packages/react/src/theme/layer-styles.ts
- text styles 源码：https://github.com/chakra-ui/chakra-ui/blob/main/packages/react/src/theme/text-styles.ts
- preset-base（conditions / focusRing / transition）：https://github.com/chakra-ui/chakra-ui/blob/main/packages/react/src/preset-base.ts
- v3 changelog（3.30.0 border token、3.38.0 Command/Ark UI 5.40.0）：https://github.com/chakra-ui/chakra-ui/blob/main/.changelog/v3.mdx
- Command PR：https://github.com/chakra-ui/chakra-ui/pull/10883
- Ark UI 仓库（Zag.js 状态机、无样式、无障碍）：https://github.com/chakra-ui/ark
- Ark UI releases（6.0 pre-release 的 data 属性变化）：https://github.com/chakra-ui/ark/releases
- npm 版本时间戳：https://www.npmjs.com/package/@chakra-ui/react
