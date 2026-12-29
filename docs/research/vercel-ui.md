# Vercel Geist / UI SDK 调研档案

> 调研日期：2026-12-29。对象：Vercel Geist 设计系统（vercel.com/geist）、Geist 字体家族（Sans/Mono/Serif/Pixel，OFL 1.1）、`@vercel/geistcn` 组件包、`vercel.com/design.md` 品牌/制品规范、Vercel Web Interface Guidelines。
> 取证口径：Geist 产品文档给组件与产品令牌；`design.md` 给 Vercel 自制制品（文档、营销、图表、幻灯片）的硬规则；两者共用单色哲学与 Geist 字体，但数值不完全相同，本文分开标注。

## 一句话定位

Geist 是“开发者工具的瑞士网格”：黑白灰、1px 细线、紧缩的 Geist 标题、等宽数据声部，默认静止；它不靠装饰建立信任，而靠精确、克制和可验证的技术气质。

## 1. 设计哲学与定位

**一句话**：Vercel 把设计称为“判断，而非装饰（judgment, not decoration）”；界面要 precise、calm、direct、technically literate、evidence-led、restrained。

**三个可执行原则**

1. **结构先于装饰**：先用间距、字号、对齐和 1px 线建立层级；能不用卡片就不用卡片，能不用阴影就不用阴影。颜色只在承载状态、动作或数据含义时出现。
2. **判断先于表现**：每个结论要有证据；每个动效要解释状态变化、保持连续性或确认动作。信心来自清晰与证据，不来自夸张、渐变、光效或装饰性动效。
3. **技术内容原生**：代码、路径、编号、时间戳用等宽声部；文档、组件、快捷键、命令行都按开发者已有的心智模型呈现。Geist 从 Mono 出发，再长出 Sans/Pixel/Serif，本身就是一个“终端网格长成界面”的故事。

**Geist 家族现状（2025–2026）**

- **Geist Sans**：瑞士风格几何无衬线，面向界面、标题与正文；9 个字重，652 字形，9 个 stylistic set，覆盖 387 种拉丁语言与 39 种西里尔语言。
- **Geist Mono**：等宽伴侣，面向代码、终端、图表与数据；9 个字重，669 字形，9 个 stylistic set。
- **Geist Pixel**：像素显示字体，5 个变体（Square/Grid/Circle/Triangle/Line），480 字形，7 个 stylistic set；只用于展示/品牌瞬间。
- **Geist Serif**：2026-10-30 发布，高对比展示衬线；1 个字重、4 个变体、894 字形、5 个 stylistic set、352 种拉丁语言、52,000+ kerning 对；ELSH 可变轴选择 Regular/Square/Triangle/Heart。
- 四个家族共享 **x-height 530、cap height 710、UPM 1000**；Serif 与 Sans 的竖干、宽度、姿态对齐。这个“共享度量”比字形本身更值得工程化借鉴。
- Geist 字体以 SIL OFL 1.1 开源；但官方覆盖统计只列拉丁/西里尔，**不含 CJK**，中文必须系统字体回退。

**与 shadcn 的关系**

- 官方组件包是 `@vercel/geistcn`（组件）与 `@vercel/geistcn-assets`（图标/logo），文档索引约 72 个组件；API 使用 `asChild`、variants、`data-slot`、`data-glyph` 等组合习惯，和 shadcn/Radix 生态相通。
- shadcn 社区有 Geist 主题/字体预设（如 shadcn.io/design/vercel），但那是社区移植，不是 Vercel 官方依赖；顺码不需要 React/Tailwind，不应把 `geistcn` 当运行时依赖。

## 2. 度量体系

### 间距与网格

- **基数**：4px。品牌/制品规范的间距梯：4、8、12、16、20、24、32、40、48、64、96、120px。
- **关系用法**：组内间距用 8–16px（`--vbg-space-2` 到 `-4`）；组间用 24–32px；大的章节转折用 32–48px；64px 只留给真正的章节断点。
- **标题间距**：标题上方间距至少是下方间距的 2 倍；注释/说明离它修饰的对象更近。
- **网格**：桌面 12 栏、平板 6 栏、手机 4 栏；营销页 24px gutter、24px 侧边距、最大宽 1400px。Geist Grid 组件文档只命名 `sm/md/lg` 三档并支持按断点给列数，未公开阈值。
- **营销节奏**：hero 标题 64px（桌面）/40px（移动）；section 标题 48–56/32px；header 64px；pill 按钮 40px（hero）/36px；section padding 96–120/64px。

### 字阶与字距

| 角色 | 字号/行高 px | 字距 | 用途 |
|---|---|---|---|
| Heading 72 | 72/72 | -0.06em | 超大展示 |
| Heading 64 | 64/64 | -0.06em | 首页 hero |
| Heading 56 | 56/56 | -0.06em | 大标题 |
| Heading 48 | 48/56 | -0.06em | 章节标题 |
| Heading 40 | 40/48 | -0.06em | 页面主标题 |
| Heading 32 | 32/40 | -0.04em | 区块标题 |
| Heading 24 | 24/32 | -0.04em | 卡片/面板标题 |
| Heading 20 | 20/26 | -0.02em | 小节标题 |
| Heading 16 | 16/24 | -0.02em | 紧凑标题 |
| Text 20 | 20/36 | 正文 | hero 副文/lede |
| Text 18 | 18/28 | 正文 | 大段正文 |
| Text 16 | 16/24 | 正文 | 标准正文 |
| Text 14 | 14/20 | 正文 | 紧凑正文 |
| Label 13 | 13/18 | 正文 | 标签/元数据 |

- **字重**：400 正文；450 标题；500 标签与强调；600 克制使用。层级主要来自字号、字距、颜色，而不是把每个标题都加粗。
- **行高**：正文约 1.5；标题 1.2–1.3；展示 1.0–1.1。字号越大，行高越紧。
- **字距补偿**：40–96px 用 -0.06em；32/24px 用 -0.04em；更小用 -0.02em；正文不加字距。大字号强压缩是 Geist 的识别特征。
- **OpenType**：全局启用 `liga`；对齐数字用 `tnum`；金额/指标/编号用等宽数字。
- **代码与图表**：图表/图示标题 16/20、500；图例/轴标题 13/20；刻度/直接标注 12/16；caption 用 14/20 Geist Sans、句子式大小写、居中、最大 640px。

### 圆角、描边、阴影

- **半径的两个口径**：
  - 品牌/制品规范：控件 6px，表面 8px；pill 只用于营销动作；图表数据标记为直角（无 rx）。
  - Geist 产品材质：base/small/tooltip 6px；medium/large/menu/modal 12px；fullscreen 16px。
  - 顺码裁决：控件 6px、表面 8px、卡片 12px、全屏 16px；数据标记 0px。
- **描边**：1px 细线；分隔线也是 1px。优先用间距、字号、对齐与低对比细线区分结构。
- **阴影**：`design.md` 明确“没有 elevation scale 或 shadow token”，拒绝装饰性阴影与假深度；Geist 产品文档则有材质档位（tooltip 最轻，menu/modal 逐级抬升），但不公开原始 box-shadow 数值。
- **生产 CSS 采样（社区测量，非官方承诺）**：常见“1px 环 + 低透明投影”的叠层，例如 `0 0 0 1px rgba(0,0,0,.08)`；menu 档约 `0 1px 1px rgba(0,0,0,.02), 0 4px 8px -4px rgba(0,0,0,.04), 0 16px 24px -8px rgba(0,0,0,.06)`。透明度都压在 0.02–0.10，不做重投影。
- **层级**：没有公开的数值 z-index 阶梯；用 surface（页面内）/floating（页面上）两组材质，配合 DOM 顺序与 stacking context。顺码需要显式数值时，用自己的 5/10/20/100/110 阶梯，不照搬“无 z”实现。

### 触控与响应

- **命中区**：最小 24px；移动端/粗指针最小 44px；视觉目标小于 24px 时扩大命中区，而不是放大图标。
- **输入**：移动端 `<input>` 字号 ≥16px，避免 iOS Safari 自动缩放；不要禁用浏览器缩放。
- **焦点**：所有可聚焦元素必须有可见、未被 sticky/overlay 遮挡的焦点环；用 `:focus-visible`，组控件用 `:focus-within`。
- **断点**：Geist Grid 只有 sm/md/lg 命名；Vercel 制品规范使用 4/6/12 栏。顺码面向手机，直接采用 4 栏、16px 边距、无桌面断点，减少系统复杂度。

## 3. 令牌架构

- **产品色彩令牌**：10 个色阶——`backgrounds`、`gray`、`gray-alpha`、`blue`、`red`、`amber`、`green`、`teal`、`purple`、`pink`；每个非背景色阶 100–1000。
- **灰阶语义**：100 默认背景；200 hover 背景；300 active 背景；400 默认边框；500 hover 边框；600 active 边框；700 高对比背景；800 高对比 hover；900 次级文字/图标；1000 主文字/图标。
- **背景**：`--ds-background-100` 默认；`--ds-background-200` 次级，仅在需要细微区分时使用。
- **gray 与 gray-alpha**：gray 用于文字、图标、填充、边框、分隔线；gray-alpha 用于需要透出底色的场景，如 overlay 与阴影。边框默认用实色，只有需要融进表面时才用 alpha。
- **主题**：跟随查看者系统，不在制品里放可见主题切换器；marketing 页可用 `design.md` 固定主题；深色背景用纯黑 `#000`。
- **材质令牌**：`material-base/small/medium/large`（surface）与 `material-tooltip/menu/modal/fullscreen`（floating）。材质是“半径 + 填充 + 描边 + 阴影”的预设，不单独暴露 z。
- **文字角色令牌**：`text-heading-72…16`、`text-button-16/14/12`、`text-label-20…12(-mono)`、`text-copy-24…13`；按钮、标签、正文各有独立角色，避免所有文本都回落到 `text-base`。
- **品牌制品令牌**：`--vbg-space-*`、`--vbg-chart-1…6` 等；与产品 `--ds-*` 分开，防止营销页与 Dashboard 互相污染。
- **组件交付**：`@vercel/geistcn/components`、`@vercel/geistcn-assets/icons`；图标 16×16 viewBox、`currentColor`、1.5 单位描边、PascalCase 命名（`IconPencilEdit`）。
- **文档即接口**：任意 Geist 页面加 `.md` 或发送 `Accept: text/markdown` 即得 Markdown；这和 `design.md`、agent skill 一起，构成“人读文档 + 机器读契约”的双通道。

## 4. 组件语法

### Button 与动作

- 变体：`default`（primary）、`secondary`、`tertiary`、`error`、`warning`；尺寸 `tiny/small/默认/large`；形状 `square/circle/rounded`；支持 prefix/suffix 图标、loading、disabled、svgOnly。
- 文案：Title Case、结果导向；主操作 `Verb + Noun`（`Deploy Project`），破坏性操作用 `Delete Project` 并与 toast `Project deleted` 对齐；避免 `Submit`、裸 `OK`/`Confirm`。
- 图标按钮：必须同时有 `svgOnly` 和 `aria-label`；有可见文字时不要加 `aria-label`，否则读屏会覆盖可见标签。
- Loading：保持可聚焦并播报 busy，不要用 spinner 替换整个按钮；禁用时配 tooltip 说明原因。
- 导航用 `ButtonLink`，状态变更用 `Button`；多个相关动作并列时用 Menu/Split Button。

### Badge / 状态

- 变体：gray、blue、purple、amber、red、pink、green、teal、inverted、trial、turbo；`contrast="low"` 使用 `-subtle` 淡化；尺寸 sm/md/lg；另有 pill 链接变体。
- 语义：green 健康、red 错误、amber 警告、blue 信息/生产环境、gray 中性；必须配文字，不依赖颜色。
- 规则：一行最多一个 badge；只放短元数据（状态、计划、环境、角色）；Title Case、最好一个词、最多两个词；使用规范术语（`Production` 不是 `Prod`，`Deployed` 不是 `Live`）。
- Badge 是静态标签，不加 `onClick`；可点击筛选器用 pill 或小 Button；无文字的颜色点用 Status Dot；成功不用对勾、错误不用 X，变体本身已经承载语义。
- 生命周期 badge（Alpha/Beta/Early Access）配 Tooltip 说明限制。

### Modal / Sheet / Toast

- Modal 结构：`ModalHeader` + `ModalTitle` + `ModalSubtitle` + `ModalBody` + `ModalInset` + `ModalActions`；移动端自动变 bottom sheet；`aria-labelledby` 指向标题。
- 焦点：打开时初始焦点由 `initialFocusRef` 指定；Tab 受困在 modal 内；关闭后回到触发元素；破坏性操作初始焦点放在 Cancel；成功/错误后的焦点去向按结果区分。
- 关闭：非破坏性支持 Escape 与外部点击；破坏性且有未保存输入时不要自由关闭；高风险操作要求输入资源名才启用主按钮；Enter 不得直接触发破坏动作。
- 文案：body 用句子式大小写，1–3 句，先说后果再讲级联影响；不可逆写 “This cannot be undone.”；部分级联写 “Some effects cannot be undone.”。
- Toast：渲染在 modal 之上且保持可交互，不关闭 modal；关闭后焦点回到 modal；body 滚动锁在 modal 卸载的同一 tick 恢复。
- 滚动：长内容用 `sticky` 处理头部/操作区；`overscroll-behavior: contain` 防止滚动穿透。

### 表单

- 每个控件都要有 label；点 label 能聚焦控件；错误就近放在字段旁，不用只靠顶部摘要。
- 不要预先禁用提交按钮；提交后再禁用、显示 spinner，并用幂等键防重复。允许粘贴与输入，不要阻断用户。
- 移动端输入字号 ≥16px；`inputmode`/`type`/`autocomplete` 要正确；验证码允许粘贴、兼容密码管理器。
- placeholder 显示示例值并以省略号结尾；警告未保存更改；OTP、搜索、编码输入关闭拼写检查。

### 表格、列表与数据

- 表格用语义 `<table>`：caption、thead、tbody、tfoot 可选；表格占满证据宽度；数字列右对齐、文本列左对齐；表体按基线对齐，多行表头才底对齐。
- 不把宽表压进窄栏，也不让宽表在宽 section 里孤零零地窄着；窄屏在表格容器内部横向滚动，不隐藏页面 overflow。
- 不要每项都套卡片，不要嵌套面板；边界和表面只有在表达分组、选中、交互或对比时才值得存在。
- 图表：长度编码使用零基线；同组柱共享同一比例；直接标注优于图例；数据标记直角；每个 plot 只有一个 tab stop，方向键/Home/End/Escape 可操作，并提供可访问的数据表。
- 编号、地址、时间戳、SKU 用 Geist Mono；正文、KPI 名称、按钮用 Geist Sans。等宽不是“代码专用”，而是“可逐字符核对的字段专用”。

### 导航与命令

- 组件库覆盖 command-menu、keyboard-input、tabs、breadcrumbs、menu、context-menu、drawer、sheet、scroller；快捷键用平台符号并本地化。
- 每个手势都要有 tap/click 与键盘替代；`touch-action: manipulation`；不要做只有悬停才出现的操作。
- 空、稀疏、密集、错误状态都要设计；长内容与短内容都不能破坏布局。

## 5. 动效规律

- **总原则**：“Default to stillness.” 不加自动滚动 marquee、模拟打字光标、装饰性脉冲状态点、滚动触发逐段显现、hover 移动图片、视差、弹跳、电影式转场或声音。
- **只允许三种理由**：解释状态变化、保持空间连续性、确认动作完成。基础体验必须在没有动效时也完整。
- **制品规范给出的具体值**：图表淡入 150–180ms；几何/尺寸变化 240ms；减速无回弹；图表只揭示一次，reduced motion、打印和静态导出直接显示完整图表。
- **产品生产样式采样（社区测量，非官方 API）**：hover/状态 150ms、popover/tooltip 200ms、overlay/modal 300ms；常用 `ease-out` 或 `cubic-bezier(0.4, 0, 0.2, 1)`。这只是采样，不是 Geist 文档承诺。
- **实现顺序**：CSS 动画 > Web Animations API > JS 动画库；只动 `transform` 与 `opacity`；不动 width/height/top/left；禁止 `transition: all`。
- **可中断**：动画必须能响应用户输入；不要自动播放；不要用动效掩盖布局抖动；`transform-origin` 要指向变化来源。
- **加载**：spinner/skeleton 延迟约 150–300ms 出现，并保持约 300–500ms；按钮保留原标签 + spinner，不用 spinner 替换文字。
- **长动画**：与内容同时存在且超过 5 秒的动画必须提供 pause/stop/hide（WCAG 2.2.2）。
- **减少动态**：`prefers-reduced-motion` 提供静态或淡化替代；不能只把时长设为 0 而丢失“正在加载/已成功”的反馈。
- **对比**：hover、active、focus 状态应增加对比度，而不是变灰或变淡。

## 6. 信息密度与排版策略

- **没有 density 档**：Geist 不提供 comfortable/compact 模式。它靠“文字角色 + 1px 细线 + 单色 + 去卡片”获得密度，而不是压缩控件。
- **两种阅读速度**：`design.md` 要求每个制品同时支持“执行路径”（先给答案、主张、证据）与“审计路径”（精确表格、假设、来源）。顺码可映射为“扫码主屏”与“明细/日志面板”。
- **行长**：正文约 60–68 个拉丁字符；CJK 没有官方数值，工程上按 30–36 个汉字、最多 40 个汉字控制。中文行高取 1.6–1.7，英文正文 1.5。
- **中文回退**：Geist 不含 CJK，`font-family` 必须显式接 `"PingFang SC", "Noto Sans SC", "Source Han Sans SC"` 等系统 Han；中文不要套用 Geist 的负字距（-0.06em 会让汉字挤在一起）。
- **等宽声部**：Geist Mono 用于代码、命令、路径、快捷键、原始 token、时间戳、短 ID、区域/计划/SKU/账户/环境名，以及图表标签与轴刻度；不要用 Mono 排长段落或整张表。
- **Mono 的“控制台语气”**：图表标签、元数据常用 12–13px、大写、Geist Mono；它把营销页、文档和产品连成一种“开发者控制台”气质。
- **数字**：`tnum`；金额、百分比、日期、数量、序号在表格中必须等宽，避免逐行跳动。
- **压缩感**：大标题的负字距是 Geist 的身份；正文不加字距，中文不加。不要把负字距下沉到 14px 以下。
- **稀疏与密集并存**：营销/文档可以 96–120px 大留白；产品内则用 4/8/12/16px 小节奏和细线保持高密度。两者共享同一套字阶与灰阶，不共享同一套 spacing。

## 7. 可访问性

- **基线**：WCAG AA；正文 ≥4.5:1，非文本 ≥3:1；颜色永不单独承载信息，状态要配文字/图标。
- **Web Interface Guidelines 的硬规则**：全流程键盘可用并遵循 WAI-ARIA APG；焦点可见且不被 sticky/overlay 遮挡；提交后聚焦第一个错误；提供 skip link 与层级标题；异步更新用 polite `aria-live`。
- **目标**：≥24px；移动端 ≥44px；视觉目标小则扩大命中区；checkbox/radio 的 label 与控件共享一个宽裕命中区。
- **输入**：移动端字号 ≥16px；不禁用 zoom；不要阻断粘贴/输入；错误贴近字段；不要预禁用提交；兼容密码管理器。
- **焦点管理**：modal 焦点陷阱与归还；关闭后回到 trigger；错误后焦点留在 modal 内；成功后才回到 trigger；初始焦点不能落在危险操作上。
- **减少动态**：提供 reduced-motion 变体；动画要可中断；长动画有控制；不自动播放。
- **数据可视化**：每个 plot 一个 tab stop，方向键/Home/End/Escape 导航，键盘可读的播报，提供数据表或 disclosure；颜色用色盲友好调色板。
- **对比度方法**：Vercel Web Interface Guidelines 建议优先 APCA 而不是只用 WCAG 2；但合规审计仍以 WCAG 2.2 AA 为底线。顺码应两者都跑：WCAG 保合规，APCA 看强光下的真实可读性。
- **语义**：原生语义优先于 ARIA；用 `<button>`/`<a>` 区分动作与导航；图标按钮有可访问名；有可见文字时不要加会覆盖它的 `aria-label`；`translate="no"` 包住品牌/代码术语。

## 8. 反模式

- 装饰性渐变、发光、blob、纹理、玻璃、纸感、装饰性阴影与假深度。
- 每项都套卡片、嵌套卡片、重复的指标盒、图标方块、普通元数据也做成 pill badge。
- 全大写 eyebrow、kicker、装饰性章节号、em dash 堆叠；用问句或 “It's not X, it's Y” 做标题。
- 过小、过灰的正文；任意字号；同层信息不同字号；基线不对齐。
- 用 Mono 排整段正文或整张表；混用多个不相关字体家族；把所有文字都设成 `text-base`。
- 自动滚动 marquee、模拟打字、状态点脉冲、滚动揭示、视差、弹跳、电影转场、声音。
- 动画 width/height/top/left；`transition: all`；不可中断的动画；动效阻塞阅读。
- 用颜色单独表达状态；因为“数字好”就把有利数字标绿；无意义的彩色图表。
- 宽表被压进窄栏；表格不占满证据宽度；数据标记做圆角；柱形不共享比例；图例优先于直接标注。
- 为普通元数据滥用 Badge；Badge 当按钮；Badge 里塞两个图标；Badge 文案写成句子。
- 禁用提交按钮直到所有字段填完；阻断粘贴；用 placeholder 替代 label；移动端输入字号小于 16px。
- 过度扁平：为追求“极简”去掉边框/焦点/状态，在强光下失去可操作线索。
- 编造命令、界面状态、日期、指标；使用假截图、库存图片、装饰性品牌标记。

## 9. 工程代价

- **字体**：Geist 是 OFL，可离线打包；但 Sans/Mono 不含 CJK，中文仍要系统 Han，包体只解决拉丁/数字。若打包，需子集化并用 `font-display: swap`，否则首屏会 FOUT；零依赖 PWA 也可以完全不打包，直接走系统字体。
- **系统字体回退栈**：
  - Sans：`"Geist Sans", -apple-system, "Segoe UI", Roboto, "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif`
  - Mono：`"Geist Mono", ui-monospace, "SF Mono", "Cascadia Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace`
  - 中文行高单独设为 1.6–1.7；拉丁/数字保持 1.5。
- **零依赖可借性**：
  - 令牌：只保留 2 个背景、10 级灰、5 个语义色、6 个半径、2 条阴影、4 个动效时长；变量名沿用 `--pf-*`，不需要 `--ds-*`。
  - 组件：不引入 `@vercel/geistcn`/React/Tailwind；用原生 button/input/dialog/table/dialog，CSS 变量 + `data-state` 实现按钮、Badge、Modal、Toast。
  - 图标：可参考 16px 网格、1.5 描边、`currentColor`；顺码已有图标矩阵，统一 viewBox 与描边即可，不必换图标库。
- **shadcn 生态**：`asChild`、cva variants、`data-slot` 的设计值得学，但它们是 React 组合方案；顺码可直接用属性选择器与 CSS 变量复现，不增加构建链。
- **阴影成本**：Vercel 的“无阴影/极轻阴影”适合 OLED 与高对比屏，且省 GPU；顺码在强光下更应依赖 1px 线 + 表面明度，不要把层级交给模糊阴影。
- **字体度量**：Geist Sans 的 x-height 530、cap 710；换到系统字体时视觉大小会变。若用 `size-adjust` 或 `ascent-override` 做 fallback，务必用实机截图校验，不要只看 CSS 计算值。
- **文档**：Geist 的 `.md`/`Accept: text/markdown` 机制成本极低，值得顺码直接采用：`docs/` 与 `tokens/spec.json` 作为源，构建时生成一页 Markdown 契约，方便 agent 读取与人工审计。
- **兼容性**：`font-variant-numeric: tabular-nums`、`overscroll-behavior`、`:focus-visible`、`prefers-reduced-motion` 在 Android WebView 上按目标版本验证；降级时保留数字等宽与焦点可见。

## 10. 审美取向与辨识度

- **视觉公式**：白/黑画布 + Geist 紧缩大标题 + 灰色正文 + 1px 灰线 + Geist Mono 小标签 + 极轻/无阴影 + 小圆角。它像一份排版极好的技术文档，而不是“消费级卡片墙”。
- **瑞士网格 + 终端感**：严格列对齐、左对齐文本、句子式标题、直接标注；Mono 用于数据，Sans 用于叙述。这种“技术文档感”是 Vercel 最稳定的品牌资产。
- **克制的色彩**：默认单色；颜色只给状态、动作、数据差异；chart token 1–6 只用于数据序列。深色不是“黑灰蓝”，而是纯黑 + `#EDEDED` 文本 + `#2E2E2E` 细线。
- **形状**：6/8px 小圆角、圆形只给图标按钮、pill 只给营销动作；数据标记直角。避免“什么都圆”的软糖感。
- **阴影**：不是没有层级，而是用 1px 环、极低透明投影、表面明度三者叠加；在亮色/暗色都像“贴上去的一张纸”，不是“浮起来的玻璃”。
- **与 Spectrum 的差异**：Spectrum 是“圆润的企业秩序”，Geist 是“收干的工程文档”；Spectrum 用蓝色和轻阴影表达动作，Geist 用黑白、细线和等宽字符表达技术可信度。
- **对顺码的启示**：不要照搬 Vercel 的品牌冷感；借它的“单色纪律、细线层级、等宽字段、静止优先”，在强光下再加高对比与 48px 触控，形成“工业工具箱里的技术文档”气质。
- **与 Spectrum 的合流**：Spectrum 给出可计算的骨架（间距梯、密度一步规则、CJK 行高、3:1/4.5:1、触控 ×1.25），Geist 给出可感知的皮肉（单色、1px 线、紧缩标题、Mono 数据声部、静止）；3.0 只保留两者交集，冲突处服从强光与单手操作。

## 11. 对顺码的可借鉴清单 Top 8

1. **默认静止 + 动效预算**
   - 机制/取值：只允许解释状态变化/连续性/确认；图表淡入 150–180ms、几何 240ms；生产采样 150/200/300ms；无弹跳、无视差、无 marquee；reduced-motion 给静态或淡化替代。
   - 用法设想：扫码成功只做 150ms 的填充/文字切换，不做彩带、不做缩放弹跳；底部面板 220ms 进入、190ms 退出；连续扫码时关闭非必要过渡。震动反馈交给原生 haptics，不靠动画。
   - 风险：过静会让“已扫成功”缺少反馈；必须用文字、填充、对勾、触觉四重确认，且不能只靠动画。
2. **单色优先 + 语义色稀缺**
   - 机制/取值：浅色 `#FFFFFF/#FAFAFA/#171717/#4D4D4D/#EAEAEA`；深色 `#000/#EDEDED/#A1A1A1/#2E2E2E`；默认单色，颜色只给状态/动作/数据，且配非色线索。
   - 用法设想：顺码主界面用纸白/墨黑/灰阶；蓝色只给主操作与焦点；红/橙/绿只给错误/警告/成功，并配文字与图标。数据差异用明度与线型，不靠彩虹色。
   - 风险：工业场景的紧急状态需要强色，纯单色会降低远距离识别；把危险色限制在错误/停止类动作，并保持 4.5:1。
3. **1px 细线 + 去装饰阴影**
   - 机制/取值：1px hairline；无 elevation scale；浮层才允许极轻半透明阴影；圆角 6/8/12/16px；图表直角。
   - 用法设想：顺码列表行、分组、卡片全部用 1px 线 + 表面明度差；只有 `<dialog>`/底部面板用一层阴影 + 1px 边框。表格与进度条保持直角，避免圆角削弱读数。
   - 风险：强光下 1px 线会“消失”；线的对比需 ≥3:1，且用 1px 线 + 色面差双保险。低端屏上 1px 可能渲染成 0.5px，要在实机检查。
4. **Geist 字阶与“紧缩只给拉丁大标题”**
   - 机制/取值：Heading 72–16，字距 40–96px 为 -0.06em、32/24px 为 -0.04em、更小 -0.02em；正文 16/24、14/20、13/18；正文 60–68 拉丁字符。
   - 用法设想：顺码页标题 24/32，字距 -0.02em（仅拉丁/数字）；中文标题不加负字距；正文 15/24，紧凑 13/18，标签 12/16。大数字/KPI 用 -0.02em 收紧。
   - 风险：Geist 的负字距对汉字是灾难；中文必须 `letter-spacing: 0` 或轻微正值。Geist 与系统 Han 混排时 x-height 不一致，需实机调字号。
5. **等宽数据声部 + 等宽数字**
   - 机制/取值：Geist Mono 用于编号、地址、时间戳、短 ID、快捷键、图表标签；`tnum` 对齐数字；Mono 标签常用 12–13px 大写。
   - 用法设想：顺码料号、批次、库位、数量、日期、扫码原文一律 `--font-mono` + `tabular-nums`，13px；正文、按钮、标题用 Sans。扫码结果卡片把“原始码”用 Mono 展示，便于逐字符核对。
   - 风险：中文料名/备注用 Mono 会难看且不稳定；只对 ASCII 标识符用 Mono，中文说明回到 Sans。Mono 的 13px 在强光下偏小，需 ≥13px 并提高字重到 500。
6. **两种阅读速度：执行路径 + 审计路径**
   - 机制/取值：每个界面先给答案/主张/下一步，再给完整表格、假设与来源；表格占满证据宽度，数字右对齐，图例让位于直接标注。
   - 用法设想：顺码主屏只显示“当前件、下一件、剩余数量、主操作”四个决策元素；明细面板/日志页展示完整时间线、操作者、设备、原始码、异常原因。两处共用同一数据源，避免口径漂移。
   - 风险：两套视图容易重复或矛盾；必须定义“主屏是摘要、明细是证据”的单一事实源，并让摘要字段可追溯到明细。
7. **表单与触控的硬规则**
   - 机制/取值：命中 ≥24px，移动端 ≥44px；输入字号 ≥16px；不预禁用提交；错误就近；不阻断粘贴；异步更新 polite `aria-live`；长任务给暂停/停止。
   - 用法设想：顺码数量输入 16px、48px 高；扫码失败时错误贴在输入框下方并聚焦；提交按钮在提交前保持可用；重复扫码用幂等键防重复入账；读屏播报“已扫 12/30”。
   - 风险：表单越“宽容”越容易误提交；需要二次确认仅用于破坏性操作，普通扫码不要加确认弹窗。
8. **Badge/状态纪律与可访问命名**
   - 机制/取值：一行最多一个 Badge；短词、规范术语；green/red/amber/blue/gray 语义固定；Badge 不可点击；无文字用 Status Dot；图标按钮必须有 `aria-label`；有可见文字时不加覆盖式 `aria-label`。
   - 用法设想：顺码行状态用“待扫/已扫/异常”文字 badge，颜色只做辅助；点击筛选改用 48px 的 chip/button；纯色点只在空间极窄的进度网格中使用，并在旁边保留图例。
   - 风险：Badge 过多会让列表变成“彩色糖果”；一屏最多一个状态 badge，其余状态用文字或行内标记。

## 12. 2030–2040 演进预判

1. **“静止”会变成可测量的动效预算**
   - 依据：`design.md` 已把 “Default to stillness” 写成硬规则，并给出图表 150–180/240ms；Web Interface Guidelines 对加载延迟、5 秒控制、`prefers-reduced-motion` 都有可检查条款。
   - 预判：2030–2040 的 CSV/CI 会像查性能预算一样查“每屏动效数、最大时长、是否可中断、是否尊重 reduced-motion”。顺码可先把 `--motion-*` 令牌与“每屏一个高注意力过渡”做成构建断言。
2. **色彩从 sRGB 十六进制转向“感知对比度 + 宽色域”**
   - 依据：Geist 色彩文档已支持 P3；Vercel Web Interface Guidelines 建议优先 APCA；`design.md` 用 200/500/700–800/900–1000 的数据色角色约束对比度。
   - 预判：下一代令牌会直接携带 APCA/OKLCH 对比目标与 P3 回退，而不是只给 hex；设计系统会自动验证“在强光主题下是否仍可读”。顺码应保留 WCAG 2.2 审计，同时增加 APCA 目标与 OKLCH 生成，避免只做“合规但看不清”。
3. **机器可读文档成为设计系统的第一接口**
   - 依据：Geist 每个文档页支持 `.md` 与 `Accept: text/markdown`；Vercel 有 `design.md`、agent skill、`Teaching agents product design` 等文章；Geist 文档本身被用作 agent 的组件/规则来源。
   - 预判：2030–2040 的设计系统会同时发布“人读文档 + agent 规则 + 组件 API 契约 + 可执行审计”，设计系统团队的一部分工作是维护这些契约。顺码的 `tokens/spec.json` 已经是好的起点，下一步是生成机器可读的 `design.md` 与校验器。
4. **“执行路径 / 审计路径”成为高密度工具的标准信息架构**
   - 依据：Vercel `design.md` 要求每个制品支持两种阅读速度；表格占满证据宽度、数字右对齐、直接标注优先；Geist 组件覆盖 table、relative-time-card、json-view、code-block 等审计型组件。
   - 预判：未来的工业/开发者工具会把“决策面”和“证据面”显式分层，主屏只保留下一步动作，证据面可展开、可导出、可审计。顺码 3.0 应把“扫码主屏”和“追溯面板”架构化，而不是把日志塞进主屏。
5. **可变字体与跨脚本度量对齐成为默认工程**
   - 依据：Geist 四家族共享 x-height 530/cap 710，Serif 用 ELSH 轴；Geist Sans/Mono 均为 9 字重；Spectrum 用 Adobe Clean VF 与 Han 分脚本。两者都把“多脚本度量”当作系统问题。
   - 预判：未来字体栈会按脚本自动匹配 x-height/字重/字距，CJK 与拉丁不再靠手工补偿；可变轴用于强光/低视力/窄屏。顺码目前可先用 `size-adjust`、独立中文行高与系统 Han 做“手工度量对齐”，为未来可变字体留接口。

## Sources

- https://vercel.com/geist
- https://vercel.com/geist/introduction.md
- https://vercel.com/geist/colors.md
- https://vercel.com/geist/colors
- https://vercel.com/geist/materials.md
- https://vercel.com/geist/materials
- https://vercel.com/geist/typography.md
- https://vercel.com/geist/grid.md
- https://vercel.com/geist/button.md
- https://vercel.com/geist/badge.md
- https://vercel.com/geist/modal.md
- https://vercel.com/design.md
- https://vercel.com/design
- https://vercel.com/font
- https://github.com/vercel/geist-font
- https://github.com/vercel-labs/web-interface-guidelines
- https://vercel.com/blog/design-engineering-at-vercel
- https://vercel.com/blog/introducing-geist-serif
- https://vercel.com/blog/introducing-geist-pixel
- https://vercel.com/blog/ai-powered-prototyping-with-design-systems
- https://vercel.com/blog/teaching-agents-product-design-at-vercel
- https://blog.adobe.com/en/publish/2023/12/12/adobe-unveils-spectrum-2-design-system-reimagining-user-experience-over-100-adobe-applications
- https://shadcn.io/design/vercel
