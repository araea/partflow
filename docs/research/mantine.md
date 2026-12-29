# Mantine 设计体系档案

> 调研日期：2026-12-29｜主基线：`@mantine/core` **8.3.18**（v8 末版，2026-03-17）｜对照：7.17.8、9.9.2、10.0.0-alpha.1
> 范围：`@mantine/core` 与 `@mantine/spotlight`；**DataTable 不在 core 内**，下文单列社区包 `mantine-datatable`。
> 取值口径：除注明“文档示例”外，均直接读取 8.3.18 tag 源码 / 默认主题 / 编译 CSS；v7.17.8 的默认主题与 v8 一致。

**版本边界（2025–2027）**
- 8.0.0：2025-05-05；8.3.18：2026-03-17（v8 最后版本）。8.x 相对 7.x 未改核心令牌，只拆分了全局样式入口（`baseline.css` / `default-css-variables.css` / `global.css`）。
- 9.0.0：2026-03-31，要求 React 19.2；`defaultRadius` 由 `sm`(4px) 改为 `md`(8px)；`light` 变体由透明 rgba 改为实色 CSS 变量。当前 latest 为 9.9.2（2026-12-24）。
- 10.0.0-alpha.1：2026-12-18；默认色板改 OKLCH、暗色 `primaryShade` 8→7、`autoContrast` 默认开启且阈值 0.3→0.2、新增 `--mantine-color-border` 等语义色。**这些是 2030 预判的证据，不是 v8 现状。**

## 1. 设计哲学与定位

**一句话**：面向 React 的“默认即规范、但处处可覆盖”的组件库——以**主题对象 → CSS 变量 → data-* 状态属性 → Styles API** 四段契约，把视觉决策收敛为可检查、可替换的工程接口。

3 条原则：
1. **默认值就是设计系统**：默认主题给出完整闭环（14 个 10 阶色板、5 档间距/圆角/字阶、双模式 `primaryShade`），产品先用默认值，再按需 `createTheme` 深度合并覆盖。
2. **运行时 CSS 变量优先**：不依赖构建期 CSS-in-JS；主题在 `MantineProvider` 中解析为 `--mantine-*`，用 `[data-mantine-color-scheme]` 切换明暗，可被纯 CSS/CSS Modules 消费。
3. **原语组合 + 状态外显**：`Box` 的 54 个 style props、`component` 多态、复合组件（`AppShell.Header`、`Table.Thead`、`Spotlight.Action`）与 `data-*` 修饰符，让样式按“组件名 + 部件 + 状态”定位，而不是按 DOM 层级。

定位补充：Mantine 核心库只交付 MIT 组件与 hooks；页面模板/区块（Mantine UI）与 DataTable 属独立生态，核心库刻意不捆绑数据网格与业务页面。

## 2. 度量体系

| 类别 | v8 精确取值（默认 16px 根字号） | 说明 |
|---|---|---|
| 间距 `spacing` | `xs 10`、`sm 12`、`md 16`、`lg 20`、`xl 32` px | 命名档而非线性刻度；v7.17.8 同为 10/12/16/20/32（旧资料常误记 lg=24） |
| 圆角 `radius` | `xs 2`、`sm 4`、`md 8`、`lg 16`、`xl 32` px | v8 `defaultRadius='sm'` 即 4px；v9 改为 `md`=8px |
| 字号 `fontSizes` | `xs 12`、`sm 14`、`md 16`、`lg 18`、`xl 20` px | 仅 5 档；正文默认 16px |
| 行高 `lineHeights` | `xs 1.4`、`sm 1.45`、`md 1.55`、`lg 1.6`、`xl 1.65` | 与字号同键配对 |
| 字重 `fontWeights` | `regular 400`、`medium 600`、`bold 700` | **没有 500**；`medium` 实为 600，强调更强 |
| 标题 `headings` | h1 34/1.3、h2 26/1.35、h3 22/1.4、h4 18/1.45、h5 16/1.5、h6 14/1.5；字重 700 | 标题字号与正文 5 档不同键，h2–h6 较克制 |
| 阴影 `shadows` | `xs` 为 2 层叠加，`sm–xl` 为 3 层叠加；`xs` = `0 1px 3px rgba(0,0,0,.05), 0 1px 2px rgba(0,0,0,.1)` | sm/md/lg/xl 的第二层分别为 `0 10px 15px -5px`、`0 20px 25px -5px`、`0 28px 23px -7px`、`0 36px 28px -7px`，透明度 .05/.04 |
| z-index | `app 100`、`modal 200`、`popover 300`、`overlay 400`、`max 9999` | **不随主题可配**，是固定 CSS 变量；overlay 层级高于 popover 需注意 |
| 断点 | `xs 36em`(576)、`sm 48em`(768)、`md 62em`(992)、`lg 75em`(1200)、`xl 88em`(1408) | 用 `em`，随用户根字号缩放；与 Chakra 的 px 断点不同 |
| Button 高度 | `xs 30`、`sm 36`、`md 42`、`lg 50`、`xl 60` px；默认 `sm`=36 | 水平内边距 14/18/22/26/32px；`compact-*` 高度 22/26/30/34/40px，内边距 7/8/10/12/14px |
| ActionIcon 尺寸 | 18 / 22 / 28 / 34 / 44 px；默认 `md`=28 | `size="input-{sm|md|lg}"` 可切到 36/42/50px；默认 28px **远低于触控目标** |
| Input 高度 | 30 / 36 / 42 / 50 / 60 px；默认 `sm`=36 | 纵向 padding 5/6/8/10/13px；单行 line-height = 高度 − 2px；圆角取 `theme.defaultRadius` |
| Drawer 宽度 | `xs 320`、`sm 380`、`md 440`、`lg 620`、`xl 780` px；默认 `md` | 支持 bottom/top 时高度为宽度变量 |
| Spotlight | 面板宽 600px、`yOffset 80`、`maxHeight 400`（仅 `scrollable` 时生效）、overlay 透明度 .35 + blur 7px | `limit` 默认 Infinity，官方建议 5–7 条 |
| 触控目标 | **无 44×44 下限**；Button md 42、Input md 42、ActionIcon xl 44 | 组件库以桌面指针为主；工业触控必须显式用 ≥48px 或重定义尺寸变量 |

## 3. 令牌架构

**默认主题对象**（`default-theme.ts`）：`scale:1`、`fontSmoothing:true`、`focusRing:'auto'`、`white:'#fff'`、`black:'#000'`、`colors`、`primaryShade:{light:6,dark:8}`、`primaryColor:'blue'`、`variantColorResolver`、`autoContrast:false`、`luminanceThreshold:0.3`、`fontFamily`（系统字体栈）、`fontFamilyMonospace`、`respectReducedMotion:false`、`cursorType:'default'`、`defaultGradient:{from:'blue',to:'cyan',deg:45}`、`defaultRadius:'sm'`、`activeClassName:'mantine-active'`、`focusClassName:''`、`headings`、`fontSizes`、`lineHeights`、`fontWeights`、`radius`、`spacing`、`breakpoints`、`shadows`、`other:{}`、`components:{}`。

**颜色系统**：
- 默认 14 组：`dark、gray、red、pink、grape、violet、indigo、blue、cyan、teal、green、lime、yellow、orange`；每组 **10 阶 0–9**（open-color 系），高阶更深。
- `gray[0..9]` = `#f8f9fa #f1f3f5 #e9ecef #dee2e6 #ced4da #adb5bd #868e96 #495057 #343a40 #212529`；`dark[0..9]` = `#C9C9C9 #b8b8b8 #828282 #696969 #424242 #3b3b3b #2e2e2e #242424 #1f1f1f #141414`。
- 关键 6 阶：blue `#228be6`、cyan `#15aabf`、teal `#12b886`、green `#40c057`、yellow `#fab005`、orange `#fd7e14`、red `#fa5252`、pink `#e64980`、violet `#7950f2`。
- `primaryColor` 必须是 `theme.colors` 的键（不能直接给十六进制）；`primaryShade` 可统一取 0–9，也可按明暗分别取（默认 light 6 / dark 8）。`color` prop 支持 `blue`、`blue.5` 或任意 CSS 颜色；支持 HEX/RGB/HSL/OKLCH；可加第 11 阶。
- 辅助：`colorsTuple()` 生成/复制 10 阶；`virtualColor({name, light, dark})` 生成随模式切换的虚拟色；`autoContrast:false` 默认不自动判黑/白字，阈值 0.3 仅在启用后生效。
- `variantColorResolver({color, variant, gradient, theme})` 返回 `{background, hover, color, border}`。默认 `filled` 悬停压暗 10%（文档例 `#C3FF36`→`#B0E631`）；`light` 背景为 10% alpha、悬停 12% alpha、文字取主色；`outline` 边框主色、悬停 5% alpha；Button 支持 8 种 variant：`filled/light/outline/transparent/white/subtle/default/gradient`。

**CSS 变量解析器（`cssVariablesResolver`）与运行时变量**（`MantineProvider` 运行时注入 `<style>`）：
- 色阶：`--mantine-color-{name}-0…9`；主色别名：`--mantine-primary-color-{0..9}`、`--mantine-primary-color-filled`、`-filled-hover`、`-light`、`-light-hover`、`-light-color`。
- 变体族（以 blue 为例）：`--mantine-color-blue-filled`=`var(--mantine-color-blue-6)`、`-filled-hover`=blue-7、`-light`=`rgba(34,139,230,.1)`、`-light-hover`=`rgba(...,.12)`、`-light-color`=blue-6、`-outline`=blue-6、`-outline-hover`=`rgba(...,.05)`。
- 语义色（light）：`--mantine-color-text`=black、`--mantine-color-body`=white、`--mantine-color-dimmed`=gray-6、`--mantine-color-default-border`=gray-4、`--mantine-color-disabled`=gray-2、`--mantine-color-disabled-color`=gray-5、`--mantine-color-placeholder`=gray-5、`--mantine-color-error`=red-6、`--mantine-color-success`=teal-8、`--mantine-color-anchor`=primary-6。dark：body=dark-7、dimmed=dark-2、default-border=dark-4、disabled=dark-6/dark-3。
- 其他族：`--mantine-font-family`、`--mantine-font-size-{xs…xl}`、`--mantine-line-height-{...}`、`--mantine-h1-font-size…`、`--mantine-spacing-{xs…xl}`、`--mantine-radius-{xs…xl}`、`--mantine-radius-default`、`--mantine-shadow-{xs…xl}`；z-index 5 个为固定值。
- 组件局部变量：`--button-height/-padding-x/-fz/-radius/-bg/-hover/-color/-bd`、`--ai-size/-radius/-bg/-hover/-bd`、`--input-height/-padding/-bd/-fz/-radius`、`--table-vertical-spacing/-horizontal-spacing/-border-color/-striped-color`、`--drawer-size`、`--overlay-bg/-filter/-radius/-z-index`。

**运行时主题**：
```ts
const resolver: CSSVariablesResolver = (theme) => ({
  variables: { '--app-touch': '48px' },              // 与模式无关
  light: { '--mantine-color-deep-orange': '#E17900' },
  dark:  { '--mantine-color-deep-orange': '#FC8C0C' },
});
```
- `MantineProvider` 默认 `withCssVariables=true`、`cssVariablesSelector=':root'`+`:host`、`deduplicateCssVariables=true`（与默认主题相同的变量不输出）、`defaultColorScheme='light'`、`getRootElement=()=>document.documentElement`；通过 `data-mantine-color-scheme` 属性切换，默认 manager 存 localStorage，`forceColorScheme` 可强制。
- v8 将样式拆为 `baseline.css`（最小重置）、`default-css-variables.css`（默认变量）、`global.css`（全局类）；`styles.css` 仍一次引入。
- **演进信号**：v9 把 `light` 变体从 alpha 改为实色变量；v10 alpha 引入 `--mantine-color-border/-subtle`、`--mantine-color-surface-page/-panel`、`--mantine-color-focus-ring` 等语义变量，组件不再直接引用 `gray-N/dark-N`。这是“色阶 → 语义角色”的明确迁移。

## 4. 组件语法

**状态模型**：一个组件 = 稳定基类 + 有限状态 `data-*` 修饰符。源码可查：`data-variant`、`data-size`、`data-disabled`、`data-loading`、`data-active`、`data-selected`、`data-expanded`、`data-position`、`data-block`、`data-with-left-section`/`data-with-right-section`、`data-opened`、`data-tabular-nums`、`data-with-table-border`、`data-offset-scrollbars`。CSS 写法为 `&[data-disabled]`，而不是层层父子选择器。

**Styles API 与覆盖层级**（由外到内）：
1. 组件 props（`variant/size/color/radius`）→ 生成局部 CSS 变量；
2. `classNames`、`styles`、`vars`、`attributes`、`unstyled`、`mod`，按部件选择器（如 Button：`root/loader/inner/section/label`）映射；静态类为 `.mantine-Button-root`；
3. `theme.components.Button = Button.extend({ defaultProps, classNames, styles, vars })` 全局改默认值；
4. `styles` 为内联样式，优先级高且不能写 `:hover`/媒体查询；官方建议优先 `classNames`/`vars`。

**variant / size 约定**：
- Button：8 variant；尺寸 `xs–xl` 与 `compact-xs–compact-xl`；默认 `filled`、`sm`；`radius` 缺省取 `theme.defaultRadius`；`leftSection/rightSection` 存在时对应侧 padding 除以 1.5；`loading` 禁用交互并在中央叠 Loader，Loader 尺寸 = 按钮高 / 1.8。
- ActionIcon：默认 `filled`、`md`(28px)，`size="input-md"` 可对齐输入框；Select/Autocomplete 等基于 Combobox，`checkIconPosition` 默认 left、`openOnFocus` 默认 true、`allowDeselect` 默认 true。
- **表单**：`TextInput/Select/...` 统一 `label`、`description`、`error`、`withAsterisk`、`required`；`Input.Wrapper` 通过 context 注入 `aria-describedby`，`Input` 收到 `error` 时设 `aria-invalid=true`。所有输入尺寸与按钮共用 30/36/42/50/60 阶梯。
- **列表/表格**：core `Table` 提供 `data` 属性（caption/head/foot/body）与复合子组件；默认 `withRowBorders=true`、`verticalSpacing=7`px、`horizontalSpacing` 回退 `--mantine-spacing-xs`=10px；`striped` 默认关、`highlightOnHover` 默认关、`stickyHeader` 可配偏移；`tabularNums` 显式开启 `font-variant-numeric: tabular-nums`（**默认关**）。大表用 `Table.ScrollContainer` + `@tanstack/react-virtual`。
- **弹层**：Modal 默认 `withinPortal`、`lockScroll`、`trapFocus`、`returnFocus`、`closeOnEscape`、`closeOnClickOutside` 全为 true，`zIndex=200`；Overlay 默认 `backgroundOpacity .6`、`blur 0`、`zIndex 200`。Popover 默认 `offset 8`、`arrowSize 7`、`arrowOffset 5`、`flip/shift` 开启、`transition=fade 150ms`。Tooltip 默认 `offset 5`、`arrowSize 4`、`duration 100ms`、仅 hover 触发。Menu 默认 `trapFocus=true`、`loop=true`、`closeDelay=100ms`。
- **导航/壳层**：`AppShell` 以配置对象声明区域，官方 Basic 示例取 `header={{height:60}}`、`navbar={{width:300, breakpoint:'sm', collapsed:{mobile,desktop}}}`（height/width 数字转 rem；并非组件强制默认值）；视口小于 breakpoint 时导航宽度强制 100%；`padding` 默认 0，必须用 `padding` 而非 `p`（参与偏移计算）；`layout='default'|'alt'`、`mode='fixed'|'static'`，支持 `useAppShellResize`。没有内置全屏路由/命令面板。
- **Spotlight（`@mantine/spotlight`）**：复合 API `Spotlight.Root/Search/ActionsList/Action/ActionsGroup/Empty/Footer`；默认 `shortcut='mod + K'`、`size 600`、`yOffset 80`、`zIndex=max(9999)`、`overlayProps={backgroundOpacity:.35, blur:7}`、`transitionProps={duration:200, transition:'pop'}`、`clearQueryOnClose=true`、`closeOnActionTrigger=true`。动作数据 `{id,label,description,onClick,leftSection,keywords}`；默认按 label/description/keywords 过滤；上下键移动并写 `data-selected`；`scrollable` 时才启用 `maxHeight 400`；`withAria` 控 ARIA 属性。
- **DataTable 边界**：`@mantine/core` 没有 DataTable。社区 `mantine-datatable` 8.3.13 对应 Mantine 8.x（9.9.3 对应 Mantine 9），功能含分页、排序、Gmail 式 Shift 连选、行展开/嵌套、列固定/拖拽/显隐/改宽、加载与空态；`idAccessor` 默认 `'id'`、`selectionTrigger='checkbox'`、`paginationSize='sm'`、`noRecordsText='No records'`。它依赖 Mantine core，**不是零依赖原语**。

## 5. 动效规律

- 基础 `Transition`：默认 `duration=250ms`、`exitDuration=duration`、`timingFunction='ease'`；预置 fade、slide、scale、pop 等；`transitionProperty` 可定制。
- 组件默认值（8.3.18 源码）：Modal `200ms fade-down`；Popover `150ms fade`；Tooltip `100ms fade`；Spotlight `200ms pop`；Drawer 按方向 slide（左侧为 `slide-right`），继承 250ms；Button loader `150ms`、按下 `translateY(1px)`（`mantine-active`）；Menu 关闭延迟 `100ms`。
- 时长梯度：100ms（Tooltip）/ 150ms（Popover、loader）/ 200ms（Modal、Spotlight）/ 250ms（Transition、Drawer）；曲线只用 `ease`。没有统一的 duration/easing 令牌表，数值散落在组件默认 props。
- **reduced-motion：默认不尊重**。`theme.respectReducedMotion` 默认 `false`；设为 true 后 provider 在根元素加 `data-respect-reduced-motion="true"`，`Transition` 和 `Collapse` 检测 `prefers-reduced-motion` 后把时长归零；CSS 规则为 `[data-respect-reduced-motion] [data-reduce-motion] { transition:none; animation:none }`。
- 覆盖并不完整：源码中仅 `Spoiler` 标了 `data-reduce-motion`；Accordion 200ms、Burger 300ms、Progress 100ms、Skeleton/ScrollArea 等纯 CSS 过渡不在该规则内。要“全站关动效”，必须另写全局媒体查询。
- 结论：可借“组件级时长档 + Transition 状态机 + 可零化”机制；不能照抄“默认关闭 reduced-motion”的取舍。

## 6. 信息密度与排版策略

- 默认密度偏“桌面中等”：Button sm 36、md 42；Input sm 36、md 42；Table 行高约 `7+7+24.8`（16px×1.55）≈ 39px，加上边框约 40px；比很多后台模板更紧凑，但仍不是工业“6 英寸屏一屏 15 行”的密度。
- 没有 `density` 属性或 comfortable/compact 切换；靠 `compact-*` 按钮尺寸、`--table-vertical-spacing` 覆写、统一 `theme.scale`（默认 1，rem 换算倍率）做整体缩放。DataTable 也没有 density 属性。
- 排版：系统字体栈（`-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif, Apple Color Emoji, Segoe UI Emoji`），无内置 CJK 字体；等宽栈为 `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, ...`。仅有 3 个字重（400/600/700），层级靠字号+字重而非颜色层级。
- 数据展示：`tabularNums` 在 Table 上是 opt-in；数字/条码/数量列必须自己开启。支持 `stickyHeader` + `Table.ScrollContainer`，大数据量不自带虚拟化。
- 适用判断：Mantine 的“中等密度 + 5 档字阶 + 3 字重”可作顺码的**上限参考**；顺码还应增加 12px 辅助、14px 正文、16–20px 主数据三档，并强制数字等宽。

## 7. 可访问性

- **焦点环**：`theme.focusRing` 三态 `auto`（默认，`:focus-visible`）/`always`（`:focus`）/`never`（不推荐）。全局类：`.mantine-focus-auto` 用 `outline: 2px solid var(--mantine-primary-color-filled); outline-offset: 2px`；Input 默认 `outline:none` 改边框色，部分包装器用 `:focus-within` 2px 环。`focusClassName` 可注入自定义类并覆盖前两者（Input 除外）。
- **键盘**：Modal/Drawer/Menu 默认 focus trap、Escape 关闭、关闭后归还焦点；Popover 支持 flip/shift；Spotlight 上下键选择、Escape/trapFocus/returnFocus；Select/Combobox 支持键盘导航。Menu `loop=true`，Tab 行为由 focus trap 接管。
- **读屏**：输入错误自动 `aria-invalid` + `aria-describedby`；Table 保留原生 `<table>` 语义；Spotlight `Search` 的 `withAria` 可加 combobox/listbox 关系；Tooltip 默认只 hover，读屏可达性需另加 `events` 或可见标签。
- **目标尺寸**：无最低尺寸断言；ActionIcon 默认 md 28px（低于 WCAG 2.2 AA 的 24px 仅余 4px，也远低于 44px 触控建议）。Button xs/sm 30/36px 同样偏小。工业场景必须把“可点击区域 ≥ 48px”写进组件约束，不能用库默认。
- **对比度**：`autoContrast:false` 默认不自动换黑白字；`dimmed`=gray-6 `#868e96` 在白底约 3.3:1，仅适合次要信息，不适合强光下的关键文本；`placeholder` gray-5 更低。需要 ≥4.5:1 时改用 gray-7/8 或自定义语义变量。
- **强制颜色**：编译 CSS 中未发现 `forced-colors`/`prefers-contrast` 专用规则；依赖原生 outline/语义色，Windows 高对比模式需逐组件实测。
- **减动效**：见第 5 节——默认关闭且覆盖不完整，是可访问性的明显短板。

## 8. 反模式

- 把 `ActionIcon` 默认 md（28px）或 Button `compact-*`（22–30px）用作扫码工位主操作，手指/手套必误触。
- 设 `focusRing:'never'`，或只依赖 `:focus-visible`：扫码枪键盘楔入、触屏点击后焦点不可见，逐件确认场景会丢焦点。
- 用 `primaryShade` 写死单档：light 6 / dark 8 默认不同；在 CSS 里硬编码 `blue-6` 会在暗色下对比不足。应引用 `--mantine-primary-color-filled` 等变体变量。
- 覆盖 `colors` 时给不足 10 阶、把 `primaryColor` 写成十六进制，或默认 `autoContrast:false` 下用 `filled` 浅色（yellow/lime）配白字。
- 用 `styles` 内联覆盖伪类/媒体查询，导致 `!important` 蔓延；应走 `classNames`/`vars`。
- 依赖默认 `respectReducedMotion:false`，或以为设了 true 就全站生效（纯 CSS 过渡仍会动）。
- 把 `mantine-datatable` 当成 `@mantine/core` 内置组件，或版本不配对（DataTable 8.x 只配 Mantine 8.x）。
- 用 `Table` 的 `verticalSpacing=7` 默认值做高密度列表而不覆写；数字列忘开 `tabularNums`，条码/数量跳动。
- 叠层只用 portal 默认 z-index：popover 300 < overlay 400，Modal 内再开 Popover 或嵌套 Modal 时需核对层级；Spotlight 直接 9999 会压过业务弹层。
- 把 `light` 变体 rgba 当稳定视觉；v9 已改为实色变量，升级会产生像素级视觉漂移。

## 9. 工程代价（对零依赖原生的可借鉴性）

- **运行时形态**：v7 起 Mantine 已去掉 Emotion 运行时 CSS-in-JS，改为预编译 CSS Modules + CSS 变量；运行时只注入主题变量 `<style>`（`MantineProvider` 内 `MantineCssVariables`）。依赖 React 及少量小包（`@mantine/hooks`、`clsx` 等），不是零依赖，但**令牌层是纯 CSS/JS 可移植的**。
- **可直接移植（成本低）**：10 阶色板数据；`cssVariablesResolver` 的三桶模型（variables/light/dark）与 `data-mantine-color-scheme` 根属性；`--mantine-color-{name}-{filled,light,outline,...}` 别名生成器；组件尺寸表（30/36/42/50/60）与 `--button-height` 模式；`data-*` 状态修饰符；`tabularNums`。
- **需自写（成本中）**：焦点环混合策略（`:focus-visible` + Input 边框 + `:focus-within`）；reduced-motion 全站关闭（比 Mantine 做得更彻底）；触摸目标约束；高对比/强制颜色。
- **不可直接搬（成本高）**：React 多态 `factory`、Styles API 运行时合并、focus trap/portal/浮层定位（Floating UI 逻辑）、虚拟化表格。这些是行为实现而非设计令牌。
- **体量判断**：若只借令牌+状态约定，静态 CSS 约 300–500 行 + 一个 60–100 行的 CSS 变量生成函数即可；若连组件行为都借，需引入 React 体系，与顺码零依赖 WebView 目标冲突。**建议只借契约，不借运行时。**

## 10. 审美取向与辨识度

- 视觉签名：open-color 的中性灰 + 默认蓝 `#228be6`；4px 默认圆角、1px 浅灰边框、三层柔和阴影；`light` 变体是 10% 主色薄雾；36px 的紧凑控件与 16px 正文形成“轻量 SaaS 后台”观感。换主色后仍有明显 Mantine 味：**圆角克制、明暗对称、状态靠浅色底与细边**。
- 辨识度来源不是某个组件，而是**尺度一致性**：所有色有 10 阶、所有尺寸有 5 档、所有状态有 data 属性。对工业产品来说，这套“可枚举、可检查”的秩序比它实际的长相更值得学。
- 顺码应拒绝的部分：柔和多层阴影（强光下糊）、10% alpha 浅底（车间反光/低对比屏幕上发灰）、默认蓝与 open-color 的消费级气质、system 字体栈对中文/数字字形的不可控。保留：低圆角（顺码可进一步压到 2–4px）、单一主色 + 有限状态色、字号/字重层级克制、明暗/高对比双套语义变量。

## 11. 对顺码的可借鉴清单 Top 8

| # | 机制与精确取值 | 顺码用法设想 | 风险 |
|---|---|---|---|
| 1 | **10 阶色板 + 双档 primaryShade**（light 6 / dark 8；`filled/light/outline` 别名由 resolver 生成） | 为 OK/NG/WARN/INFO/OFFLINE 各建 10 阶，再用语义角色 `status.ok.solid/subtle/fg` 暴露；亮/暗/强光三套只换映射，不改组件 | 色阶过多导致用法失控；必须配对比度测试，浅底紫/黄在强光下失效 |
| 2 | **CSS 变量三桶 resolver**（`{variables, light, dark}`；`:root` + `:host`；`data-mantine-color-scheme`；默认去重） | 编译期生成 `tokens.css`，运行时切 `data-pf-theme="workshop|dim|high-contrast"`；`--pf-touch` 等设备变量放 variables 桶 | 运行时注入首屏闪烁；需静态回退与 CSP nonce；变量命名不统一会膨胀 |
| 3 | **data-* 状态修饰契约**（`data-active/selected/disabled/loading/expanded/position`，一基类多修饰） | 扫码行状态：`data-scan="pending|ok|ng"`、`data-sync="queued|synced|failed"`；CSS 只写属性选择器，JS 只改属性，便于逐件确认动画/颜色/图标联动 | 状态命名漂移；必须冻结有限状态表与互斥规则，禁止组件私造属性 |
| 4 | **控件尺寸阶梯与局部变量**（Button 30/36/42/50/60；`--button-height/-padding-x/-fz`；Input 同阶梯） | 重定义顺码触控阶梯为 44/48/56/64px，用 `--pf-control-h` 驱动按钮/输入/扫码框；primary 仅允许 ≥48 | 误用 22–40px 的 compact/sm；不同页面自己写高度破坏一致性 |
| 5 | **焦点环契约**（2px 实线主色 + 2px offset；`:focus-visible`；`focusRing: auto/always/never`） | 扫码输入框常驻 2px 内环 + `:focus-within` 外环；键盘/扫码枪/触屏均可见；错误态换红色 2px 环 | 只抄 `:focus-visible` 会在触屏/扫码枪场景丢焦点；常驻双环在密集表格中可能过重 |
| 6 | **叠层时长档 + 状态机**（Tooltip 100 / Popover 150 / Modal 200 fade-down / Spotlight 200 pop / 基础 250 ease；overlay .35+blur 7） | 确认弹层 160ms 淡入+8px 上移，错误/NG 反馈 100ms 内出现；全局 `prefers-reduced-motion` 默认归零 | 原库默认不尊重 reduced-motion，纯 CSS 过渡仍动；照抄 250ms 在逐件扫码节奏中显慢 |
| 7 | **表格密度变量**（`--table-vertical-spacing` 默认 7px、水平 10px；`withRowBorders` 默认 true；`stickyHeader`；`tabularNums`） | 扫码队列行高 40–44px、固定表头、数字/数量右对齐等宽；垂直内边距 4–6px、水平 8px；选中行 `data-selected` 高亮 | 默认 7px 垂直内边距一屏行数不足；tabularNums 默认关，忘了会抖动；行内按钮易小于 48px |
| 8 | **Spotlight 命令面板约定**（`mod + K`；600px 宽、yOffset 80、maxHeight 400、limit 建议 5–7；`data-selected`、trapFocus/returnFocus、keywords） | 做“离线命令/异常跳转”：扫箱码/工单号直达批次、切换工位、重打标签、查看离线队列；结果 ≤7 条，含最近/常用 | 离线索引与权限失效导致“搜到但点不开”；中文输入法 composition 与扫码枪键盘事件冲突；9999 层级需重定 |

## 2030–2040 演进预判

1. **“语义角色”取代“色阶编号”成为公共 API**。依据：v10 alpha 已把组件从 `gray-N/dark-N` 迁到 `--mantine-color-border`、`surface-page/panel`，并让焦点环独立为 `--mantine-color-focus-ring`；Chakra 也以 `bg/fg/border` + `colorPalette.*` 为主入口。到 2030，产品代码应只认 `surface / ink / line / status / focus` 等角色，10 阶色板退为生成器的内部实现；这能让车间强光、夜间、高对比模式共享组件。
2. **感知均匀色彩（OKLCH）与自动对比度成为默认，而非可选项**。依据：v10 alpha 默认色板改 OKLCH、`autoContrast` 默认开启、阈值 0.3→0.2；Chakra 用 `color-mix` 与语义化 `contrast` 角色。2030–2040 的设计系统会按显示环境（亮度传感器/环境光）动态生成色阶与文字对比，手工挑 HEX 的“10 阶”将被淘汰；顺码可提前把状态色存为 OKLCH 并做对比度断言。
3. **行为由状态机定义、样式由稳定 data 属性挂接，运行时 CSS-in-JS 退场**。依据：Mantine 已无运行时 CSS-in-JS，只用 CSS 变量 + data 属性；Chakra 依赖 Ark UI/Zag 状态机，且安装文档明言长期方向是 Panda CSS 式 zero-runtime；Ark UI 6 正把 `data-scope/data-part` 合并为 `data-popover-trigger` 这类单属性。未来设计系统的交付物会更像“状态表 + 可访问性契约 + 静态 CSS”，框架只做适配层。
4. **动效从“组件装饰”变为可审计的状态令牌，reduced-motion 默认强制**。依据：当前两库的时长仍散落在组件默认值（Mantine 100–250ms，`respectReducedMotion` 默认 false；Chakra 50–500ms 且仅提供 `_motionReduce` 条件），可访问性覆盖不完整。监管/无障碍要求与工业安全会推动“确认、报警、进度”等功能动效显式建模，并默认受 `prefers-reduced-motion`/环境噪音约束；纯装饰动效将被系统级关闭。
5. **“交互密度/输入模态”成为一等主题轴**。依据：Mantine v9 新增 `compact-xs…compact-xl`，Chakra 有 7 档 Button（24–64px）和响应式 size 对象，但两者默认仍面向鼠标（ActionIcon 28、Button md 40）。触控、手套、扫码枪、语音等模态会要求主题同时声明目标尺寸、间距密度与反馈时长，而不是让业务页面各自覆写；顺码可把 `touch/glove/dense` 作为主题轴先做。

## Sources

- Mantine 默认主题源码（8.3.18）：https://github.com/mantinedev/mantine/blob/8.3.18/packages/%40mantine/core/src/core/MantineProvider/default-theme.ts
- Mantine 默认色板源码（8.3.18）：https://github.com/mantinedev/mantine/blob/8.3.18/packages/%40mantine/core/src/core/MantineProvider/default-colors.ts
- Mantine Button 尺寸 CSS（8.3.18）：https://github.com/mantinedev/mantine/blob/8.3.18/packages/%40mantine/core/src/components/Button/Button.module.css
- Mantine Input 尺寸 CSS（8.3.18）：https://github.com/mantinedev/mantine/blob/8.3.18/packages/%40mantine/core/src/components/Input/Input.module.css
- Mantine z-index 源码（8.3.18）：https://github.com/mantinedev/mantine/blob/8.3.18/packages/%40mantine/core/src/core/utils/get-default-z-index/get-default-z-index.ts
- Theme object 文档：https://mantine.dev/theming/theme-object/
- MantineProvider 文档：https://mantine.dev/theming/mantine-provider/
- Colors 文档：https://mantine.dev/theming/colors/
- CSS variables 文档：https://mantine.dev/styles/css-variables/
- data-* attributes 文档：https://mantine.dev/styles/data-attributes/
- Style props 文档：https://mantine.dev/styles/style-props/
- Styles API 文档：https://mantine.dev/styles/styles-api/
- AppShell 文档：https://mantine.dev/core/app-shell/
- Table 文档：https://mantine.dev/core/table/
- Transition 文档：https://mantine.dev/core/transition/
- Spotlight 文档：https://mantine.dev/x/spotlight/
- 8.0.0 changelog：https://mantine.dev/changelog/8-0-0/
- 7.x→8.x migration：https://mantine.dev/guides/7x-to-8x/
- 8.x→9.x migration：https://mantine.dev/guides/8x-to-9x/
- 9.x→10.x migration（alpha）：https://alpha.mantine.dev/llms/guides-9x-to-10x.md
- mantine-datatable（8.x 配 Mantine 8.x）：https://github.com/icflorescu/mantine-datatable
- npm 版本时间戳：https://www.npmjs.com/package/@mantine/core
