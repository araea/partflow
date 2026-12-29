# GOV.UK Design System（GOV.UK Frontend）· 调研档案

> 调研日期：2026-12-29。基准：`govuk-frontend` 6.6.0（npm 最新，2026-10 发布；v6.0.0 为 2026-02 破坏性版本）、GOV.UK Design System 网站与 GOV.UK Frontend 文档；源码取 `alphagov/govuk-frontend` `main`。对照：NHS.UK Design System（`nhsuk-frontend` 10.7.2 + NHS digital service manual）。
> 用途：顺码 PartFlow 3.0 跨体系设计调研。只取机制、数值与思想，不照搬 0 圆角、19px 正文与低密度。

## 1. 设计哲学与定位

**一句话**：英国政府面向全体公众的服务设计系统——以「一页一事」、语义 HTML 渐进增强、提交时校验 + 置顶错误摘要、可验证的 WCAG 2.2 AA 为骨架，用最少装饰换取最广人群的可读与可操作。

三条原则：

1. **为所有人（"This is for everyone"）**：WCAG 2.2 AA 是基线，不是加分项；官网写明英国「1 in 5 people report having a disability」。强约束落在焦点、错误、对比、缩放上。
2. **渐进增强**：策略文档给出 3 步——从正确语义 HTML 开始；没有 CSS 时主内容仍可用；没有 JavaScript 时体验仍可用，JS 只做增强并配回退。
3. **证据优先、默认克制**：可访问性策略把问题分为「evidenced」与「theoretical」，通常先处理有研究/数据/用户反馈证据的；社区原则是 "Start with what exists"、"Anyone can contribute evidenced-based changes"。

背景补充：`gov.uk/guidance/government-design-principles` 现为 11 条（2012-04-03 发布，2025-04-02 加入第 11 条 "Minimise environmental impact"）；GOV.UK Design System 按 styles / components / patterns 三层组织，模式（pattern）是跨组件、跨服务的用法约定。

对顺码的定位差异：GOV.UK 面向公众低频长表单、单列低密度；顺码是车间高频单手扫码。取「错误摘要、44px 命中、提交时校验、焦点高对比、单列/一事一屏」，不取 0 圆角、19px 正文与内容驱动的表格行高。

## 2. 度量体系

**间距：5px 节律，0–9 共 10 步**（`settings/_spacing.scss`）：

| 单位 | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 小屏（≤640px） | 0 | 5 | 10 | 15 | 15 | 15 | 20 | 25 | 30 | 40 |
| 平板及以上（≥641px）/ 静态 | 0 | 5 | 10 | 15 | 20 | 25 | 30 | 40 | 50 | 60 |

- 0–3 不随断点变；responsive 用 `govuk-responsive-margin/padding(n)`，静态用 `govuk-spacing(n)`，覆盖类用 `govuk-!-margin-*` / `govuk-!-static-*`。

**断点与布局**（`settings/_media-queries.scss`、`_measurements.scss`、官网 layout 页）：

- 断点：mobile 320px、tablet 641px、desktop 769px。
- 容器宽：源码 `$govuk-page-width: 960px`（6.6.0 编译后 `.govuk-width-container{max-width:960px}`）；官网 layout 页 2026 文案写 "default maximum page width is 1020px"——文档与源码不一致，以源码 960 为准。gutter 30px（半栏 15px）。
- 网格列：full / one-half / one-third / two-thirds / one-quarter / three-quarters；主内容永远放 two-thirds；单行 ≤75 字符；先按单列设计（"Design for small screens first, starting with a single-column layout"）。

**边框宽度**：标准 5px、宽 10px、窄 4px、表单控件 2px、焦点 3px、hover 10px；错误表单组 5px。

**字阶（v6.0.0，2026-02 更新）**（`settings/_typography-responsive.scss`，单位 px）：

| 级别 | 小屏 字号/行高 | 大屏 字号/行高 | 典型类 |
| --- | --- | --- | --- |
| 80 | 53/55 | 80/80 | 仅特殊场景 |
| 48 | 32/35 | 48/50 | `govuk-heading-xl` |
| 36 | 27/30 | 36/40 | `govuk-heading-l` |
| 27 | 21/25 | 27/30 | 仅特殊场景 |
| 24 | 21/25 | 24/30 | `govuk-heading-m`、`govuk-body-l` |
| 19 | 19/25 | 19/25 | `govuk-heading-s`、`govuk-body` |
| 16 | 16/20 | 16/20 | `govuk-body-s` |

- v6 移除了 14 级；16、19 全尺寸固定；24/27 小屏由 18/20 提到 21/25；36 小屏由 24/25 提到 27/30。根字号 16px，CSS 以 em/rem 输出（便于缩放）。
- 行高全部是 5px 的整数倍（官网 type scale 页明确）；字体 `"GDS Transport", arial, sans-serif`；字重 400 regular / 700 bold；打印另有 pt 值。
- **圆角**：全局 0（按钮、输入框 `border-radius: 0`；无圆角 token）。
- **阴影**：无 elevation 体系；唯一「实体阴影」是按钮下方 2px 硬阴影（`box-shadow: 0 2px 0`），另用 box-shadow 画焦点下划线/描边。无 z-index token 体系。
- **目标尺寸**：输入框高 40px（2px 边框，`height: 40px`）；按钮视觉高 38px（19px 行高 + 8/7px 内边距 + 2px 边框）加 2px 底阴影，`::before` 向上下左右外扩（上 −2、下 −4、左右 −2）后命中高 44px；checkbox/radio 视觉 40px + 4px 缝隙 = 44×44px 不可见命中区（`$govuk-touch-target-gutter: 4px`）。WCAG 2.2 AA 只要求 24×24px，44×44px 是 2.5.5 AAA；GOV.UK 承诺 AA，不宣称 AAA。
- **缩放**：无障碍声明写明可「zoom in up to 400% without the text spilling off the screen」；400% 于 1280px 等价 320 CSS px 重排（WCAG 1.4.10 Reflow）。

## 3. 令牌架构

**两层：调色板 → 功能色**（`settings/_colours-palette--internal.scss`、`_colours-functional.scss`）。

- 调色板（v6 换成 GOV.UK 品牌 web palette）：blue / green / teal / purple / magenta / red / orange / yellow / brown / black + white；每个色相有 primary、tint-25/50/80/95、shade-25/50（blue 多 shade-10，teal 多 accent）。例：blue `#1d70b8`、green `#0f7a52`、red `#ca3535`、yellow `#ffdd00`、black `#0b0c0c`、black tint-80 `#cecece`、blue tint-95 `#f4f8fb`。访问：`govuk-colour("blue", $variant: "tint-25")`。
- 功能色 21 个角色，访问：`govuk-functional-colour("error")`。默认映射：brand `#1d70b8`、text `#0b0c0c`、inverse-text `#ffffff`、body-background `#ffffff`、template-background / surface-background `#f4f8fb`、secondary-text `#484949`、focus `#ffdd00`、focus-text `#0b0c0c`、error `#ca3535`、success `#0f7a52`、border `#cecece`、input-border `#0b0c0c`、hover `#cecece`、link `#1a65a6`、link-visited `#54319f`、link-hover `#0f385c`、link-active `#0b0c0c`、surface-text `#0b0c0c`、surface-border `#8eb8dc`、print-text `#000000`。
- 规则（官网 colour 页）：始终用 GOV.UK 调色板；不要复制 hex；用 `govuk-functional-colour("brand")` 而不是 `#1d70b8`；只在角色设计的语境里用变量（普通红色用 `govuk-colour("red")`，不用 `functional-colour("error")`）；用 token 才能随升级自动拿到最新色板。
- **CSS 自定义属性**：`$govuk-output-custom-properties: true` 时输出 25 个 `--govuk-*`：21 个功能色 + 3 个断点 + 1 个版本号，如 `--govuk-brand-colour`、`--govuk-focus-colour`、`--govuk-link-colour`、`--govuk-breakpoint-tablet`、`--govuk-frontend-version`。功能色可被服务覆盖（`$govuk-functional-colours` 映射校验，未知名称直接报错）。
- **v6 变化（2026-02）**：调色板换 web palette；删去 `light-grey` 等冗长键与 `govuk-tint`/`govuk-shade` 函数；applied-colours 体系重写（更小 CSS）；v6.2 起全面 `@use`/`@forward`；最低 Dart Sass 1.79（弃 LibSass/Ruby Sass）。
- **NHS.UK 对照**：NHS 是 4px 基数（见下），色板用 Sass 变量为主（`$nhsuk-link-colour: #005eb8`、`$nhsuk-focus-colour: #ffeb3b`、`$nhsuk-error-colour: #d5281b`、`$nhsuk-success-colour: #007f3b`、`$nhsuk-text-colour: #212b32`、`$nhsuk-border-colour: #d8dde0`、grey-5 `#f0f4f5`；link hover `#7c2855`、visited `#330072`、active `#002f5c`）。不同点：NHS focus 黄更偏 lemon（`#ffeb3b`），GOV.UK 是 `#ffdd00`；NHS link 是 `#005eb8`，GOV.UK v6 是 `#1a65a6`；NHS 无 25 个 custom property 层。

## 4. 组件语法

**焦点（核心机制）**（`helpers/_focused.scss`）：

- 文本链接 `govuk-focused-text`：3px 透明 outline + 黄底 `#ffdd00` + 黑字 + `box-shadow: 0 -2px focus, 0 4px focus-text`（下划线变 4px 黑条）；多行链接加 `box-decoration-break: clone`。
- 区块 `govuk-focused-box`：`box-shadow: 0 0 0 4px focus, 0 0 0 8px focus-text`（黄 4px 内环 + 黑 4px 外环）。
- 表单输入 `govuk-focused-form-input`：3px 黄色 outline，`outline-offset: 0`，再加 `inset 0 0 0 2px input-border`（黑内衬）。

**按钮**（`components/button/_mixin.scss`、官网 button 页）：

- 默认（primary）v6 为绿底：green `#0f7a52`，hover green shade-25 `#0b5c3e`，硬阴影 green shade-50 `#083d29`；secondary：black tint-95 `#f3f3f3` 底 + 黑字，hover tint-80 `#cecece`，阴影 tint-50 `#858686`；warning：red `#ca3535` 白字，hover shade-25 `#982828`，阴影 shade-50 `#651b1b`；inverse：白底用于深色背景（与背景 ≥4.5:1）。另有 start button（实质是 `<a>` 链接，带箭头图标）。
- 尺寸：19px/19px regular；padding 上 8px、下 7px、左右 10px；2px 透明边框；无圆角；`box-shadow: 0 2px 0`；`:active { top: 2px }` 模拟按下；全宽（小屏）→ 平板起 `width: auto`。
- 命中：`::before` 外扩到含阴影，命中高 44px；`:active::before` 同步上移保持点击。
- 规则：句首大写描述动作；一页只有 1 个 default/primary 按钮（组内也只 1 个）；主按钮左对齐表单左缘；不要多个 default 按钮；警告按钮只用于难以撤销的严重后果并加确认步，且不能只靠红色；disabled 对比差、尽量不用，除非研究证明有帮助；按钮组 2 个以上用 `govuk-button-group`（小屏上下叠、宽屏并排）；不要用按钮做导航（start button 用链接）。

**表单与校验**（`patterns/validation`、`patterns/question-pages`、text input / error message / error summary 文档）：

- 输入框：40px 高、2px 黑边框、0 圆角；label 在输入上方；有 hint 时在 label 与输入之间；不把 placeholder 当 label。
- **校验时机**：提交时校验，不在失焦时校验，不在输入中途校验；服务端校验永远必须有，客户端校验可选；禁用 HTML5 校验（`<form novalidate>`，不加 `required` 属性）——HTML5 气泡无法与设计系统一致且不可控。
- 校验后：原样回显已填内容（"keeping information that failed validation"）；`<title>` 前加 "Error: "；页顶显示 Error summary 并移焦点；每个出错字段旁显示 Error message。
- 容错：接受无害的多余字符与无歧义的不同格式（数字里的额外字符、首尾空白、听写伪影），不要用校验筛资格/权限。
- **Error summary**（`components/error-summary`）：放 `<main>` 顶部、面包屑/Back link 之下、`<h1>` 之上；只要有一个错误就必须显示；标题固定 "There is a problem"（`<h2>`，24px bold）；5px 红边框、padding 15/20px、19px 正文、入口链接加粗、`role="alert"`；JS 初始化时自动聚焦（可用 `disableAutoFocus` 关闭）；每个列表项链接到出错答案——单字段链到字段，多字段问题链到第一个出错字段，radio/checkbox 链到第一个选项；链接文字与行内错误**逐字相同**。
- **Error message**：放在 label/hint 之后、输入之前；红字 + 组级 5px 红左边框；组件内含视觉隐藏前缀 "Error:"（读屏读出）；`aria-describedby` 同时引用 hint id 与 error id；错误时不清空任何字段。
- 文案：说明「发生了什么 + 怎么改」；直接复用问题/字段标签里的词；具体（"Enter how many hours you work a week"），空字段用祈使句；禁用通用句（"An error occurred"、"Answer the question"、"Select an option"、"This field is required"）、技术术语（"form post error"、"error 0x0000000643"）、"forbidden/illegal/you forgot/prohibited"、"please"、"sorry"、"valid/invalid"、"oops"；屏幕上已有示例时不在错误里重复举例。
- **一页一事**：Question pages 必须包含 Back link + 页面标题 + Continue 按钮（用 "Continue" 不用 "Next"，左对齐）；单问题时把 `<label>`/`<legend>` 内容直接作为页面标题（读屏只读一次）；不同页面标题不重复，大节用 `govuk-caption`；分组问题需用户研究支持；Back link 不破坏浏览器返回；进度指示器先测试是否必要，只给「当前/总数」而不做成「显示全部问题 + 可跳转」的导航。

**布局**：单列优先；主内容 two-thirds（≤75 字符/行）；可用 two-thirds + one-third；`govuk-width-container` 只管最大宽，`govuk-main-wrapper` 负责上下 padding；`govuk-!-display-*`、`govuk-visually-hidden` 等工具类。

**弹层/导航**：无通用 modal 组件；用整页（one thing per page）与 Back link 代替；错误摘要就是「页面级反馈容器」。

**NHS.UK 对照**：按钮 48px（大屏 60px、small 40px）、圆角 4px、4px 硬阴影、19px bold；输入 40px；checkbox/radio 40+4=44px；错误摘要 4px 红边、heading 26px bold、focus 时黑 4px 边 + `box-shadow 0 0 0 4px #ffeb3b`；表格表头 2px 底边、单元格 1px；标题层级 64/48/36/26/22/19/16/14，正文 19/28（大屏）与 16/24（小屏），caption/表格样式随 26/19；间距 0–9 = 0/4/8/16/24/32/40/48/56/64（大屏），小屏逐级下调（3 为 8px，4–9 各比大屏少 8px），文档写 768px 断点，源码断点为 320/641/769/990。NHS 的错误摘要标题、文案 wording 直接引用 GOV.UK 研究与指南。

## 5. 动效规律

- **零动效**：`govuk-frontend` 6.6.0 的 SCSS 中没有 `transition` / `animation` 声明（仅 1 处注释），也没有时长/曲线/缓动 token；因此无需 `prefers-reduced-motion` 分支。
- 状态变化全部瞬时：按钮 `:active` 用 `top: 2px` 位移（硬阴影不变，模拟按下）；焦点黄底/黄框即时出现；错误摘要出现即聚焦。没有淡入、滑入、骨架屏。
- 设计含义：不用动效掩盖延迟；反馈靠文案、颜色、位置与焦点；页面跳转是整页导航（浏览器原生），不模拟转场。
- NHS.UK：除 Scroll 组件（`transition: opacity 0.2s ease-out`，部分状态 0.05s）外同样没有动效；两家都把「动效」排除在设计语言之外。
- 对顺码：GOV.UK 证明「没有动效也能通过 AA 与用户研究」；顺码保留运动只用于空间连续（sheet 进出、路由横滑），状态反馈一律瞬时，`reduced-motion` 归零即可自然满足。

## 6. 信息密度与排版策略

- 正文 19/25、小号 16/20；标题 24/30、36/40、48/50；行高 5px 整数倍形成纵向节律；行宽 ≤75 字符；单列 + 大量留白；一页一事把长表单拆成页面而不是压紧表格。
- 无密度切换（没有 compact/comfortable）；v6 把最小字号从 14 提到 16，并整体抬高小屏字号——方向是「更大更易读」，不是「更密」。
- 表格（`components/table/_mixin.scss`）：正文 19px；表头 700 bold；单元格 padding `10px 20px 10px 0`；1px bottom 边框（`--govuk-border-colour`）；caption bold；数字列 `.govuk-table__cell--numeric` 右对齐并启用 `govuk-font-tabular-numbers`（`font-variant-numeric: tabular-nums`）；`govuk-table--small-text-until-tablet` 在 <641px 时降到 16px。行高由内容决定（约 45–50px，无固定行高 token）。
- 等宽数字：`govuk-font($size, $weight, $tabular: true)` 可给任意文本加 tabular numbers；输入框与 character-count 也默认用 tabular。
- 图标极少（chevron、search、start arrow），均为小尺寸内联 SVG 且 `aria-hidden="true"`；不用图标承担语义。
- NHS 表格：正文 19/28（大屏），表头 2px 底边，单元格 1px，行距更松；整体比 GOV.UK 再大一号。

## 7. 可访问性

**策略（`accessibility/accessibility-strategy`）**：

- 三套原则：WCAG 4 原则（Perceivable / Operable / Understandable / Robust）；通用设计 7 原则（Equitable use … Size and space for approach and use，第 6、7 条按 Web 改写）；渐进增强 3 步。
- 问题分类：**evidenced**（有新研究、数据、用户反馈、审计结果）与 **theoretical**；通常先处理 evidenced。新证据三问：是否已评估过、是否破坏 WCAG AA、是否高严重度。
- 高严重度三因子：有合理证据表明让某些人难以/无法完成任务；影响必需服务或关键基础设施；单个服务团队无法独立解决。争议三级升级：团队内 → 团队 + 社区 → GDS 无障碍监测团队/外部审计。
- 优先级 6 档：法律必须做 → 只有我们适合做 → 降低不可达实现风险 → 惠及更多服务 → 让服务团队更易做 → 锦上添花。活动分 4 类：设计系统基础、团队最擅长领域、英国政府流程、GDS 工具与培训。
- 指标：5 个初始指标 + 7 个备选；每 6 个月收集，无障碍声明每 6 个月复核，按季度规划。
- WCAG 版本策略：支持「最新发布且已发布至少一年」的版本；监管要求优先；先做到 AA，AAA 按 7 个因素逐条决定，做不到的 AAA 要记录。
- 测试：自动化工具（WAVE、Axe、jest-axe、@axe-core/puppeteer、html-validate）+ 手工（读屏、放大镜、高对比/显示模式、语音识别）；引 2017 GDS 研究「自动化只能发现约 30% 的问题」；多数无障碍用户研究来自服务团队，中心组不逐条做新研究。
- **无障碍声明**（`accessibility-statement`）：Design System 网站、Frontend 文档站、Frontend 代码库均「fully compliant with WCAG 2.2 AA」；可 400% 放大不溢出；2024-07 由 DAC 审计；声明 2019-10-23 编制、2024-12-18 复核。
- 提醒："Using the GOV.UK Design System in a service does not immediately make that service accessible." 仍需额外的研究、设计、开发与测试。
- 研究/设计原则：社区 3 条（Start with what exists / Contribute back and help others / Prioritise openness and honesty）；政府设计 11 条（含 2025 新增 Minimise environmental impact）。

**落地机制**（与顺码直接相关的数值）：

- 焦点永远可见：3px 黄 `#ffdd00` + 黑 `#0b0c0c` 字/下划线；输入 focus 加 2px 黑内衬。
- 错误不靠颜色单打：红边 + 红字 + 隐藏 "Error:" 前缀 + 摘要链接 + 标题前缀 + 焦点移动。
- 链接下划线：默认 `max(1px, .0625rem)`，偏移 `.1578em`，hover `max(3px, .1875rem, .12em)`。
- 目标：输入 40px、按钮命中 44px、checkbox/radio 44px；AA 底线 24px。
- 文本用相对单位（em/rem）；320px 重排；不假设设备。
- NHS 对比：WCAG 2.2 AA 4.5:1（小字）/3:1（≥24px 或 ≥19px bold 大字）；以 AAA 7:1 / 4.5:1 为目标（"aim for AAA as far as possible"）；"Do not rely on colour or position alone"；边框色 `#d8dde0` 在页面背景上对比不足，不能当信息线。

## 8. 反模式

- 失焦即校验、输入中途校验；用 HTML5 原生校验或 `required` 属性。
- 只有一个错误就不显示错误摘要；摘要放在 `<h1>` 之后；摘要链接文案与行内错误不一致；忘记给 `<title>` 加 "Error: "；忘移焦点。
- 通用错误文案（"An error occurred"、"An answer is required"）、"please/sorry/valid/invalid/oops"、技术错误码、把示例重复写进错误。
- 校验失败时清空已填答案；用校验筛资格/权限；拒绝无害多余字符。
- 一页多个 primary 按钮；按钮文案不是句首大写/不描述动作；用按钮做导航；无研究就禁用按钮；警告按钮用于可逆操作；只靠红色表达危险。
- 一个进度条同时「列出全部问题 + 可跳转 + 标当前」；无研究就加分步进度；用同一个页面标题跨多页。
- 0 圆角被当作「GOV.UK 风格」而无视其低密度与 19px 正文的语境照搬；用阴影/渐变/装饰图标；给重要内容加动效。
- 把 Design System 当合规证书（引用声明那句 "does not immediately make that service accessible"）。
- 无障碍问题没有证据就推翻既有决定（theoretical 应先找证据，而不是拍脑袋）。

## 9. 工程代价（零依赖原生可借鉴性）

- 体量：`govuk-frontend.min.css` 136,350 B → gzip 16.2 KB；`govuk-frontend.min.js` 46,777 B → gzip 11.4 KB；25 个 `--govuk-*` 自定义属性；零运行时依赖；Nunjucks 宏可选，Sass 构建用 Dart Sass ≥1.79。
- 结构：CSS 无 transition/animation；JS 是可选增强（错误摘要模块 101 行含注释与类型，核心逻辑约 30 行：初始化聚焦 + 点击链接时找 legend/label 再 `focus({preventScroll:true})`；`disableAutoFocus` 可关）。禁用 JS 时表单仍可提交、错误摘要仍显示（只是不自动聚焦）。
- 可零依赖手写移植的核心约 120–150 行 CSS：spacing 两行表、type scale 7 行、palette/functional 变量、焦点 3 个 mixin、按钮 2px 硬阴影 + 44px 伪元素命中、error summary/error message 样式、table 数字列。JS 只需 1 个函数（约 25 行）做聚焦。
- 不要移植：Nunjucks 宏、Sass 命名空间、完整 JS 组件初始化框架、`govuk-frontend-supported` 类机制。
- NHS.UK 对照：`nhsuk-frontend` 10.7.2 的 min.css 322,959 B → gzip 33.0 KB，仍零依赖；比 GOV.UK 重（组件更多、4px/48px 体系）；顺码若只要错误摘要/焦点/按钮，GOV.UK 的更小。

## 10. 审美取向与辨识度

- 公共机构、平面、去装饰：纯白底、黑字、0 圆角、单列、大留白、5px 节律、GDS Transport 19px；没有渐变、投影层级、装饰图标；页面像「打印表格的屏幕版」。
- 辨识度符号：黄色焦点块 + 黑色下划线、5px 红色错误框与 "There is a problem"、绿色按钮下 2px 硬阴影、单蓝链接、`<h1>` 即问题本身、Back link 在顶部。
- v6 品牌刷新（2026-02）：按钮从旧深绿改为 `#0f7a52`，链接改为 `#1a65a6`，全面换 web palette；观感从「灰色公务员」转向更明确的 GOV.UK 品牌色，但方角、扁平、高对比不变。
- NHS 对照：4px 圆角、4px 黄 + 黑双层焦点、48/60px 高按钮、更松行高、Frutiger 字体、NHS Blue `#005eb8`——比 GOV.UK 更温和、更触屏友好，像「医疗导视」；同一套错误摘要契约，两种气质。

## 11. 对顺码的可借鉴清单 Top 8

| # | 机制 / 取值 | 用法设想 | 风险 |
| --- | --- | --- | --- |
| 1 | 错误摘要：置顶、`role="alert"`、自动聚焦、链接到第一个出错字段、与行内同文案；行内隐藏 "Error:" 前缀；`<title>` 加 "Error: "；标题 "There is a problem" | 顺码 `.error-panel` 升级：提交校验失败时聚焦面板；每条错误链接 `#字段` 且点击后聚焦 label/输入；中文标题「有 N 处需要修正」+ 行内「错误：」sr-only；文档标题同步 | 顺码已有扫描页锚点；自动聚焦会抢走扫码输入焦点，只在提交失败时触发，不用于逐件扫码成功 |
| 2 | 44px 命中通过外扩实现：按钮视觉 38px + 2px 底阴影，`::before` 外扩到 44px；checkbox 视觉 40px + 4px 缝 = 44px | 保持 48px 主按钮不变；把分段控件/芯片/序号格的视觉盒缩到 40–44px，用伪元素或 padding 补到 44–48px 命中，腾出同屏行数 | 外扩命中区会与相邻目标重叠，必须保留 ≥8px 间距；序号网格 44px 单元不可再缩 |
| 3 | 提交时校验 + `novalidate` + 不加 `required` + 保留答案 + 接受多余空白/无歧义格式 | 「校验清单」在提交时统一校验，不逐字段失焦报错；料号做 trim、全半角折叠、容错额外分隔符（NFKC 已在用），失败保留粘贴原文 | 扫码是逐件即时确认，不能等整单提交；拆成「扫码确认立即反馈」+「清单级校验提交时」两层 |
| 4 | 焦点系统：3px 黄 `#ffdd00` + 黑字/黑下划线填充；输入 focus 3px 黄 outline + 2px 黑内衬；错误摘要 focus 3px 黄 outline；下划线 1px→hover 3px | 除 `:focus-visible` 外环，给文本型导航/链接/分段选中加「黄底黑字」填充焦点态，强光下更醒目；输入类用 outline + inset 双线 | 黄底在 8 套色板下不一定达标：焦点色要独立 token 并按 ≥3:1 验；不能用黄色表达警告 |
| 5 | 一页一事 + Question page 结构：Back link、label/legend 即页面标题、Continue 按钮；进度只示「当前/总数」，不做「显示全部 + 可跳转」的进度导航 | 扫码页一屏只服务「当前一件」；标题即当前料号/动作；主按钮「已扫，下一件」；进度用等宽 `cursor/total` 文本；序号网格改为可折叠的辅助视图，不默认常驻 | 顺码现有序号网格支持跳转，是工业刚需；GOV.UK 反对的是「进度条兼任导航」，改为独立「定位」入口即可 |
| 6 | 按钮纪律：句首大写描述动作；一页 1 个 primary；页面表单主按钮在左、对话框在右；小屏全宽；2px 底阴影 + active 下移 2px；警告按钮含隐藏 "Warning:" 前缀 | 保留「每屏一个 primary」；按钮按下从变色调改为 `translateY(2px)` 硬阴影（不缩放）；dialog 底部主按钮右置；危险操作按钮加不可见「警告：」前缀 | 快速连点下 translateY 会带来 2px 视觉跳动，用 transform 不改布局，并保留 reduced-motion 归零 |
| 7 | 数字表格：数值列右对齐 + `font-variant-numeric: tabular-nums`（`govuk-font-tabular-numbers`）；表头 700；单元格 padding 10px 20px 10px 0；<641px 可降到 16px | 目录行数量/序号/日期列一律 tabular + 右对齐或等宽列；表头加粗；窄屏仅把次级列字号降到 13–14px（顺码正文 15px，不低于 12） | 顺码 48px 行高由触控决定，不学 GOV.UK 内容驱动行高；中文与数字混排时右对齐列要固定列宽 |
| 8 | 渐进增强 + 零动效：语义 HTML 优先、无 JS 主流程可用、JS 只做聚焦；SCSS 中 0 个 transition/animation | 扫码主流程与错误摘要不依赖 JS 也能读/能提交（JS 只负责焦点与虚拟列表增强）；状态变化全部瞬时；只有 sheet/翻页保留空间动效 | 顺码的虚拟目录、手势分页强依赖 JS；需定义「JS 失败/降级」底线：至少渲染首屏与当前件、错误可读、表单可提交 |

## 2030–2040 演进预判

1. **合规基线自动上移**：策略写明支持「最新发布且发布至少一年」的 WCAG 版本，且监管要求优先；2023 年随 WCAG 2.2 发布 Frontend 5.0。到 2030–2040，基线将随 WCAG 3.x 上移，24px 目标、焦点外观、重排等今天偏 AAA 的数值（如 44px）会逐步进入 AA。依据：accessibility-strategy 的版本条款与 WCAG 时间线。
2. **功能色层穿越品牌刷新，深色/用户偏好进入同一层**：v6 换了整套 web palette 但保留「功能色 → 调色板」的两层结构；未来品牌再换（或加入深色/高对比主题）只会改映射，不改组件。token 名称从「颜色名」彻底转为「角色名」。依据：v6 色彩系统、`govuk-functional-colour` 与自定义属性输出。
3. **字号继续向上、版式更宽容**：v6 删掉 14 级、把小屏字号整体抬高、行高坚持 5px 倍数；随着老龄化与移动阅读，16px 成为绝对下限，标题更 fluid，打印样式继续保留。依据：v6 type scale 变更与 "Using the updated type scale" 文档。
4. **错误与表单契约标准化为可审计的「协议」**：错误摘要（置顶、role=alert、聚焦、标题前缀、同文案）、校验时机、容错规则已跨 GOV.UK 与 NHS.UK 复用；未来更像一份可测试的协议（研究证据 → 组件 → 无障碍声明半年复核）。依据：NHS error summary 直接引用 GOV.UK 研究、GOV.UK 证据优先策略与半年复核机制。
5. **公共部门双速家族长期并存**：GOV.UK 保持 0 圆角/38px 按钮/19px 正文，NHS.UK 保持 4px 圆角/48–60px 按钮/更大行高；两者共享错误摘要文案与 WCAG 基线，但在密度与触控上分叉。依据：nhsuk-frontend 10.7.2 与 govuk-frontend 6.6.0 的 token 对照（4px vs 0 圆角、48/60 vs 38+2、4px vs 3px 焦点）。

## Sources

- GOV.UK Design System 首页：https://design-system.service.gov.uk/
- Spacing：https://design-system.service.gov.uk/styles/spacing/
- Type scale：https://design-system.service.gov.uk/styles/type-scale/
- Using the updated type scale：https://design-system.service.gov.uk/get-started/new-type-scale/
- Colour：https://design-system.service.gov.uk/styles/colour/
- Layout：https://design-system.service.gov.uk/styles/layout/
- Button：https://design-system.service.gov.uk/components/button/
- Error summary：https://design-system.service.gov.uk/components/error-summary/
- Error message：https://design-system.service.gov.uk/components/error-message/
- Validation pattern：https://design-system.service.gov.uk/patterns/validation/
- Question pages pattern：https://design-system.service.gov.uk/patterns/question-pages/
- Accessibility：https://design-system.service.gov.uk/accessibility/
- Accessibility strategy：https://design-system.service.gov.uk/accessibility/accessibility-strategy/
- Accessibility statement：https://design-system.service.gov.uk/accessibility-statement/
- What's new（2025–2026 版本记录）：https://design-system.service.gov.uk/community/whats-new/
- Community principles：https://design-system.service.gov.uk/community/community-principles/
- Government Design Principles（2025-04-02 更新）：https://www.gov.uk/guidance/government-design-principles
- 源码：spacing https://github.com/alphagov/govuk-frontend/blob/main/packages/govuk-frontend/src/govuk/settings/_spacing.scss
- 源码：measurements https://github.com/alphagov/govuk-frontend/blob/main/packages/govuk-frontend/src/govuk/settings/_measurements.scss
- 源码：typography scale https://github.com/alphagov/govuk-frontend/blob/main/packages/govuk-frontend/src/govuk/settings/_typography-responsive.scss
- 源码：palette https://github.com/alphagov/govuk-frontend/blob/main/packages/govuk-frontend/src/govuk/settings/_colours-palette--internal.scss
- 源码：functional colours https://github.com/alphagov/govuk-frontend/blob/main/packages/govuk-frontend/src/govuk/settings/_colours-functional.scss
- 源码：focus mixins https://github.com/alphagov/govuk-frontend/blob/main/packages/govuk-frontend/src/govuk/helpers/_focused.scss
- 源码：button https://github.com/alphagov/govuk-frontend/blob/main/packages/govuk-frontend/src/govuk/components/button/_mixin.scss
- 源码：error summary JS https://github.com/alphagov/govuk-frontend/blob/main/packages/govuk-frontend/src/govuk/components/error-summary/error-summary.mjs
- 源码：checkboxes 44px target https://github.com/alphagov/govuk-frontend/blob/main/packages/govuk-frontend/src/govuk/components/checkboxes/_mixin.scss
- 源码：table https://github.com/alphagov/govuk-frontend/blob/main/packages/govuk-frontend/src/govuk/components/table/_mixin.scss
- 源码：links https://github.com/alphagov/govuk-frontend/blob/main/packages/govuk-frontend/src/govuk/settings/_links.scss
- 44px 目标讨论（issue #2060）：https://github.com/alphagov/govuk-frontend/issues/2060
- NHS.UK spacing：https://service-manual.nhs.uk/design-system/styles/spacing
- NHS.UK typography：https://service-manual.nhs.uk/design-system/styles/typography
- NHS.UK colour：https://service-manual.nhs.uk/design-system/styles/colour
- NHS.UK buttons：https://service-manual.nhs.uk/design-system/components/buttons
- NHS.UK error summary：https://service-manual.nhs.uk/design-system/components/error-summary
- NHS.UK error message：https://service-manual.nhs.uk/design-system/components/error-message
- WCAG 2.1 Target Size（2.5.5，44px AAA）：https://w3c.github.io/wcag21/understanding/target-size
- WCAG 2.2 Reflow（1.4.10）：https://www.w3.org/WAI/WCAG22/Understanding/reflow.html
