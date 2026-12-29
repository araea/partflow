# MUI（Material UI / MUI X）调研档案

> 调研日期：2026-12-29
> 版本锚点：`@mui/material@9.6.0`（2026-11-23）、`@mui/x-data-grid@9.13.0`。关键时间线：v6（2024-08）引入 CSS 变量主题，v7（2025-03-26）统一 slots/slotProps，v9（2026-04-07）清理旧 API；v8 为对齐 MUI X v9 跳过。
> 范围：MUI Core / Material UI React、MUI X Data Grid、Joy UI、Pigment CSS，以及 `sx`、slots、CSS 变量主题、density。
> 总判断：MUI 的可迁移价值不在 Material 皮相，而在“默认可上线 + 主题令牌 + 槽位结构 + 全局密度”的工程分层。顺码只取分层与数值，不取 React、Emotion、重阴影和 ripple。

## 1. 设计哲学与定位

**一句话**：Google Material Design 2 的 React 生产级实现——先给一套完整、漂亮、可上线的默认值，再用主题、槽位和密度把它改造成企业自己的系统。

三条原则：
1. **观点鲜明的默认（opinionated defaults）**：官网自称 “Ready to use Material Design components”，提供 40+ 基础组件，“comprehensive and can be used in production out of the box”；明确实现的是 Material Design 2，而非 M3 Expressive。
2. **主题优先的可塑性**：`createTheme` 把 palette、spacing、shape、typography、shadows、breakpoints、transitions、zIndex 全部收进主题；`sx`、`variants`、`slots`、`slotProps` 再向组件内部开放。
3. **复杂度分层**：MUI Core 解决通用控件，MUI X 解决数据网格/日期/图表等高复杂度组件；底层行为逐步转向 Base UI。默认值负责“快”，槽位与主题负责“改”，高级组件负责“难”。

当前状态（2026 年末）：
- Material UI 处于 9.6.0；v9 的主线是补齐无障碍（`focusVisible`、`enhanceHighContrast`）、统一 slot API 和清理弃用接口，`unstable_enhanceDensity` 仍是实验 API。
- Joy UI 仍为 beta 且官方明确 on hold，“no active plans or timelines”；新项目被建议选 Material UI。其架构遗产仍值得记录：CSS 变量优先、内置 `colorSchemes` 明暗配色、`solid/soft/outlined/plain` 四种变体、`primary/neutral/danger/success/warning` 语义色；Material UI v6+ 的 CSS 变量主题与 `colorSchemes` 吸收了这套思路。
- Pigment CSS 仍在 alpha 且 on hold：官方称构建太慢、bug 太多，14+ 个月投入 1.5 FTE 后暂停，重启需要 3 FTE 级别的重设计。
- MUI 把 Base UI 定为长期基础层；Material UI 的 NumberField 已构建在 Base UI 之上。这等于承认：视觉层与行为层应当拆开。

→ **顺码裁决**：学习 MUI 的“默认值 + 可重写层”结构，不引入它的运行时；把“行为状态”留给未来自己的原生状态机，把“视觉令牌”收敛到一套 CSS 变量。

## 2. 度量体系

| 维度 | MUI 默认取值与机制 | 对顺码的判断 |
|---|---|---|
| 间距 | `spacing` 基数 **8px**；`theme.spacing(n)=n×8px`；无参调用为 8px；超过 4 个参数开发期报错；注释明确小控件/图标可用 4px 半步 | 取 4px 原子 + 8px 主节律；不引入运行时 spacing 函数 |
| 网格 | `Grid` 默认 12 列，列数/间距/断点全部走主题；mobile-first；`Container` 默认 `maxWidth='lg'`（1200px） | 顺码用单列列表 + 900px 内容上限，不取 12 列栅格 |
| 断点 | `xs 0 / sm 600 / md 900 / lg 1200 / xl 1536`（px）；mobile-first；`down('sm')` 生成 `max-width:599.95px`（内部 `step=5`，即减 0.05px）；`between('sm','md')` 为 600–899.95px | 仅作参考；顺码手机优先，宽内容区上限 900px，不照搬 5 档 |
| 圆角 | `theme.shape.borderRadius = 4`，只有一个基础值；组件内部再派生 4/8/16（如 Card 4、Dialog 4、Chip 16） | 不取单值 4px；顺码保留 0/4/6/8/12/20/999 的完整阶梯 |
| 阴影 | `theme.shadows` 共 **25 级**（0–24），每级三层叠加；`shadows[24] = 0 11px 15px -7px rgba(0,0,0,.2), 0 24px 38px 3px rgba(0,0,0,.14), 0 9px 46px 8px rgba(0,0,0,.12)` | 强光车间不取重阴影；以 1px 线、色调表面和层级带替代 elevation |
| z-index | `mobileStepper 1000 / fab 1050 / speedDial 1050 / appBar 1100 / drawer 1200 / modal 1300 / snackbar 1400 / tooltip 1500` | 取“分层带”思想，不取数值；顺码 5/10/20/100/110 已足够 |
| 触控尺寸 | 默认 Button：medium 约 36.5px（6px 16px 内边距 + 14px/1.75 行高）、small 约 30px、large 约 42px；`enhanceDensity` 默认 `touchTarget=32 / iconSize=16`，small 28、large 44；small 控件用透明 `::before` 兜底 **24×24**（WCAG 2.2） | 32px 远低于工业触屏；顺码主操作 48px、底线 44px；只借 24×24 兜底与透明扩热区机制 |
| 字体 | 默认 `Roboto, Helvetica, Arial, sans-serif`；`htmlFontSize=16`、`fontSize=14`；字号以 rem 表达，行高无单位 | 不取 Roboto；顺码用系统字体，正文 15px/1.55，数据区 13–14px |
| 动效 | 见第 5 节；`theme.motion.reducedMotion` 默认 `never` | 只借令牌命名与减弱动效模式，不取 300ms 默认值 |

默认字阶（`createTypography` 源码，单位 rem 按 16px 换算）：

| 变体 | 字号 / 字重 / 行高 | 备注 |
|---|---|---|
| h1 | 96px / 300 / 1.167 | 字距 -0.01562em |
| h4 | 34px / 400 / 1.235 | 字距 +0.00735em |
| h6 | 20px / 500 / 1.6 | 字距 +0.0075em |
| subtitle1 | 16px / 400 / 1.75 | 字距 +0.00938em |
| body1 | 16px / 400 / 1.5 | 页面默认正文，1rem |
| body2 | 14px / 400 / 1.43 | 数据密集区常用 |
| button | 14px / 500 / 1.75 | `text-transform: uppercase`，字距 +0.02857em |
| caption | 12px / 400 / 1.66 | 字距 +0.03333em |
| overline | 12px / 400 / 2.66 | 大写，字距 +0.08333em |

→ **顺码裁决**：MUI 的度量是典型桌面/Material 密度，不能整包接收；可迁移的是“所有尺寸都从主题取、组件不写魔法数”的纪律。顺码保持自己的 4/8px 节律、48px 触控与 3px 焦点环。

## 3. 令牌架构

**主题树（v9）**：`palette`、`spacing`、`shape`、`typography`、`shadows`、`breakpoints`、`transitions`、`zIndex`、`motion`、`components`、`unstable_sxConfig`。默认主题文档页只给折叠对象，精确值应以 `createThemeNoVars` / `createThemeWithVars` 源码为准。

- **调色板**：primary `#1976d2`、secondary `#9c27b0`、error `#d32f2f`、warning `#ed6c02`、info `#0288d1`、success `#2e7d32`；每色含 `main/light/dark/contrastText`。`tonalOffset=0.2`，`contrastThreshold=3`（默认只保证 3:1；正文 AA 需要显式设为 4.5）；自动生成 `mainChannel/lightChannel/...` 供 `rgb(var / alpha)` 使用。
- **CSS 变量主题（v6 起）**：`createTheme({ cssVariables: true })`。默认 `cssVarPrefix='mui'`、`rootSelector=':root'`、`colorSchemes:{ light: true }`；同时提供 light+dark 时 `colorSchemeSelector` 默认 `'media'`，也可用 `'class'`（`.light/.dark`）、`'data'`（`data-light/data-dark`）或自定义 `.theme-%s`。另有 `disableCssColorScheme`、`nativeColor`（OKLCH `color-mix`）等选项。
- **变量命名**：`theme.vars.palette.primary.main` → `var(--mui-palette-primary-main)`；通道为 `var(--mui-palette-primary-mainChannel)`；`theme.spacing(2)` → `calc(2 * var(--mui-spacing))`；`theme.spacing('small')` → `var(--mui-spacing-small, 12px)`；另生成 `--mui-shape-borderRadius`、`--mui-touchTarget`、`--mui-iconSize` 等。
- **CSS 变量主题的代价**：官方明说 light/dark 两套变量都预先生成，**HTML 更大、FCP 更长**；但暗色切换不重算样式表，**TTI 更短**。v9 提供 `theme.applyStyles('dark', {...})` 和 `InitColorSchemeScript` 避免 SSR 明暗闪烁；`theme.palette.mode === 'dark'` 被视为反模式。
- **`sx`**：CSS 超集 + 主题映射。例：`color:'primary.main'`、`zIndex:'tooltip'`、`boxShadow:1`、`width:1/2` → 50%、`typography:'body1'`；支持断点对象/数组、容器查询和 `(theme) => ({...})`；回调作为单个值已弃用。官方建议频繁变化的值用内联 CSS 变量，而不是每次渲染传新对象生成 `<style>`；未校验字符串中的 `}` 可注入 CSS。
- **slots / slotProps**：每个组件都有 root slot（最外层），复杂组件另有 interior slots（Autocomplete 的 `input/startDecorator/endDecorator/clearIndicator/popupIndicator/popper` 等）。`component` 改 root 元素；`slots` 替换任意 slot；`slotProps` 逐 slot 传 props，且可为 `(ownerState) => props`。顶层 props 等价于 `slotProps.root`，冲突时 `slotProps.root` 胜；`className/style` 会合并而不是覆盖。
- **v9 清理**：`components/componentsProps`、`*Props`、`GridLegacy`、系统 props 等移除；v9.2 后 `data-*` 只有显式做 `DataAttributesOverrides` 模块增强才允许出现在 `slotProps` 类型中，不是默认能力（与 Base UI 的 data-* 优先相反）。
- **层叠**：`enableCssLayer` 生成单一 `@layer mui`；`modularCssLayers: true` 生成 `mui.global / mui.components / mui.theme / mui.custom / mui.sx` 五层，可嵌入 `@layer theme, base, mui, components, utilities`，避免与 Tailwind v4 等工具互抢 specificity。

→ **顺码裁决**：采用“主题树 → 扁平成 CSS 变量 → 组件只消费变量”的架构，但不做运行时 JS 主题；`--pf-*` 由一份 JSON 令牌离线生成 CSS，明暗/色板通过根选择器切换。

## 4. 组件语法

- **状态模型**：受控/非受控成对出现（`value/defaultValue/onChange`、`open/defaultOpen/onOpenChange`、`checked/defaultChecked`）。内部用 `ownerState` 把 props + 状态传给样式回调；样式状态主要走类名（`.Mui-selected`、`.Mui-disabled`、`.Mui-error`、`.Mui-focusVisible`），`data-*` 在 v9.2 后才通过 slotProps 显式放开。
- **变体**：组件 props 提供 `variant / color / size`；主题 `components.MuiX.styleOverrides` 与 `variants: [{ props: {...}, style: {...} }]` 做条件样式；一格 `sx` 做局部覆盖。v9 的 `enhanceDensity` 还把 Button 字号统一到 `typography.button`（未启用时 small/large 分别为 13px/15px）。
- **表单**：`FormControl + InputLabel + OutlinedInput/Input + FormHelperText`；`error`、`required`、`margin="dense"`、label shrink 是标准语法；helper/error 通过 `aria-describedby` 关联。TextField 默认输入字号为 body1 的 16px，天然规避 iOS 聚焦缩放；校验时机与错误摘要由应用实现。
- **列表与表格**：List 用 `dense` 压行；Table 用 `size="small"`；Data Grid 用列 `type` 推导排序、格式化与对齐。默认 string 列 `width=100`、`minWidth=50`、`maxWidth=Infinity`、`align='left'`；number 列 `align='right'`、`headerAlign='right'`、`valueFormatter` 用 `toLocaleString()`。
- **弹层**：Modal / Dialog / Popover / Menu / Drawer / Tooltip。Modal 默认强制焦点、自动聚焦、关闭后恢复焦点，可用 `disableEnforceFocus/disableAutoFocus/disableRestoreFocus` 关闭；v9 移除 `disableEscapeKeyDown`，改用 `onClose(event, reason)` 的 `'escapeKeyDown' | 'backdropClick'`。zIndex 为 drawer 1200 / modal 1300 / snackbar 1400 / tooltip 1500。
- **导航**：Tabs、Menu、BottomNavigation、Drawer、AppBar 均按 Material 结构；v9 对 Menu/Tabs 的 roving tabindex 和 DOM 归属更严格（`MenuItem` 必须在 `Menu/MenuList` 内，`Tab` 必须在 `Tabs` 内），Stepper 改用 `<ol>/<li>`。
- **Data Grid 专属语法**：`density` 三档（`compact | standard | comfortable`，默认 `standard`），可受控 `density + onDensityChange` 或 `initialState.density`；`slots` 可替换 toolbar/footer/columnMenu 等；`tabNavigation` 四档 `none | content | header | all`（默认 `none`）。

→ **顺码裁决**：借鉴“组件 = 结构 slot + 变体 + 尺寸 + 状态”的四轴，不引入 React API；在原生实现里以 `data-slot`、`data-state`、`data-size` 显式表达同样四轴。

## 5. 动效规律

**时长与曲线（`theme.transitions` 默认值）**：

| Token | 值 | 用途 |
|---|---:|---|
| `duration.shortest` | 150ms | 最快反馈 |
| `duration.shorter` | 200ms | 小范围进入/退出 |
| `duration.short` | 250ms | 常见控件过渡（Button 的 background/border/box-shadow 就用它） |
| `duration.standard` | 300ms | `transitions.create()` 默认值 |
| `duration.complex` | 375ms | 复杂动画 |
| `duration.enteringScreen` | 225ms | 元素进入屏幕 |
| `duration.leavingScreen` | 195ms | 元素离开屏幕 |
| `easing.easeInOut` | `cubic-bezier(0.4, 0, 0.2, 1)` | 最常用、默认 |
| `easing.easeOut` | `cubic-bezier(0.0, 0, 0.2, 1)` | 入场减速 |
| `easing.easeIn` | `cubic-bezier(0.4, 0, 1, 1)` | 出场加速 |
| `easing.sharp` | `cubic-bezier(0.4, 0, 0.6, 1)` | 可能返回的物体 |

- `theme.transitions.create(props = ['all'], options)` 默认 `duration='standard'`、`easing='easeInOut'`、`delay=0`；`getAutoHeightDuration(height)` 对高度非线性估算并封顶 3000ms；0 返回 0。
- 过渡组件 Collapse/Fade/Grow/Slide/Zoom 基于 CSS transition + react-transition-group 的超时驱动；CSS transition 本身可中途改写，但 React 侧仍以 timeout 作为完成信号，因此不能用“动画未完成”去阻塞数据提交。
- **减弱动效（v9.1 起）**：`theme.motion.reducedMotion` 三档：`'never'`（默认）、`'system'`（跟随 `prefers-reduced-motion: reduce`）、`'always'`。启用后 Collapse/Fade/Grow/Slide/Zoom 以及 Accordion/Menu/Tabs 等直接把内容置为最终态、退出立即完成，但 `onEntered/onExited` 等生命周期仍会触发；单个组件可用 `disablePrefersReducedMotion` 退出。自定义 CSS 需要自己在媒体查询里写 `transition: none`。
- **焦点管理**：Modal 默认创建焦点陷阱、打开时移动焦点、关闭后恢复到触发元素；Dialog 叠加在 Modal 上。v9 把 Escape 交给 `onClose` 的 reason，以便业务在扫码提交中拦截关闭；Data Grid 用网格级 roving focus（单元格内第一个 `tabIndex=0` 元素接收焦点）。

→ **顺码裁决**：MUI 的 300ms 默认对扫码反馈过慢；只借 token 命名法和“主题级 reducedMotion 开关 + 回调仍触发”的语义。顺码用 90/150/240/280ms + productive 曲线，减弱动效时全部归零，数据提交不等待动画。

## 6. 信息密度与排版策略

**Material UI 的“密度”是组件级 props，不是全局属性**：官方 Density 指南只建议按组件设置 `size="small"`（Button/Fab/IconButton）、`margin="dense"`（TextField 及 Input 系列）、`dense`（ListItem）、`size="small"`（Table）、`variant="dense"`（Toolbar），并明确警告“不应把高密度主题应用到整个应用”。这是 MUI 与 Fluent/Spectrum 的根本差异：它没有统一的 density token。

**MUI X Data Grid 的 density 是真正的属性**：

| density | 默认 | 稳定版机制（v9.13 默认 rowHeight=52、columnHeaderHeight=56） | v9.6 `enhanceDensity` 后的默认行高 |
|---|---|---:|---:|
| `compact` | 否 | 因子 **0.7** → 行高约 36.4px | **28px** |
| `standard` | 是 | 因子 **1.0** → 行高 52px | **40px** |
| `comfortable` | 否 | 因子 **1.3** → 行高约 67.6px | **52px** |

- 因子来自源码 `COMPACT_DENSITY_FACTOR=0.7`、`COMFORTABLE_DENSITY_FACTOR=1.3`；行高与列头高度都按因子缩放。`getRowHeight` 回调可拿到 `densityFactor` 自己乘；**变高行与 `getRowHeight={() => 'auto'}` 自动高度不受 density 影响**。
- v9.6 的 `unstable_enhanceDensity` 把密度升级为全局刻度：**7 个绝对 px 步长** `xxSmall 4 / xSmall 8 / small 12 / medium 16 / large 24 / xLarge 32 / xxLarge 48`，加 `touchTarget`（默认 32）与 `iconSize`（默认 16）。派生：small 控件 28、large 44、small 表行 36、medium 表行 40；`theme.spacing('small')` 返回 12px（CSS 变量主题下为 `var(--mui-spacing-small, 12px)`），这些步长**不是** `theme.spacing` 的倍数。
- 表中的 28/40/52px 来自 MUI X 的配套增强器 PR #23799（调研日仍为 open，未进入 v9.13.0 稳定包；稳定版仍是 52px 基准 × 0.7/1.0/1.3）。该 PR 说明：先应用 Material UI 增强器，再按所用套餐应用一个 MUI X 增强器（Premium 含 Pro，Pro 含 Community）；增强器读取 `theme.unstable_densityScale`。
- `enhanceDensity` 的约束：刻度是封闭集合（不能增删步骤）；必须在首次调用传入；对已增强主题重复调用会报错；应用后 `theme.unstable_densityScale` 可读；Data Grid 的 rowHeight、列头高、列头筛选高与复选框列宽仍以 JS 数字读取，以便虚拟化与密度因子计算。
- **列宽与数字**：默认 string/number 列宽 100px、最小 50px。number 列自动右对齐且 `valueFormatter` 做本地化千分位，但 **`font-variant-numeric: tabular-nums` 不是默认**，MUI 文档在自定义列示例中用手写 `sx` 打开。`valueFormatter` 的结果默认只用于显示，不参与排序/过滤。
- **数据网格布局数值**：默认行高 52、列头 56；行/列虚拟化缓冲各 `150px`；`pageSizeOptions=[25,50,100]`；排序循环 `['asc','desc',null]`；`tabNavigation` 默认 `none`。
- **排版**：body1 16px/1.5 适合桌面表单，body2 14px/1.43 适合密集数据；MUI 没有 CJK 行宽或最大字数约束，caption 12px 仍偏小；数字/料号需自行使用等宽字体与 tabular-nums。

→ **顺码裁决**：MUI 的“全局密度增强器”方向正确，但默认值太松（52px 行、32px 触控）。顺码取“封闭步长 + touchTarget/iconSize 派生 + 只改容器间距”的思想，把主操作固定在 48px、列表行 48–52px、数字列强制右对齐 + 等宽数字。

## 7. 可访问性

- **标准与证据等级**：官方 2026 年发布的是面向 **WCAG 2.2 Level A/AA** 的 VPAT 风格自评估（`@mui/material@9.6.0`），状态为“Draft — partial coverage”。只评估了 **13 个组件**（Accordion、AccordionSummary、Avatar、Button、Checkbox、CircularProgress、LinearProgress、Radio、RadioGroup、Switch、TextField、ToggleButton、ToggleButtonGroup）；Select、Autocomplete、Dialog、Menu、Table、Tabs、Slider、Tooltip、Snackbar、Drawer 均未评估。共 32 条准则：27 Supports / 5 Partially Supports / 0 Does Not Support；尚未做辅助技术实测，也未经第三方审计。
- **自评估暴露的 5 个缺口**：1.4.11 非文本对比（默认焦点只靠 ripple/背景色，对比度未测）；1.4.3/1.4.11 调色板（部分默认色不达标，TextField 的 placeholder 约 2.55:1、聚焦 primary label 约 4.04:1）；1.4.1 仅靠颜色（ToggleButton 选中态）；4.1.3 状态消息（Button loading、Progress、TextField error 不自动播报）；2.2.2 无限动画不可暂停（indeterminate progress）。官方强调“An application built with Material UI is not automatically accessible.”
- **焦点环（v9.4 起）**：`createTheme({ focusVisible: true })` 对所有 ButtonBase 派生组件启用键盘焦点环：**2px solid `palette.primary.main`，outline-offset 2px**。内嵌指示器默认 offset **-2px**；Tab 至少内缩 6px，4px 以内描边不会压到选中指示条。AppBar/Alert/SnackbarContent 会加一层与背景同色的 box-shadow 以防描边被背景吞掉。要替换成 box-shadow 环时用 `outlineColor: 'transparent'`，**不要 `outline: 'none'`**：强制颜色模式下浏览器会剥掉 box-shadow，透明 outline 才会以系统色重现。两色环最多用“outline + 单层 box-shadow”，多段 box-shadow 不支持。
- **强制颜色（v9.1 起）**：`enhanceHighContrast(theme)` 为组件注入 `@media (forced-colors: active)` 覆盖，使用 9 个系统颜色 token：`GrayText`、`ActiveText`、`SelectedItem/SelectedItemText`、`Highlight/HighlightText`、`ButtonBorder`、`ButtonText`、`Canvas`；成对 token 必须一起改。
- **目标尺寸**：自评估没有对 SC 2.5.8（24×24）作任何声明；默认 small 控件低于 44px，也低于常见工业触控底线。v9.6 `enhanceDensity` 才明确：small 尺寸控件最小目标 24×24，Button/IconButton/ToggleButton/PaginationItem/Chip 等用透明 `::before` 扩大命中区；但这只是 WCAG AA 底线，不是触屏舒适线。
- **键盘**：Data Grid 默认 `tabNavigation='none'`，可设 `content/header/all`；方向键在单元格间移动，Home/End 到本行首尾，Ctrl+Home/End 到首末单元格，PageUp/PageDown 翻页，Space 下一页（分组单元格上则展开/折叠），Shift+Space 选行，Shift+方向键扩选，Ctrl+A 全选，Ctrl+Enter 打开列菜单，Enter 排序，Shift+Enter 多列排序。Menu/Tabs 用 roving tabindex；v9 让 Enter/Space 产生冒泡 click 并引入 `nativeButton` 标明原生替代按钮。
- **读屏与语义**：TextField、Button、Tabs 等提供基础 name/role/state；但动态状态播报（4.1.3）需应用自行加 `aria-live`；`role="rowheader"` 可标行头并随列虚拟化保留挂载；自定义 `renderCell` 要自行管理 `params.tabIndex`。
- **减弱动效**：v9.1 主题级三档（见第 5 节），默认 `never`，需要业务主动设为 `system`。

→ **顺码裁决**：MUI 的自评估是“证据驱动”的好样板：逐条准则、逐组件、明确作者责任。但它的实际无障碍水位不足以直接照搬；顺码应把 `focusVisible` 式 2px 环升级为 3px/2px 偏移，把强制颜色纳入令牌，把“动态状态播报”列为组件验收项。

## 8. 反模式

- **把“高密度主题”全局套上**：官方 Density 指南明确警告可能伤害体验；MUI Core 没有全局 density，只有 Data Grid 才有一等 density 属性。
- **在热路径里用动态 `sx` 对象**：每次渲染生成新的 `StyleSheet` 规则，frequent updates 会触发样式重算；官方建议改用内联 CSS 变量，且要用 CSP 允许 `style-src-attr`。
- **把默认主题当 AA 达标**：`contrastThreshold=3` 只保证 3:1；placeholder、聚焦 label、outlined 边框都有已知不达标项，需要自行调色并复测。
- **用 ripple 或背景色充当唯一焦点指示**：默认焦点是非文本对比 1.4.11 的主要缺口；不开启 `focusVisible` 就等于把键盘可达性交给主题运气。
- **`outline: none`**：强制颜色模式下直接失去焦点指示；正确做法是 `outlineColor: transparent` 保留系统 outline 的落点。
- **只靠颜色表达选中**：ToggleButton 的 primary/error/info/success 选中态被官方列为 1.4.1 部分支持；必须叠加图标/形状/文字。
- **用 slots 破坏语义 HTML**：`component="div"` 替换 Button、块元素塞进行内元素、删除 Dialog 标题等，都会绕过组件原本的可访问性。
- **在 `enhanceDensity` 之后再用 `createTheme(enhancedTheme, { components })` 覆盖**：数组不合并，会静默丢掉该 slot 的密度输出；`styleOverrides` 应放进增强前的主题，或用回调读 `theme.spacing('medium')`。
- **误用 `theme.palette.mode === 'dark'`**：会导致 SSR 闪烁和 CSS 变量主题失效；应改用 `theme.applyStyles('dark', ...)` 与 `InitColorSchemeScript`。
- **为“零运行时”押注 Pigment CSS 或为“新设计系统”押注 Joy UI**：两者都处于 on hold，前者还是 alpha 且构建变慢；生产项目不应把路线图建在暂停项目上。
- **把 Data Grid 的 52px 行高和默认右对齐当作完整规范**：数字列没有默认 tabular-nums，列头/单元格对齐需 `headerAlign` 成对设置，自动行高不响应 density。

## 9. 工程代价

- **运行时与包体**：`@mui/material@9.6.0` 的 npm 解包体积约 **8.7MB / 2756 文件 / 12 个运行时依赖**；`@mui/x-data-grid@9.13.0` 约 **5.27MB / 2028 文件 / 8 个依赖**。默认样式引擎为 Emotion（`@emotion/react`、`@emotion/styled` 为 peer），组件挂载时注入样式；`sx` 每次出现新对象都要序列化并生成规则，但 CSS 变量主题能减少明暗切换时的样式重算。
- **构建期方案未成熟**：Pigment CSS 是构建期抽取、零运行时的方向，但仍是 alpha/on hold。官方给出的暂停理由是构建显著变慢、bug 多，修复需从 1.5 FTE 升到 3 FTE；迁移文档还列出仅支持 Next.js App Router（webpack v5，不支持 Turbopack）与 Vite、pnpm 不兼容、回调 ownerState 不支持、动态样式必须改 CSS 变量等限制。
- **浏览器与 React 基线**：v9 的浏览器目标是 Chrome 117、Edge 121、Firefox 121、Safari 17.0；peer 支持 React 17–19。对离线 Android WebView 项目，这套运行时和构建链都过重。
- **零依赖原生可借鉴的部分**：主题树/扁平 CSS 变量命名、明暗 `data-*` 切换、CSS `@layer` 顺序、焦点环与强制颜色 token、`enhanceDensity` 的 7 步 px 刻度 + `touchTarget/iconSize` 派生公式、Data Grid 固定行高/虚拟化缓冲/键盘表。这些都可以用一份 JSON 令牌 + 纯 CSS + 少量原生 JS 复刻。
- **不可直接迁移的部分**：React 组件树、Emotion 运行时、`sx` 处理器、`ownerState` 回调、MUI X 的列虚拟化/行虚拟化实现；原生版需要自己写虚拟列表和焦点管理，成本主要在边界条件（变高行、焦点回收、键盘路由）。

→ **顺码裁决**：不做 MUI 的移植，更不做缩小版 React 组件库；只复刻“静态令牌生成器 + CSS 变量 + 少量状态机”的骨架，确保首屏零运行时样式计算。

## 10. 审美取向与辨识度

- **视觉母题**：Material Design 2 的蓝色 primary `#1976d2`、Roboto、4px 圆角、三层 elevation 阴影、ripple、全大写 button、8px 网格与密排 Data Grid。其辨识度来自“表面 + 阴影 + 蓝色动作色 + 触感 ripple”，而不是 M3 的色调层或 Expressive 动效。
- **气质**：完整、稳妥、企业后台、可快速交付；默认状态偏“桌面 Web 应用”，不是车间现场设备。MUI 9 的无障碍增强（2px outline、forced-colors）与密度增强都是补丁式收敛，不改变 M2 骨架。
- **辨识度风险**：用 MUI 默认主题的项目会高度同质化；反过来，彻底换皮后 MUI 的“Material 识别”也只剩 ripple 和阴影，说明它的皮相与结构可以分离。
- **对顺码的启示**：顺码的辨识度应来自“扫描即确认的节奏、强光可读的对比、等宽料号与逐件状态”，而不是复制 Material 的蓝色和浮起。MUI 的 `focusVisible`/高对比/密度数值可作为工程底稿，视觉必须重新做。

## 11. 对顺码的可借鉴清单 Top 8

| # | 机制 / 取值 | 顺码用法设想 | 风险 |
|---|---|---|---|
| 1 | **主题扁平为 CSS 变量**：`theme.vars.palette.primary.main` → `var(--mui-palette-primary-main)`，spacing/shape/typography 同理；明暗变量同时生成 | 令牌 JSON 生成 `--pf-*` 变量，`:root[data-theme]` 切换；组件只写 `var(--pf-*)`，全局换肤零 JS | 变量数量膨胀；旧 WebView 对 `color-mix`/OKLCH 支持不齐，要有 fallback |
| 2 | **全局密度增强器**：7 步 `4/8/12/16/24/32/48` + `touchTarget=32`/`iconSize=16`，派生 small 28、large 44、表行 36/40 | 取“封闭刻度 + 两常量”思路，改成 `touchTarget=48`/`iconSize=24`，派生 44/48/56；仅调容器间距，不缩字号与触控盒 | API 在 MUI 仍是 unstable；原生实现需同步 JS 常量与 CSS 变量，虚拟列表行高必须一致 |
| 3 | **Data Grid 密度三档 + 因子**：稳定版 0.7/1.0/1.3，默认行高 52、列头 56；可用 `density` 或 `initialState.density` 控制 | 顺码列表设 44/48/56 三档（或 comfortable/compact 两档），用 `data-density` 管容器，行高由 JS 常量与 CSS 共同读取 | 变高行/自动高度无视 density；改密度必须重算虚拟滚动定位 |
| 4 | **数字列语义**：`type:'number'` 自动右对齐 + `toLocaleString()`，但 tabular-nums 需手写；列宽 100 / 最小 50 | 数量、批次、格位一律右对齐 + 等宽数字；显示与排序值分离；建立 `type` 元数据驱动列渲染 | `toLocaleString` 受系统 locale 影响；等宽字体对 CJK 混排宽度、选型要实测 |
| 5 | **slots / slotProps + ownerState**：root 与 interior slot；slotProps 可为 `(ownerState)=>props`；root props 冲突时 slotProps 胜，class/style 合并 | 原生组件用 `data-slot` 标出结构槽位，构建器按 slot 注入 props；DOM 结构与行为解耦，便于测试和换皮 | 过度抽象会变成自制框架；slot 替换可能破坏语义与焦点顺序 |
| 6 | **键盘焦点环**：`focusVisible:true` 时 2px solid primary + offset 2px；内嵌 -2px；两色环用 outline + 单层 shadow；强制颜色用透明 outline | 顺码用 3px 实线 + 2px 偏移；深色/浅色分别给高对比色；内嵌组件用负 offset；保留透明 outline 让 forced-colors 接管 | 负 offset 会被 `overflow:hidden` 裁切；圆角/列表行上要逐组件验证 |
| 7 | **强制颜色主题增强**：`enhanceHighContrast` 注入 9 个 system color token（Highlight、ButtonBorder、Canvas 等） | 为顺码的按钮、列表选中、输入、进度建立 `@media (forced-colors: active)` 覆盖；用系统色而非品牌色 | 需要成对覆盖背景/前景；部分属性会被浏览器强制剥离，必须实测 |
| 8 | **主题级 reducedMotion**：`never / system / always` 三档，动画直接到终态但生命周期回调仍触发；单组件可 opt-out | 顺码在 `data-motion="reduced"` 时统一把时长归零；数据提交永不依赖动画回调 | 误把 `onExited` 当业务完成信号；原生 transitionend 可能不触发（时长 0 或元素隐藏） |

## 2030–2040 演进预判

1. **设计系统会拆成“行为内核 + 令牌外壳”两层**。依据：MUI 把 Base UI 定为长期基础层，Material UI 的 NumberField 已改用 Base UI；同时 CSS 变量主题成为 Material UI 的主推主题方式。到 2030 年代，组件库不再独占视觉，视觉系统也不再自带行为实现。
2. **密度从组件属性升级为环境令牌**。依据：v9.6 `enhanceDensity` 把 `touchTarget/iconSize/7 步间距` 收成全局刻度，并支持区域级变量覆盖；`any-pointer: coarse` 已出现在 Base UI 的输入字号示例里。未来密度会按“粗指针/手套/强光/单手”自动切换，而不是由页面逐组件写 `size="small"`。
3. **运行时 CSS-in-JS 退场，静态 CSS + 运行时变量成为默认**。依据：Pigment CSS 因构建慢/bug 多被 MUI 暂停，维护者 2026 年公开判断 Tailwind CSS 与 CSS Modules 正在接管；MUI 自身在高频样式场景推荐内联 CSS 变量。未来主题系统更像“编译期令牌 + CSS custom properties”，不再是 JS 样式引擎。
4. **无障碍从“组件自评”变成“可验证合同”**。依据：MUI v9 以逐准则、逐组件的 WCAG 2.2 自我评估公开证据，明确标出 13 个已评组件与未评组件；v9.1 强制颜色、v9.4 焦点环、v9.6 24×24 兜底目标均按版本落地。未来采购与合规会要求可重复的测试证据，而非一句“支持 WCAG”。
5. **“给 AI 用的设计系统”与“给人用的设计系统”共用同一套机器可读契约**。依据：MUI 的 `slots`/`slotProps` 类型、CSS 变量扁平原语、Base UI 导出的 `*DataAttributes`/`*CssVariables` 类型和 `llms.txt` 都把状态与变量暴露成可枚举接口。到 2030 年代，设计令牌会同时服务人类设计与自动生成代码，文档的首要读者可能不再是人类。

## Sources

- MUI 版本总览（v9.6.0、v7 2025-03、v9 2026-04、v8 跳过）：https://mui.com/versions/
- 版本策略与 changelog（v9.6.0 2026-11-23；v8 跳过说明）：https://github.com/mui/material-ui/blob/v9.6.0/CHANGELOG.md
- Material UI 首页（40+ 组件、Material Design 2 定位）：https://mui.com/material-ui/
- 默认主题入口：https://mui.com/material-ui/customization/default-theme/
- 间距源码（8px 基数、参数规则）：https://github.com/mui/material-ui/blob/v9.6.0/packages/mui-system/src/createTheme/createSpacing.ts
- 断点源码（0/600/900/1200/1536、step=5）：https://github.com/mui/material-ui/blob/v9.6.0/packages/mui-system/src/createBreakpoints/createBreakpoints.ts
- 字阶源码（Roboto、14px、各 variant）：https://github.com/mui/material-ui/blob/v9.6.0/packages/mui-material/src/styles/createTypography.js
- 阴影源码（25 级）：https://github.com/mui/material-ui/blob/v9.6.0/packages/mui-material/src/styles/shadows.js
- zIndex 源码（1000–1500）：https://github.com/mui/material-ui/blob/v9.6.0/packages/mui-material/src/styles/zIndex.js
- 过渡源码（时长、曲线、auto-height）：https://github.com/mui/material-ui/blob/v9.6.0/packages/mui-material/src/styles/createTransitions.js
- CSS 变量主题生成源码（前缀、colorSchemes、selector、vars）：https://github.com/mui/material-ui/blob/v9.6.0/packages/mui-material/src/styles/createThemeWithVars.js
- CSS 变量主题使用文档：https://mui.com/material-ui/customization/css-theme-variables/usage/
- CSS 变量主题高级配置：https://mui.com/material-ui/customization/css-theme-variables/configuration/
- CSS 变量主题概览（HTML/FCP/TTI 取舍）：https://mui.com/material-ui/customization/css-theme-variables/overview/
- `sx` 文档（主题映射、响应式、性能建议）：https://mui.com/system/getting-started/the-sx-prop/
- slots / slotProps 文档：https://mui.com/material-ui/customization/overriding-component-structure/
- CSS layers 文档（@layer mui、五层顺序）：https://mui.com/material-ui/customization/css-layers/
- 调色板文档（主色、contrastThreshold=3、tonalOffset=0.2）：https://mui.com/material-ui/customization/palette/
- 过渡文档（时长/曲线/reducedMotion）：https://mui.com/material-ui/customization/transitions/
- 焦点可见文档（2px/2px、inner -2px、透明 outline）：https://mui.com/material-ui/customization/focus-visible/
- 无障碍自评估（WCAG 2.2 A/AA、13 组件、32 准则、5 部分支持）：https://mui.com/material-ui/getting-started/accessibility/
- 无障碍自评估原始 Markdown：https://mui.com/material-ui/getting-started/accessibility.md
- 组件级密度指南（size/margin/dense 与全局警告）：https://mui.com/material-ui/customization/density/
- `unstable_enhanceDensity` 文档（7 步刻度、touchTarget 32、iconSize 16、派生公式）：https://mui.com/material-ui/experimental-api/enhance-density/
- MUI X Data Grid 行高（默认 52px、改变量行忽略 density）：https://mui.com/x/react-data-grid/row-height.md
- MUI X Data Grid API 默认值（rowHeight 52、header 56、buffer 150、pageSizeOptions）：https://mui.com/x/api/data-grid/data-grid/
- MUI X Data Grid 列定义源码（number 右对齐、toLocaleString）：https://cdn.jsdelivr.net/npm/@mui/x-data-grid@9.13.0/colDef/gridNumericColDef.mjs
- MUI X Data Grid 密度源码（0.7/1.3 因子）：https://cdn.jsdelivr.net/npm/@mui/x-data-grid@9.13.0/hooks/features/density/densitySelector.mjs
- MUI X Data Grid 密度增强 PR（28/40/52px、叠加顺序）：https://github.com/mui/mui-x/pull/23799
- MUI X Data Grid 无障碍（键盘表、tabNavigation 四档）：https://mui.com/x/react-data-grid/accessibility.md
- MUI v9 升级指南（移除 API、浏览器目标）：https://mui.com/material-ui/migration/upgrade-to-v9/
- v9 无障碍/密度/焦点特性时间线（9.1/9.4/9.6 搜索结果与 changelog）：https://github.com/mui/material-ui/blob/v9.6.0/CHANGELOG.md
- Pigment CSS 迁移文档与状态：https://mui.com/material-ui/migration/migrating-to-pigment-css/ ；https://github.com/mui/pigment-css/discussions/424
- Joy UI 配色/变体与 CSS 变量架构（beta、on hold 背景）：https://v7.mui.com/joy-ui/customization/theme-colors/
- MUI 2026 路线（Joy UI on hold、Base UI 为长期基础层、Pigment CSS 暂停）：https://mui.com/blog/2026-and-beyond/
- Base UI Releases（1.0 2025-12-11；1.10.0 2026-12-18）：https://base-ui.com/react/overview/releases
