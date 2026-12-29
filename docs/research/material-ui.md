# Material Design 3 / Material You 基础体系档案

> 调研日期：2026-12-29 ｜ 范围：Google Material Design 3（2021 起）＋ Material You 动态取色；不含 M3 Expressive 专属内容（见 `material-3-expressive.md`）。
> 第一手取值来源：Compose `material3` 1.5.0 tokens、`material-color-utilities` 0.4.0、`material-web` tokens v0_192、m3.material.io。标「据已知资料」的条目未取得 2026 年第一手正文，按公开规范与实现常识记录。

## 0. 速览（2026 状态）

- M3 于 2021 年发布；Material You 随 Android 12（2021-10）落地动态取色：壁纸 → seed → 5 组色调板 → 语义角色。
- 2023-02 起以「tone-based surface roles」取代海拔叠加着色（surface tint 已弃用）；默认浅色 surface 由 tone 99 改为 98，neutral chroma 由 4 改为 6。
- 2024：四个 on-container 角色在浅色下提高彩度；2025-05：用户可选对比度 standard / medium / high 并 token 化，ColorSpec 2025 修订表面 tone、暗色表面、阴角色与对比度曲线。
- 2026-05：官方把 window size classes 改称 breakpoints；Android 方向为 Compose-first；Views（MDC）与 Web（material-web）进入维护模式。
- 官方角色口径 45 个；MCU `MaterialDynamicColors` 另有 5 个 key color 与 legacy background 等共 54 个静态字段。
- 包体：`@material/web` 2.5.0（7.9 MB，2169 文件，依赖 lit）；`@material/material-color-utilities` 0.4.0（1.06 MB，138 文件，零依赖）。

## 1. 设计哲学与定位

**一句话**：用单一 seed 生成可访问的语义色角色与可预测的度量规则，把「个性化 + 深浅色 + 对比度 + 层级」做成可计算的系统，而不是手挑颜色。

**三原则**

1. **语义先于色值**：组件只引用角色（`primary` / `on-primary` / `primary-container` / `fixed` / `surface-container-*`），角色只按配对使用；换主题即换映射。
2. **色调决定可读性**：tone 取 CIELAB L*，tone 差 40 至少 3:1、差 50 至少 4.5:1；对比度以曲线表达并提供用户可调三档。
3. **自适应与无障碍内建**：动态取色、深浅色、断点与窗格、48dp 目标、200% 字号、颜色不单独承载信息，都是规范的一部分。

**Material You 的定位**：个性化（壁纸/图像 seed）、自适应（breakpoints + canonical layouts）、可访问的鲜艳度。与 M3 Expressive 的「注意力引导」不同，基础 M3 追求平静、系统化、可换肤。
**稳定取舍**：error 角色静态（不随动态取色变）；fixed 角色在深浅主题同 tone，用于品牌与持续可识别元素。

## 2. 度量体系

### 2.1 网格与间距

| 项 | 取值 |
| --- | --- |
| 原子 / 节律 | 4dp 原子，8dp 主节律；2026 Expressive layout 仍以 8dp spacing tokens 为基础 |
| 版心边距 | compact 16dp；medium / large / xlarge 24dp |
| 列 / 槽 | 4 / 8 / 12 / 12 / 12 列；槽 8 / 16 / 16 / 24 / 24dp（社区整理，官方页面以图呈现） |
| 文宽 | 40–60 字符/行（官方 breakpoints 页）；CJK 建议 ≤40 字 |
| 内部 spacing（Compose MeasurementTokens） | 2/4/6/8/10/12/14/16/20/24/32/36/40/48/56/64/72 dp |

### 2.2 圆角（shape scale）

`none 0 / extra-small 4 / small 8 / medium 12 / large 16 / extra-large 28 / full（药丸，web token 9999px）`。不含 Expressive 的 20/32/48。
组件映射：按钮 full、chip 8、卡片 12、FAB 16、对话框 28、搜索栏 full、outlined 文本框仅上两角 4、底部面板顶部 28（部分据已知资料）。

### 2.3 字阶（15 档，Roboto；sp，web 用 rem，1sp = 0.0625rem）

| style | size / line-height | weight | tracking (sp) |
| --- | --- | --- | --- |
| Display L / M / S | 57/64，45/52，36/44 | 400 | -0.25，0，0 |
| Headline L / M / S | 32/40，28/36，24/32 | 400 | 0 |
| Title L / M / S | 22/28，16/24，14/20 | 400 / 500 / 500 | 0 / +0.15 / +0.1 |
| Body L / M / S | 16/24，14/20，12/16 | 400 | +0.5 / +0.25 / +0.4 |
| Label L / M / S | 14/20，12/16，11/16 | 500 | +0.1 / +0.5 / +0.5 |

- Brand 字族用于 Display / Headline / Title Large，Plain 字族用于 Body / Label；默认均为 Roboto；Roboto Flex 是可选可变字族，不进入基础字阶。
- 行高比：Body Large 1.5、Body Medium 1.43、Label 1.43、Title Large 1.27、Headline 1.25、Display 1.12。
- 行高可按语言类别（small / medium / large / xlarge）自动调整，推荐默认 medium。

### 2.4 海拔、层级与尺寸

- **海拔**：level 0/1/2/3/4/5 = 0/1/3/6/8/12dp；默认「无阴影」，靠 surface 角色分 tone；surface tint 已弃用；hover/focus 通常升一级。
  静息分配：0 = 按钮 / 卡片 / chips / list / nav rail / segmented / slider / tabs；1 = banner / modal sheet / elevated 组件 / modal drawer；2 = 滚动 app bar / menu / nav bar / tooltip / toolbar；3 = dialog / date picker / time picker / FAB / search。
- **z / 层叠**：没有独立 z-index 令牌；层叠 = 海拔等级 + scrim（modal 常用黑 32%，据已知资料）。组件不靠 z 值互压，而靠 level 与容器角色。
- **触控**：目标 ≥48×48dp，目标间距 ≥8dp，状态层 40dp，图标 24dp。
- **典型尺寸（dp）**：按钮 40 高；FAB 56；extended FAB 56 高；chip 32；列表 56/72/88；文本框 56；搜索栏 56；nav bar 80（token 64/80）；rail 80（expanded 220–360）；drawer 360；top app bar 64；dialog 280–560 宽；menu item 48；switch 52×32；checkbox 18（target 40）；radio 20（target 40）；slider 轨 16；snackbar 48/68。未标来源者为据已知资料或 Compose token 抽查。

### 2.5 断点（2026-05 前称 window size classes）

| 断点 | 宽度 | 列 | 窗格 |
| --- | --- | --- | --- |
| Compact | <600 | 4 | 1 |
| Medium | 600–839 | 8 | 1（低密度可 2） |
| Expanded | 840–1199 | 12 | 2 推荐 |
| Large | 1200–1599 | 12 | 2 推荐 |
| Extra-large | ≥1600 | 12 | 1–3（3 推荐） |

- Android 高度断点：compact <480、medium 480–899、expanded ≥900（据 Android 文档）。
- 规范建议两端只改 margin 与字阶，保证 40–60 字符/行。

### 2.6 密度

`density scale 0 / -1 / -2 / -3`，每档 4dp（Flutter VisualDensity：interval = 4dp）；逐组件 opt-in，字号与图标不缩，触控目标保持 48dp（用于桌面/精细指针，触屏慎用）。4dp 步长来自 Material 通用密度指南（据已知资料；m3 页面未给数值表）。

## 3. 令牌架构

### 3.1 三层令牌与命名

- **reference**：调色板原始值，如 `md.ref.palette.primary40`、`primary90`。
- **system（语义）**：`md.sys.color.primary`、`md.sys.typescale.body-large.size`、`md.sys.shape.corner.medium`、`md.sys.elevation.level3`、`md.sys.state.hover.state-layer-opacity`、`md.sys.motion.duration.medium2`、`md.sys.motion.easing.emphasized`。
- **component**：`md.comp.filled-button.container.color`、`md.comp.dialog.container.shape`。
- Web 运行时是 CSS 自定义属性 `--md-sys-color-*` / `--md-sys-*`；Compose 是 `ColorScheme`、`Typography`、`Shapes`、`MotionScheme`；MCU 用 `DynamicScheme` 产出同名角色。

### 3.2 seed → 色调板 → 角色

- seed `Hct` → 5 组色调板：primary（源 hue）、secondary（低彩度）、tertiary（偏移 hue）、neutral、neutral-variant（略有色，用于 outline / on-surface-variant），另加 error。
- 每组 13 个 tone：`0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 99, 100`。
- 2021 Tonal Spot 配方（hue, chroma）：P(H,36)、S(H,16)、T(H+60,24)、N(H,6)、NV(H,8)；error (25,84)。
- 2025 Tonal Spot（手机）：P(H, 浅 32 / 深 26)、S 16、T 28、N 5、NV 8.5、E 60（hue 为分段 EH）。
- 2025 其他变体（手机）：Vibrant P(H,74)、S 56、T 56、N 28；Expressive P(H, 浅 48 / 深 36)、S 24/16、T 48、N 浅 18 / 深 14（黄相 6）、NV ≈ N×1.6–2.3；Neutral P 8–12；Content/Fidelity P(H,C)；Monochrome 全 0；Rainbow / Fruit Salad 为历史变体。

### 3.3 角色映射（2021 ColorSpec，浅 / 深 tone）

| 角色 | 浅 | 深 | 角色 | 浅 | 深 |
| --- | --- | --- | --- | --- | --- |
| primary | 40 | 80 | on-primary | 100 | 20 |
| primary-container | 90 | 30 | on-primary-container | 30 | 90 |
| secondary / tertiary / error | 40 | 80 | on-secondary/tertiary/error | 100 | 20 |
| secondary-container 等 | 90 | 30 | on-*-container | 30 | 90 |
| surface | 98 | 6 | on-surface | 10 | 90 |
| surface-variant | 90 | 30 | on-surface-variant | 30 | 80 |
| surface-dim / bright | 87 / 98 | 6 / 24 | outline / outline-variant | 50 / 80 | 60 / 30 |
| surface-container lowest→highest | 100,96,94,92,90 | 4,10,12,17,22 | inverse-surface / inverse-on-surface | 20 / 95 | 90 / 20 |
| inverse-primary | 80 | 40 | scrim / shadow | 0 | 0 |

- fixed（深浅同 tone）：`primaryFixed 90 / primaryFixedDim 80 / onPrimaryFixed 10 / onPrimaryFixedVariant 30`；secondary、tertiary 同构（Monochrome 例外）。
- 2025 手机表面（非黄/青相）：surface 98/4、surfaceDim 87/4、surfaceBright 98/18、container lowest 100/0、low 96/6、container 94/9、high 92/12、highest 90/15；黄相 surface 97、vibrant 98。`surface-variant` 映射为 `surface-container-highest`，`background` 映射为 `surface`。
- 官方口径 45 个角色（含 fixed / on-fixed、surface containers、inverse、outline、scrim、shadow）；角色按「容器 + on + 可选 container / on-container」配对；container 不得当文字色。

### 3.4 运行时主题与颜色空间

- **HCT**：Hue、Chroma 来自 CAM16，Tone 来自 CIELAB L*（0–100）；HCT chroma 理论上无限、工程上常见上限约 120；超 sRGB 时保留 tone 与 hue，二分降低 chroma；MCU 定位于 sRGB 8-bit。
- **tone 与对比度**：tone 差 40 ⇒ ≥3.0:1，差 50 ⇒ ≥4.5:1；对比度曲线是 4 元组（low, normal, medium, high），如 2021 `primary` = (3,4.5,7,7)、`on-surface` = (4.5,7,11,21)、`outline` = (1.5,3,4.5,7)、`outline-variant` = (1,1,3,4.5)。用户对比度 level ∈ [-1,1]：standard 0、medium 0.5、high 1.0。
- **动态取色管线**：壁纸/图像 → 量化（Celebi / Wu / WSMeans）→ 打分（score；seed 要求 CAM16 chroma ≥5）→ 选 seed → 方案变体 → 深浅两套角色。变体：tonal-spot（默认）、neutral、vibrant、expressive、content、fidelity、rainbow、fruit-salad、monochrome；Android 13 起增加 Neutral / Vibrant / Expressive 选项（应用可读系统 dynamic colors 或自带 seed）。
- **与 OKLCH 对照**：两者都把感知明度当作对比度杠杆；HCT 的 tone 锚定 L*，色相/彩度来自 CAM16；OKLCH 用 Oklab L/C/h，CSS 原生。顺码现用 OKLCH：借「tone 差保证 + 对比度曲线 + 固定角色」机制，不要照搬 tone 数值（L* 与 Oklab L 不等价），须用实际 WCAG 对比重算审计。

## 4. 组件语法

### 4.1 状态层（state layer）

- 状态：enabled / hovered / focused / pressed / dragged / disabled；层色取内容色（通常 `on-*`），叠在容器与内容之间；同一时刻只允许一层。
- 不透明度：hover 8%、focus 10%、pressed 10%、dragged 16%；disabled 内容 38%、容器 12%（Compose `StateLayerTokens`：0.08/0.1/0.1/0.16/0.38；material-web v0_192 的 focus/pressed 仍写 0.12，以 2026 m3 规范页为准）。
- 状态层 40dp，命中目标 48dp；焦点另叠加可见指示（Web 常用 3px secondary 色环 + 2px 偏移，据已知资料）。

### 4.2 变体与语法

- 按钮 5 风格：filled（primary）、tonal（secondary-container）、outlined（outline）、text（primary）、elevated（surface，elevation 1）；高 40dp；圆角 full；图标 18dp（据已知资料）。
- 形状只来自 shape scale；颜色只来自角色；elevation 只从 0–5 取；基础体系只有一档尺寸（XS–XL 属 Expressive）。
- 无统一 `data-state` 语法：Material Web 用自定义元素 + 属性/插槽 + `::part` + CSS 变量（如 `<md-filled-button disabled>`、`<md-dialog open>`）；Compose 用 slot + 状态提升；语义靠 ARIA / role。
- 选择与切换：filter chip 选中 = 勾 + tonal 填充（不只靠色）；switch 52×32；checkbox 18（容器 target 40）；radio 20（target 40）；slider 轨 16。

### 4.3 表单、列表、弹层、导航

- **表单**：filled / outlined 文本框均 56dp 高，浮动 label，supporting text 与 error text 占位稳定；错误 = error 色 + 文本 + `aria-invalid`；outlined 顶角圆 4；前后图标 24。
- **列表**：单行 56 / 双行 72 / 三行 88；leading / trailing 16–24dp；divider 用 outline-variant；选中 = 状态层 + 可选 check；分隔线缩进 16。
- **弹层**：dialog 宽 280–560、圆角 28、内边距 24、图标 24、图标-标题 16、标题-正文 16、正文-按钮 24、按钮间距 8；全屏 dialog 宽 ≤560、头尾高 56、圆角 0；modal sheet 海拔 1；menu 海拔 2、项高 48、宽约 112–280（据已知资料）；snackbar 高 48；scrim 遮罩；焦点陷阱 + 关闭后归还焦点；Esc / 返回可关。
- **导航**：底部 nav bar 3–5 个目的地、高 80dp（Compose token 64/80）、图标 24 + 标签 12sp + 活跃指示器；nav rail 宽 80dp（3–7 项）；modal drawer 宽 360dp；top app bar 64dp；大屏改用 rail / drawer；返回语义固定。
- **适配**：compact 单窗格；expanded 起 list-detail 双窗格；extra-large 可三窗格（supporting pane）。

## 5. 动效规律（基础 M3 旧系统 / 过渡回退）

| 令牌 | cubic-bezier | 说明 |
| --- | --- | --- |
| emphasized | 0.2, 0, 0, 1 | 标志性曲线（完整版为两段路径，CSS 用此近似） |
| emphasized-decelerate | 0.05, 0.7, 0.1, 1 | 入场 |
| emphasized-accelerate | 0.3, 0, 0.8, 0.15 | 退场 |
| standard | 0.2, 0, 0, 1 | 通用 |
| standard-decelerate / accelerate | 0, 0, 0, 1 / 0.3, 0, 1, 1 | 通用出入场 |
| legacy | 0.4, 0, 0.2, 1 | 兼容 |

- 时长：short1–4 = 50/100/150/200ms；medium1–4 = 250/300/350/400；long1–4 = 450/500/550/600；extra-long1–4 = 700/800/900/1000。
- 过渡模式（旧规范，仍用于转场）：container transform ≈300ms；shared axis 进入 300ms（emphasized-decelerate）/ 退出 200ms（emphasized-accelerate）；fade through 90ms 淡出 + 210ms 淡入放大（92%→100%）≈300ms；fade 100–200ms；组合令牌 incoming 450 / outgoing 150（emphasized）、250 / 200（standard）（据已知资料）。
- 编排：同一时刻一个主运动；退出先于进入；共享轴同方向；时长随元素尺寸/距离调整（2025–2026 方向）。
- 可中断：时长+曲线不可中断、不可重定向；M3 自 2025 起以弹簧物理替代（见 Expressive 档）。
- **reduced-motion**：M3 规范未给规则；工程必须响应 `prefers-reduced-motion` / Android「移除动画」：时长归零或改交叉淡入，保留状态变化结果。

## 6. 信息密度与排版策略

- 基础 M3 是「触屏优先的宽松」：按钮 40、列表 56、chip 32；密度档 0…-3 每档 4dp，只改组件内边距/高度，字号不变，触控目标不应低于 48dp；高密度数据表不属于 M3 规范范围。
- 最小 12sp（Body Small / Label Medium；避免 <12sp，据已知资料）；正文行高 1.5×；CJK 用 Noto Sans CJK 回退，行高类别 medium；每行 40–60 字符（中文 ≤40 字）。
- 数据展示：M3 无表格/数字规范；工程建议：数字用 `font-variant-numeric: tabular-nums`，料号/地址/日期用等宽或等宽数字，数字列右对齐；不要把 Display 字阶用于数据行。
- 中英混排：Roboto 与 CJK 回退基线不同，需固定 line-height 与 `text-spacing-trim` 策略；tracking 只对拉丁文设定（正 tracking 会让 CJK 过松，需按 lang 覆盖）。
- M3 Expressive 的 30 档字阶与 emphasized 规则见另一档；基础体系只用 15 档。

## 7. 可访问性

- 目标：WCAG 2.2 AA；正文 <18sp（或 <14sp 粗体）≥4.5:1；大文本、图标、控件边界 ≥3:1；官方角色页写「至少 3:1，outline/边界需 4.5:1」；默认 `on-surface` 曲线 normal 档为 7:1，high 档可达 21:1。
- 对比度用户档：standard / medium / high（2025-05 起 token 化、可用户选择）；动态取色也必须过曲线；error 静态但随深浅主题变。
- 目标与间距：48×48dp、8dp 间距、40dp 状态层；紧凑密度不得牺牲触控目标（触屏）。
- 缩放：字号用 sp / rem，支持 200% 文本缩放（Android 非线性缩放）；最小 12sp；避免固定高度容器撑破；200% 下测试换行与截断。
- 焦点/键盘：全部功能键盘可达；可见焦点（≥3:1）；逻辑顺序；dialog 焦点陷阱与归还；方向键 / Home / End、Enter / Space、Esc；读屏语义角色、名称、状态描述、live region。
- 颜色不单独承载信息（WCAG 1.4.1）：选中/错误/状态需配图标、文本或描边；强制颜色 / 高对比模式（`forced-colors`、`prefers-contrast`）需测试；动效需 reduced-motion；目标尺寸 48dp、间距 8dp。

## 8. 反模式

- 硬编码 hex 或绕过角色；用 container 色当文字色、用 on-* 当背景；浅色角色套到深色；用错 error / tertiary 语义。
- 用 outline 画分割线或卡片；用 outline-variant 当无其他对比来源的控件边界；只靠颜色表达选中/错误/禁用。
- 继续使用已弃用的 surface tint / 海拔叠加着色；用多层阴影代替 tone 层级；把每级海拔都配阴影。
- 多个状态层叠加；把状态层当焦点环；焦点环不可见或 <3:1。
- 用密度把触控目标压到 48dp 以下；正文 <12sp；200% 缩放不测；禁用手势缩放。
- 底部导航 >5 项；一屏多个 FAB；FAB 承担次要动作；dialog 放长表单（应改全屏）；menu 放超长列表。
- 直接把 HCT tone 数值搬到 OKLCH 不再审计；动态取色覆盖 error / 品牌固定色而不降级。
- 只做 Web 的 Material 组件而忽视官方 Web 组件库已进入维护模式（见工程代价）。

## 9. 工程代价

- **官方实现**：Compose Material3 1.5.0（2026-11-18 稳定，配 Compose 1.13；M3 核心 + Expressive 稳定；Material 2 弃用）；Android Views 的 MDC 维护模式（1.14.0 为最后稳定版）；Web `@material/web` 2.5.0 维护模式（2024-06 公告，无新功能/新组件，M3 Expressive 未实现），7.9 MB / 2169 文件，依赖 lit、@lit/context、tslib；已覆盖按钮、chip、dialog、text field、icon button、list 等，但无官方 snackbar / bottom sheet / nav drawer / app bar（社区清单，据已知资料）。
- **MCU**：`@material/material-color-utilities` 0.4.0（2026-01-21）1.06 MB / 138 文件 / 零依赖，TS 可直接在浏览器跑；HCT 求解是迭代二分（保留 tone / hue 降 chroma），逐色成本属于一次性生成成本，不应在滚动/逐帧中调用。
- **零依赖原生实现**：完全可行。构建期用脚本由 seed 生成 8 套色板 × 45 角色（约 720 个值）输出 CSS 变量与 JS；状态层用伪元素；`<dialog>` 原生焦点管理；`color-scheme` + `[data-theme]` 换肤；动态取色可在设置页一次性生成后缓存（不引入 MCU 运行时）。
- **运行时成本**：CSS 变量与 transform / opacity 动画几乎零成本；避免 JS 逐帧改颜色；阴影与模糊在低端 WebView 贵，M3 的 tone 分层反而更省；字体（Roboto + Noto CJK 子集）是主要负载，建议子集化与 `font-display: swap`。
- **移植风险**：45 角色 / 15 档字阶 / 5 海拔 / 9 变体是为 Android 平台服务；顺码只需其机制，不需要其组件库与生态。

## 10. 审美取向与辨识度

- 母题：tone-based 表面（几乎无阴影）、药丸按钮、12/16/28 圆角、24dp 图标、状态层微光、Roboto、五级 surface-container、壁纸驱动的「个人色」。
- 色彩哲学：hue 来自 seed，chroma 按角色分配（表面低彩、强调 36–48、2025 更鲜），neutral 也带 5–6 的 seed 色相，整套 UI「像从同一张壁纸里长出来」；fixed 角色保留品牌连续性；error 固定。
- 字体哲学：可读性优先（Plain 字族用于正文），品牌表达留给 Brand 字族（Display / Headline）；默认不追求个性，靠颜色与形状建立辨识度。
- 辨识度来源：不是某个装饰，而是「角色配对 + 色调表面 + 状态层 + 形状档」这套可复算的秩序；与 Expressive 的弹跳/异形/大按钮形成对照。

## 11. 对顺码的可借鉴清单 Top 8

| # | 机制 / 取值 | 顺码用法设想 | 风险 |
| --- | --- | --- | --- |
| 1 | 45 角色成对语义 + fixed 角色（primary 40/80、container 90/30、on-* 100/20、fixed 90/80/10/30） | 把顺码 7 角色扩展为「容器 + on + container + on-container」，保留 fixed 状态色（成功/警告/危险不随主题变） | 45 角色 × 8 色板 = 720 值，生成与审计成本高；只映射 8 组，不照搬全部 |
| 2 | HCT tone 差与对比度曲线（差 40→3:1、50→4.5:1；曲线 (low, normal, medium, high)；用户三档对比度） | 在 OKLCH 生成器里加 tone 差约束与 standard / medium / high 三档，audit 按曲线验收 | OKLCH L 与 CIELAB L* 不等价，必须用实际 WCAG 对比重算；高对比会让色板发灰/发黑，需人工复核 |
| 3 | ColorSpec 2025 表面阶梯（surface 98/4；container 100/96/94/92/90 浅、0/6/9/12/15 深；neutral 只带 5–14 chroma） | 强光车间用 tone 阶梯代替阴影与重叠卡片，5 级容器分明 | 强光下低彩度差会消失，必须保留 1px 细线 + 文字层级；深浅两套都要过对比 |
| 4 | 状态层 8/10/10/16%、disabled 38/12%、40dp 层 / 48dp 目标 | 按下只变色不缩放，规避按下缩放；焦点另加 3px 环 | 10% 在强光下太弱，需叠加填充或形状/描边；focus 层不等于焦点环，必须有 ≥3:1 可见环 |
| 5 | 15 档字阶 + tracking + 200% 缩放 + 语言行高类别 | 借字阶比例与 tracking 规则（短标签 +0.5），保留顺码 15px/1.55 正文；做 200% 缩放回归 | M3 Body 14/20 比顺码现状小，不要直接替换；CJK 加 tracking 会散，按 lang 关闭正 tracking |
| 6 | 形状档 0/4/8/12/16/28/full 与组件映射（card 12、dialog 28、FAB 16、button full） | 顺码圆角档补齐语义映射：控件 6、卡片 12、弹层 16–20 | 28dp dialog 与全圆角按钮在工业场景偏软，保持顺码 6/8/12/20；数据标记用 0 |
| 7 | 48dp 目标 + 8dp 间距 + 密度 0…-3（每档 4dp，字号不变） | 只把密度作用于列表容器内边距与行内间距，目标盒恒 48 | 负密度若直接影响组件会破坏 48dp；顺码必须自建容器级密度而非用组件密度 |
| 8 | seed → 5 色调板 → 45 角色动态取色管线（量化 / 打分 / 变体 / 三档对比度） | 为不同工厂客户用其一枚品牌色构建期生成整套可访问色板（8 套） | HCT 运行时成本与色相漂移；品牌色常超出 sRGB 或达不到目标 chroma，需要 seed 校验与人工审计；离线只做构建期生成 |

## 2030–2040 演进预判

1. **「对比度配置」成为用户 / 环境级系统能力**：2025 已把标准/中等/高三档 token 化；ColorSpec 2025/2026 将表面 tone 与对比度曲线按 hue、平台细分；到 2030–2040，OS 可能按「环境光 + 用户视觉档案」自动切曲线，色板从静态表变为以对比度为目标的求解结果。依据：三档对比度、ColorSpec 2025、hue-sensitive 表面。
2. **设计令牌从「值表」变为「函数」**：2026 I/O 出现参数化原型与 8dp spacing system；tokens 由 (seed, contrast, density, platform, gamut) 计算，CI 自动审计对比与目标尺寸。依据：MCU 的 DynamicScheme / ColorSpec 已是函数式；2026 工具方向。
3. **感知色彩空间与广色域统一**：MCU 目前限于 sRGB 8-bit，HCT 已被第三方扩展到 P3 / Rec.2020；CSS OKLCH 与 APCA 等新对比模型并行；2030–2040 很可能出现「CAM16 / OKLCH / APCA 兼容」的色板规范与宽色域 role 映射。依据：HCT 文档、ColorAide 扩展、CSS Color 4 OKLCH。
4. **断点 → 空间化自适应**：breakpoints / panes、Navigation 3 内置 adaptive 库、XR 指南与 Expressive layout 表明下一步是「窗口 + 姿态 + 距离」的多维尺寸类；2030–2040 的度量体系会把观看距离与手持/戴镜纳入 spacing 与尺码。依据：2026 I/O adaptive / XR、8dp spacing system。
5. **平台收敛为「规范 + 生成器」**：Compose-first、Views / Web 维护模式、M3 Expressive 不上 Web、MCU 跨 6 语言，说明组件库分平台而令牌规范跨平台；设计系统交付物将变成 token 规范 + 代码生成器 + 参考实现，Web / 零依赖端按规范自实现。依据：2026 平台状态、material-web 维护公告、MCU 包结构。

## Sources

- https://m3.material.io/styles/color/roles
- https://m3.material.io/styles/color/system/overview
- https://m3.material.io/styles/elevation/tokens
- https://m3.material.io/styles/typography/type-scale-tokens
- https://m3.material.io/styles/shape/shape-scale-tokens
- https://m3.material.io/styles/motion/easing-and-duration/tokens-specs
- https://m3.material.io/foundations/interaction/states/state-layers
- https://m3.material.io/foundations/layout/breakpoints/overview
- https://m3.material.io/foundations/layout/grids-spacing/overview
- https://m3.material.io/components/buttons/specs
- https://m3.material.io/components/dialogs/specs
- https://m3.material.io/components/navigation-bar/specs
- https://m3.material.io/blog/2026-wrapped
- https://m3.material.io/blog/compose-material-3-is-stable
- https://developer.android.com/develop/ui/views/theming/dynamic-colors
- https://source.android.com/docs/core/display/material
- https://developer.android.com/guide/topics/ui/accessibility/apps
- https://developer.android.com/jetpack/androidx/releases/compose-material3
- https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/StateLayerTokens.kt
- https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/TypeScaleTokens.kt
- https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ShapeTokens.kt
- https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ElevationTokens.kt
- https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/MotionTokens.kt
- https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/MeasurementTokens.kt
- https://github.com/material-foundation/material-color-utilities/blob/main/typescript/dynamiccolor/dynamic_scheme.ts
- https://github.com/material-foundation/material-color-utilities/blob/main/typescript/dynamiccolor/color_spec_2021.ts
- https://github.com/material-foundation/material-color-utilities/blob/main/typescript/dynamiccolor/color_spec_2025.ts
- https://github.com/material-foundation/material-color-utilities/blob/main/typescript/dynamiccolor/material_dynamic_colors.ts
- https://github.com/material-foundation/material-color-utilities/blob/main/concepts/color_spaces.md
- https://github.com/material-foundation/material-color-utilities/blob/main/concepts/dynamic_color_scheme.md
- https://github.com/material-components/material-web/blob/main/tokens/versions/v0_192/_md-sys-typescale.scss
- https://github.com/material-components/material-web/blob/main/tokens/versions/v0_192/_md-sys-motion.scss
- https://github.com/material-components/material-web/blob/main/tokens/versions/v0_192/_md-sys-shape.scss
- https://github.com/material-components/material-web/discussions/5642
- https://registry.npmjs.org/@material/web/latest
- https://registry.npmjs.org/@material/material-color-utilities/0.4.0
- https://pub.dev/documentation/material_ui/1.13.0/material_ui/VisualDensity/baseSizeAdjustment.html
- https://github.com/facelessuser/coloraide/blob/main/docs/src/markdown/colors/hct.md
