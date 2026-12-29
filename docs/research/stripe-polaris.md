# Stripe（Sail / Dashboard）与 Shopify Polaris 横向研究（2025–2027）

> 档案 02/08 · 调研日期 2026-12-29 · 支柱：信息密度、表单与错误、数据表格、渐进披露
> 证据等级：Stripe 未公开设计系统源码与规范，Dashboard 需登录；本文 Stripe 数值来自公开资源页与第三方逆向（标「二手」）。Polaris 有官方文档与归档源码，可信度更高。
> 基线：Android 17，WebView 159.0.8154.107；顺码 2.0 触控底线 44px / 目标 48px。

## 0. 一句话结论

| 体系 | 核心气质 | 对顺码 3.0 最有用的东西 | 必须警惕的东西 |
| --- | --- | --- | --- |
| Stripe | 「dense data, generous chrome」：数据区紧、框架松；一个紫色只给交互；发丝线 + 留白分层；错误文案像人话 | **错误文案四段式**、实时校验时机、输入容忍与掩码、渐进披露、表格发丝线 + 等宽数字 | 28px 控件、发丝线、无暗色、hover 行内动作——全是触屏/手套/强光的反面 |
| Shopify Polaris | Admin 默认高密度；密度是原则不是开关；2026 换新皮：药丸按钮、近黑侧栏、20px 卡片、去层叠 | **密度按任务分**（数据区高密度、编辑区低密度）、表面色分隔、动作组件必须高密度且一致、IndexTable 的选行/批量/保存视图 | 13px 基字、32px 菜单行、无暗色、CDN 版本漂移、React→Web Components 迁移债 |

- 合成公式：**Stripe 的「错误恢复」× Polaris 的「密度纪律」**；两者共同指向同一条：高密度不是靠缩小可触目标，而是靠「结构、分隔与层级」。
- 对顺码：保留 48px 触控盒（戴手套 56–64px），把「高密度」放在**行内信息编排**（料号、数量、状态三段式）和**容器留白**上。

## 1. 两体系速览

| 维度 | Stripe（Sail） | Shopify Polaris（Admin 2026） |
| --- | --- | --- |
| 设计系统命名 | Sail（Dashboard / Stripe Apps / 文档组件） vs HDS（营销/文档站） | Polaris（Web Components 统一 Admin / Checkout / POS / Customer Accounts / App Home） |
| 默认密度 | 高（28px 控件、36–44px 表格行，二手） | 高（admin 默认高密度；IndexTable 可 condensed） |
| 主题 | 浅色为主；Dashboard 不响应 `prefers-color-scheme`；存在 dark 色板但登录后不可用 | 浅色为主；无生产 dark 主题（tokens 里 `dark-experimental` 不完整） |
| 令牌体系 | 语义令牌（`color.text`、`color.background.surface`、`color.border`、`color.primary`）；未公开源码 | `--p-*` 公开令牌；2026 保留名换值；`--p-border-radius-action: 9999px` |
| 圆角 | 6–8px（控件 6、菜单 8，二手） | 新 Admin：字段/行/导航 12、卡片 20、弹层 16、动作药丸 9999 |
| 边框/阴影 | 1px slate-100 环（box-shadow ring）+ 蓝调多层阴影 | 白卡 + 1px ring，无边框；近黑外框 `#0a0a0a` |
| 动效 | 克制；表单错误抖动、成功勾、等待期「感知速度」 | 新 Admin 强调 motion & polish；动效令牌数值未公开 |
| 无障碍 | 错误文案、标签、对比度有官方资源页；组件细节不公开 | Polaris 有 a11y 指南与令牌（focus `#457fff`）；小字/密行在触屏上吃紧 |
| 开源/可查 | 否（逆向值可查，版本会漂） | 是（web components 稳定版 2025-10-01） |

## 2. Stripe（11 维度）

| 维度 | 事实与机制（含数字） | 对顺码的取舍 |
| --- | --- | --- |
| 1 哲学 | 第三方总结为「restraint bordering on cold」：白纸、发丝线、留白做结构，卡片刻意少；**一个紫色只给交互**；官方资源页把「减少输入、说到点上的错误、别藏错误」当结账 UI 第一原则；「clarity is trust」（二手） | 采纳：**单一交互强调色**（顺码 `primary` 只用于主操作与焦点）；「减少输入」直接对应扫码台：能扫不打字、能选不输入 |
| 2 度量 | 二手逆向（docs.stripe.com/stripe-apps 与 Dashboard bundle）：按钮 28px（small 24 / large 40），内边距 4×8px，14/20 w600，r6；输入/选择 28px r6；开关 34×18；复选 14×14 r4；菜单 r8、行 32px、内边距 4px、行内 10px；表格头 12/700，行 36–40px（另一份记录 44px）；行内 tab 52px / 2px 指示条，过滤 tab 36px；banner 内边距 16px；tooltip 内边距 16px r8 14/20；间距 2/4/8/16/24/32/48px | 不采纳 28px（顺码 48px 底线、戴手套需 56–64px）；采纳**三段字号**（12 徽标 / 14 正文 / 16 标题，加 28 页标题）与**表格头 12px 大写/加粗**、行内等宽数字 |
| 3 令牌 | 语义令牌：`color.border`→slate-100 `#D4DEE9`，`color.background.surface`→slate-0 `#FFFFFF` + slate-25 `#F4F7FA` 偏移，`color.text`→slate-900 `#1A2C44`，主操作→blurple-600 `#533AFD`；slate 阶梯 0/25/50/100/600/900 = `#FFFFFF/#F4F7FA/#ECF1F6/#D4DEE9/#50617A/#1A2C44`；blurple-500 `#675DFF`；暗色底 `#14171d/#1b1e25`；深度用 1px 环 `0 0 0 1px rgb(212,222,233)` + 蓝调多层阴影 `rgba(50,50,93,.25)` | 采纳：**语义角色名而非色名**；深度在强光下不可靠 → 顺码用 tone + 2px 边界，不用阴影分层 |
| 4 组件 | 表、tab、banner、tooltip、菜单、开关的「默认—hover—active—disabled」全由令牌驱动；行内操作 hover 才出现（第三方案例总结）；Dashboard 概览把统计数字**内联**呈现而非卡片化（二手）；模块标题 16/700 | 采纳：统计内联（「已扫 12 / 剩余 28」一行读完）；**不采纳 hover 才出现的行内动作**——触屏没有 hover |
| 5 动效 | 支付流（Michaël Villar, 2016）：无效字段**水平抖动**、短信等待期做「感知速度」动画、成功勾号；原则是「动画必须挣得位置：删掉它若流程不坏，就不必要」。Dashboard 本体动效克制 | 采纳：错误反馈可用「轻抖 + 文案」但抖动**绝不能是唯一信号**，且 `prefers-reduced-motion` 时改为静态边框闪烁一次；成功勾动画 ≤240ms |
| 6 密度 | 「dense data, generous chrome」：表格 36–44px、控件 28px，但页面框架留白大；没有密度开关；靠**渐进披露**（高级选项折叠）与内联统计降负荷 | 采纳「数据紧、框架松」：列表行 48px 内可放两行信息（料号 + 数量/状态），页面上下留 16–24px；不采纳 28px 控件 |
| 7 无障碍 | 官方资源页：标签常显（不用 placeholder 代替）、单列、正确 `inputmode`、实时校验、明确错误、不藏错误、高亮问题字段、必填未完成时禁用主按钮并显示 loading；对比度靠 slate-900 文本（约 13:1 于白）；第三方未见完整 a11y 规范 | 采纳全部表单规则；补充：错误摘要置顶 + 焦点移到首个错误（GOV.UK 式，Stripe 资源页未提） |
| 8 反模式 | ① 28px 控件/32px 行在手套与强光下不可用；② 发丝线 `#ECF1F6` 在强光下消失；③ 无暗色；④ hover 行内动作；⑤ 营销渐变（cream→橙→薰衣草→indigo `#533afd`→ruby `#ea2261` 的 mesh）只该在海报/登录背景，进了密集界面即噪；⑥ 把内部码 `card_declined / insufficient_funds` 直接抛给用户 | 顺码避开：错误只显示「人话 + 位置 + 下一步」；渐变仅限空状态/启动页，不进工作区 |
| 9 工程代价 | 双系统（HDS 营销 / Sail 产品）；Sail 令牌不公开，外部只能逆向，值随版本漂移；内部 Protodash：基于 Sail 的 React 原型起步包 + Sail MCP server + Cursor rules，强调「demos, not memos」、低保真灰模模式 | 采纳「原型先行、灰模评审」；不采纳双系统——顺码只有一套 `spec.json` |
| 10 审美 | 白纸感、系统字/Söhne、单一紫色、发丝线、蓝调阴影、克制到冷；渐变只在英雄区与登录背景 | 顺码的「仪器感」更接近 Braun/IBM，而不是 Stripe 的「冷静 SaaS」 |
| 11 可借鉴 | ① 单一交互强调色；② 错误文案四段式；③ 输入容忍/掩码/少打字；④ 实时校验时机；⑤ 表格发丝线 + 右对齐等宽数字；⑥ 内联统计；⑦ 渐进披露（高级折叠）；⑧ 动效必须挣得位置 | 见 Top 8 |

### 2.1 Stripe 表单与错误规则（官方资源页，逐条转写为顺码规则）

| Stripe 建议（mobile checkout UI） | 顺码 3.0 规则 |
| --- | --- |
| 单列布局；标签常显、置顶；不用 placeholder 当标签 | 排序单校验页：单列；每个输入框上方固定标签 + 示例；placeholder 只放示例 |
| 正确的输入类型与键盘（数字用数字键盘） | 数量字段 `inputmode="numeric"`、`autocomplete="off"`、`enterkeyhint="done"`；编码字段 `inputmode="text"` + `autocapitalize="characters"` |
| 减少输入：系统自动填充、地址联想、合并字段、预填 | 粘贴排序单后预填全部字段；数量默认 1；物料从最近/当前清单补全 |
| 实时校验、输入掩码、接受常见变体（电话里的横线与空格） | 料号允许全角/半角、空格、连字符、`–`/`—` 变体；规范化后比对，**保留原始文本**用于回显与撤销 |
| 错误说清「哪里错、为什么、怎么改」，避免笼统的 "Invalid input" | 错误模板：`{字段}：{期望}（当前 {值}）。{下一步动作}`；不出现错误码、堆栈、英文缩写 |
| 不要隐藏错误、不要让用户滚动找错、高亮问题字段 | 错误摘要置顶 + 可点项跳到 `#field`；行内同文案；`aria-invalid="true"` + `aria-describedby` |
| 必填未完成时禁用主按钮并显示 loading | 校验未通过时主按钮禁用并写明原因；校验中显示 loading；成功/失败都有明确终态 |
| 错误动画作为补充 | 抖动 120ms 可选；reduced-motion 或低端机下直接静态标红 + 文案 |

### 2.2 Stripe 表格与信息密度（二手逆向汇总，供对照）

| 项 | 观测值 | 说明 |
| --- | --- | --- |
| 表头 | 12px / 700 / slate-600 `#50617A` | 标题行无底色 |
| 数据行 | 36–40px（另一记录 44px） | 第一列 w600；金额等宽数字、右对齐 |
| 分隔 | slate-50 `#ECF1F6` 发丝线 | 无竖线 |
| Tab | 主 tab 52px，2px 指示条；过滤 tab 36px | — |
| 控件 | 按钮 28px、菜单行 32px、复选 14px | **低于顺码触控底线，仅用于桌面** |
| 间距 | 2/4/8/16/24/32/48px | 2px 微调是 Stripe 特色 |

### 2.3 Stripe 表单状态机（由资源页与逆向值归纳，供顺码参考）

| 状态 | 视觉 | 文案/行为 | 无障碍 |
| --- | --- | --- | --- |
| 空白 | 1px 边 + 常显标签 + 示例 placeholder | 不报错 | `aria-required` |
| 聚焦 | 2px 焦点环（≥3:1）+ 边色加深 | — | `:focus-visible` |
| 输入中（未出错） | 不校验，仅掩码/格式化 | 不打断 | — |
| 出错 | 边 2px `danger` + 图标 + 行内文案 | `{字段}：{期望}（当前 {值}）。{下一步}` | `aria-invalid` + `aria-describedby` + 摘要跳转 |
| 已修正 | 1px 边恢复；错误文案移除 | 焦点保持原位 | 摘要项移除并播报 |
| 提交中 | 主按钮 loading，禁用重复提交 | 保持布局，不整页遮罩 | `aria-busy` |
| 成功 / 失败 | 成功 ≤240ms 勾；失败置顶摘要 + 移焦点 | 失败保留全部输入 | `aria-live="assertive"`（仅失败） |

## 3. Shopify Polaris（11 维度）

| 维度 | 事实与机制（含数字） | 对顺码的取舍 |
| --- | --- | --- |
| 1 哲学 | Admin **默认高密度**，密度随任务变化；信息密集界面（索引页、数据表）**必须**高密度；低密度只给聚焦编辑（如商品详情）。2026 新 Admin 原则：**Focus / Directness / De-layering / Personality / Built for what comes next**；Sidekick「presence without imposition」 | 采纳：**密度按任务分**——顺码「校验/配码」是聚焦编辑（低密度），「目录/已扫列表」是数据密集（高密度），「扫码确认」是最高频（中密度 + 大触控） |
| 2 度量 | 4px 基数；数据密集界面 13px 基字（二手）、字阶 12/13/14/16/20/24/28/32；新 Admin：菜单行 32px、标题权重 500、字体 ShopifyInter、卡片 20px 圆角、字段/行/导航 12px、弹层 16px、动作药丸 9999px、白卡 1px ring | 采纳：**标题 500–600 权重**（不用 700 压屏）；不采纳 13px 基字与 32px 行；顺码 48px 行 + 15px 正文 |
| 3 令牌 | `--p-*` 名称保留、值更新：ink `#101010`、link `#0048e3`、focus `#457fff`、field edge `#dedede`、外框/侧栏 `#0a0a0a`、`--p-border-radius-action: 9999px`、`--shopify-safe-area-inset-bottom`；无生产暗色（`dark-experimental` 不完整）；Polaris 2.0 RC 运行时按 Admin 风格渲染 | 采纳：**安全区令牌**（`--shopify-safe-area-inset-bottom` 思路 → 顺码 `--safe-bottom` 汇总 dock + 手势条）；不采纳 9999 药丸（工业界面圆角统一 6/8/12） |
| 4 组件 | IndexTable（搜索/过滤条、保存视图、可排序表头、行选择 + 批量动作、更新样式；`condensed`）；DataTable；Page；Card；Banner；Modal/Popover/Tooltip/Menu 重构；App Bridge；底部浮动 Sidekick；可折叠侧栏（搜索、通知、店铺切换移入侧栏） | 采纳：**选行 → 批量动作条替换底部 dock**；**保存视图**（顺码：常用筛选「只看未扫/只看异常」）；底部浮动助手不采纳（Do-first） |
| 5 动效 | 新 Admin 强调「motion and polish」；Polaris 有动效令牌，但官方未公开具体时长/曲线（据已知资料）；交互以 150–200ms 为主（二手） | 顺码沿用 90/150/240/280ms；不引入「个性动效」 |
| 6 密度 | 官方 Density 文档：① 高密度默认；② 用**分隔线 + 表面色**分节，内嵌区域可只用表面色；③ 网格/纵向分隔提高密度，适合选择或数据可视化，用**不同表面色**而非竖线；④ 动作组件（选项列表、popover）**永远高密度**且密度一致，不得在动作组件内突变密度；⑤ 低密度用于聚焦编辑，更大命中目标、更啰嗦的按钮文案；⑥ 低密度布局不用网格/竖线分隔；⑦ 上下文切换用卡片，每个上下文一张卡；⑧ **同一张卡里不混低密度信息与高密度组件** | 直接采纳为顺码密度规则：目录用表面色 + 1px 线分节；选择用网格分块（不同表面色）；底部面板里的选项列表永远 48px 行、不加「舒适」档；配码卡片里不混两种密度 |
| 7 无障碍 | Polaris 有 a11y 指南与焦点令牌（focus `#457fff`）；IndexTable 有语义表与行选择；但 12–13px 文字、32px 菜单行在触屏/手套场景不达标 | 顺码：焦点 3px + 2px 偏移（2.0 已有）；行选择用原生 `input type=checkbox` 48px 命中区；表格用真实 `<table>` 语义 |
| 8 反模式 | 官方明确反对：把表面纵向分成「无关内容的列」、在动作组件内突然改密度、同卡混密度、低密度里用网格/竖线；2026 反模式：嵌套容器（去层叠）、药丸滥用、hover 行内动作；工程反模式：CDN 未锁版本、React 与 Web Components 混用同页出现两套样式 | 顺码避开：行内动作常驻；同一卡片一种密度；不嵌套卡片；CSS 覆盖只用 `[data-*]` 作用域 |
| 9 工程代价 | Polaris React 已弃用 → Web Components（2025-10-01 稳定），组件从 Shopify CDN 提供（社区批评未锁版本）；Polaris 2.0 RC 同时带两套风格运行时选择；自定义 CSS 依赖旧令牌值会坏；Checkout Blocks 重写后包体 -40%~-85%；2026-10-01 起旧扩展版本被阻断；Built for Shopify 截止 2027-05-01 | 顺码：**令牌名稳定、值可换**；样式用属性选择器限定；离线包不引 CDN；`data-design-version` 切换新旧 |
| 10 审美 | 白卡 + 1px ring、近黑外框与侧栏、药丸主按钮、深色药丸 tooltip、扁平少容器、500 权重标题 | 采纳：**近黑只做外围 chrome，不做内容背景**；白卡 + ring 在强光下 ring 会消失 → 改 1px 深线或 2px |
| 11 可借鉴 | ① 密度按任务分（高密度数据 / 低密度编辑）；② 表面色与分隔线代替竖线；③ 网格用于选择；④ 动作组件永远高密度且一致；⑤ 同卡不混密度；⑥ 去层叠；⑦ 选行 + 批量动作条；⑧ 保存视图 | 见 Top 8 |

### 3.1 Polaris 官方 Density 规则速查（归档原文摘要）

| 场景 | 规则 | 禁止 |
| --- | --- | --- |
| 索引页 / 数据表 | 高密度；横向用分隔线 + 表面色分节 | 用竖线把无关内容切成列 |
| 内嵌区域 | 只用表面色差即可分区 | 为每个小区块加框 |
| 选择 / 数据可视化 | 网格分块，用不同表面色 | 用竖线 |
| 选项列表 / popover 等动作组件 | 高密度、小尺寸；同一组件内密度一致 | 突然改变密度；用最松的档 |
| 商品详情等聚焦编辑 | 低密度：更大命中目标、更完整按钮文案；自上而下线性节奏 | 网格/纵向分隔；把低密度信息和高密度组件放同一卡 |
| 上下文切换 | 每个上下文一张卡 | 卡片套卡片 |
| 混排禁忌 | — | 同一张卡里混低密度信息与高密度组件 |

### 3.2 Polaris 2025–2026 变更时间线

| 日期 | 事件 | 要点 |
| --- | --- | --- |
| 2025-05-21 | Summer '25 Edition 宣布 Unified UI Components | Polaris 走向 Web Components，跨 Admin/Checkout/POS/App Home |
| 2025-10-01 | Polaris Web Components 稳定 | React 版弃用；组件由 CDN 提供；App Home 新 Popover/Tooltip/Menu/Modal |
| 2026-09-15 | 新 Admin 逐步上线（不可关闭） | 可折叠侧栏、搜索/通知/店铺切换入侧栏、浮动 Sidekick、药丸按钮、近黑外框、20px 卡片 |
| 2026-09 | Polaris 2.0 RC | 运行时匹配当前 Admin 风格（新旧二选一）；Built for Shopify 截止 2027-05-01 |
| 2026-10-01 | 旧扩展版本（<2026-01）被阻断 | 强制升级到新令牌/新组件 |

## 4. 横向裁决（Stripe vs Polaris）

| 冲突 | Stripe | Polaris | 顺码 3.0 裁决 |
| --- | --- | --- | --- |
| 控件高度 | 28px | 新 Admin 菜单行 32px | **48px 主目标；列表行 48px；绝不按桌面密度缩** |
| 表格行高 | 36–44px | 约 44px（IndexTable） | 48px 固定行高（2.0 已有）；信息两行也放 48px |
| 分隔 | 无竖线，发丝线 | 表面色 + 分隔线（无竖线） | 无竖线；表面色差 + 1px 线；强光下表面色差需 ≥3:1 否则加线 |
| 密度分层 | 靠渐进披露 | 按任务分高/低密度 | 按任务分三档：扫码确认（大）/ 列表（高密度）/ 编辑（低密度） |
| 错误呈现 | 行内 + 字段高亮 + 不禁滚动 | InlineError + Banner | 置顶摘要 + 行内同文案 + 焦点迁移 + `aria-live` |
| 主题 | 无暗色（Dashboard） | 无暗色 | 对等浅/深 + 高对比 / 色弱 delta 主题 |
| 渐变色 | 营销 mesh 渐变大面积使用 | 新 Admin 无边 | 仅空状态/启动页可用；工作区零渐变 |
| 圆角 | 6–8px | 12–20px + 药丸 | 6/8/12px（2.0 已有）；数据标记 0px |

## 5. 合并后的「表单 / 错误 / 表格」硬规则（可直接写进 3.0 规范）

| 主题 | 规则 | 依据 |
| --- | --- | --- |
| 错误文案 | `{字段}：{期望}（当前 {值}）。{下一步}`；不出错误码；不责怪用户 | Stripe 资源页 |
| 错误层级 | 摘要（页顶、可跳转、收到焦点）+ 行内（同文案）+ 字段标红 + 图标；`aria-invalid` + `aria-describedby` | Stripe + GOV.UK |
| 校验时机 | 首次失焦校验；出错后转实时；提交时全量校验并把焦点移到首个错误 | Stripe 资源页 |
| 输入容忍 | 接受全角/半角、空格、连字符变体；规范化比对；原值保留 | Stripe 资源页 |
| 输入减负 | 粘贴解析预填、扫码回填、默认数量 1、`inputmode`/`enterkeyhint` 正确 | Stripe 资源页 + 顺码 |
| 主按钮 | 必填未完成时禁用并说明原因；提交中 loading；成功后明确终态 | Stripe 资源页 |
| 表格对齐 | 文本左对齐、数字右对齐、等宽数字；第一列加粗；表头 12px | Stripe 逆向 |
| 表格分隔 | 无竖线；行间 1px 线；选择态用表面色块；行高 48px | Polaris Density |
| 表格批量 | 选中 ≥1 行时底部 dock 变为「批量动作条」（已选 N 项 / 全部标已扫 / 取消） | Polaris IndexTable |
| 保存视图 | 提供「全部 / 未扫 / 异常」内置视图，不开放任意保存（离线一致性） | Polaris 2.1 |
| 渐进披露 | 高级内容默认折叠、二级页面最多两层；折叠后主路径不变 | NN/g + Stripe |
| 动效补充 | 错误抖动仅作补充；成功勾 ≤240ms；reduced-motion 全静态 | Stripe 动画 + 顺码 |

### 5.1 顺码 3.0 列表行规格（合成后，48px 固定行高）

| 槽位 | 内容 | 规格 | 编码 |
| --- | --- | --- | --- |
| 左（0–8px 内边距） | 序号 / 状态图标 | 24px 图标 + 等宽序号 13px | 形状 + 颜色 + 文字 |
| 中（弹性） | 料号（第一行）+ 品名/位号（第二行 12px） | 料号 14–15px 等宽加粗；第二行 12px 次级色 | 料号 `tabular-nums`；不加竖线 |
| 右（固定 88px） | 数量 + 单位 | 等宽右对齐 14px；单位 12px | 千分位；不换行 |
| 行间 | 1px `--line`（强光模式 2px 或色差） | 无竖线 | — |
| 选中 | 表面色块 + 左侧 3px 条 + 勾 | 无 hover 依赖 | 三重编码 |
| 行内动作 | 常驻 44px 图标按钮（不 hover 隐藏） | 每行最多 1 个 | `aria-label` 具体到料号 |

## 6. 对顺码可借鉴 Top 8

| # | 机制 | 顺码用法 | 风险 |
| --- | --- | --- | --- |
| 1 | Stripe「dense data, generous chrome」 | 数据区（料号/数量/状态）紧凑三段式放行内；页面框架上下留 16–24px；统计内联一行显示 | 照搬 28px 控件会直接毁掉手套触控；「框架松」在 5.5 寸屏上要克制 |
| 2 | Stripe 错误文案四段式（在哪/期望/当前/下一步） | 写进 `errors.js` 模板函数；禁止错误码与英文缩写外露；行内 + 摘要同文案 | 文案变长挤占 48px 行；中文/数字混排换行；需测最长字数 |
| 3 | Stripe 输入容忍 + 掩码 + 原值保留 | 排序单粘贴解析容忍全角、空格、各种连字符；规范化后比对；撤销时恢复原文 | 过度清洗丢信息（如 `O`/`0`）；必须存 raw + normalized 两份 |
| 4 | Stripe 校验时机（首次失焦后转实时）+ 不隐藏错误 | 排序单「校验清单」：失焦/提交校验，出错过之后实时；摘要置顶、可跳到 `#draft` | 实时校验打断连续输入；`aria-live` 过频播报 |
| 5 | Polaris 密度按任务分（数据高密度 / 编辑低密度） | 目录页高密度 48px 行；配码页低密度大间距；扫码确认最大触控；同卡不混密度 | 页面间切换时行高突变导致位置丢失；`data-density` 切换要保滚动锚点 |
| 6 | Polaris 表面色与分隔线代替竖线；网格只用于选择 | 目录用 1px 线 + 表面色差；序号网格用不同表面色分块（已扫/当前/未扫/待配码） | 强光下表面色差 <3:1 不可辨 → 必须叠字重/图标/边线 |
| 7 | Polaris 动作组件永远高密度且一致 | 底部面板里的选项列表、筛选列表、跳转网格统一 48px 行、不提供舒适档 | 高密度动作组件内仍要保证 44px 绝对底线 |
| 8 | Polaris 令牌名稳定、值可换 + 去层叠 + 单层卡片 | 卡片不套卡片；用 tone 差异分层；`data-design-version` 切换新旧令牌 | 旧 CSS 依赖旧值会坏；ring 在强光下消失，关键边界改 2px |

## 7. Sources

- Stripe · Mobile checkout UI: Best practices — https://stripe.com/resources/more/mobile-checkout-ui
- Stripe · Accessibility — https://stripe.com/accessibility
- Stripe 设计系统 Sail 逆向来源（2026-10，二手）— https://github.com/mehdibha/dotUI/blob/0611e49d434da637a4cd20b5eef8c9c42f9b7f91/packages/capture/refs/stripe/sources.md
- Halogen panel redesign research brief（二手，docs.stripe.com 观测）— https://github.com/halogenhq/halogen/blob/7490cacf40fbd92b873ae57a6f4b4a808660da95/roadmap/research/panel-redesign-2026-12-12.md
- Stripe 风格的 DESIGN.md 观测（营销站，二手）— https://screenrove.com/guides/stripe-DESIGN.md
- Stripe dashboard 设计拆解（二手）— https://www.designmdpro.app/websites/stripe-dashboard
- Stripe 支付流程动效（INSIDE，引 Michaël Villar）— https://www.inside.com.tw/article/3671-how-does-stripe-improve-their-checkout-flow-by-animations
- Stripe 内部 AI 原型工具 Protodash（How I AI 播客章节）— https://ulisten.ai/channels/how-i-ai/the-internal-ai-tool-thats-transforming-how-stripe-designs-p_hQFEAZK__q0/chapters
- Shopify · The Shopify admin, redesigned (2026) — https://www.shopify.com/blog/admin-new-look
- Shopify changelog · Prepare your app for the Shopify admin's new look — https://shopify.dev/changelog/posts/prepare-your-app-for-the-shopify-admins-new-look
- Shopify · Polaris: unified and for the web — https://shopify.dev/changelog/blog/polaris-unified-and-for-the-web
- Shopify · Polaris Goes Stable — https://www.shopify.com/partners/blog/polaris-goes-stable-the-future-of-shopify-app-development-is-here
- Shopify · Polaris Density（归档原文）— https://github.com/Shopify/polaris-react-archive/blob/3f7954ae42fabf26d63cee68c23ceebfd7ef0972/polaris.shopify.com/content/design/layout/density.mdx
- Polaris 2.0 RC 社区讨论（IndexTable 2.1 能力）— https://community.shopify.dev/t/polaris-2-0-release-candidate/37957
- dotUI PR #1103 Polaris 新 Admin 令牌值（二手）— https://github.com/mehdibha/dotUI/pull/1103
- InfoQ · Shopify Upgrades Checkout Blocks to Polaris Web Components（2026-10）— https://www.infoq.com/news/2026/10/shopify-web-components/
- 说明：Stripe 的 28px 控件、36–44px 行、slate/blurple 色值、阴影公式均来自第三方逆向（两份独立来源互证 28px/14-20/发丝线结构），非 Stripe 官方规范；Polaris 动效令牌数值未在公开文档找到，标「据已知资料」。
