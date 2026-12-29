# Linear / GitHub Primer / Atlassian Design System 横向研究（2025–2027）

> 档案 01/08 · 调研日期 2026-12-29 · 资料截止 2026-12 · 支柱：注意力预算、令牌架构、动效语汇
> 方法：官方博客 / 变更日志 / 令牌仓库优先；逆向或二手数据显式标注「二手」。数值随版本漂移，落地前以 `--check` 脚本复核。
> 基线：Android 17，WebView 159.0.8154.107（Chromium 159）；本机 headless Chromium 159.0.8154.112 实测特性。

## 0. 一句话结论

| 体系 | 2025–2026 的真正动作 | 对顺码 3.0 的核心价值 |
| --- | --- | --- |
| Linear | 2025-10 自建 iOS「Liquid Glass」材质（iOS 18 可用）；2026-03「calmer interface」UI refresh：侧栏压暗、边框软化、色相转暖、图标重画 | **注意力预算**的可操作化：结构靠层级不靠装饰；光标/键盘/命令面板是速度来源 |
| GitHub Primer | `@primer/primitives` v11：base → functional → theme override 三层，8 套主题（含色盲/高对比），motion 意图令牌（100/200/300/500ms） | **语义令牌对**与**可访问性主题只写 delta** 的工程范式 |
| Atlassian ADS | 2025 Team '25 视觉刷新（Atlassian Sans/Mono、线形图标、颜色）；2026 三层组合模型 + 五类动效令牌 + AI 上下文（MCP/skills） | **令牌即产品**：主题开关灰度迁移、动效分类学、AI 可读的令牌文档 |

- 三者都不做「装饰性设计系统」：Linear 收注意力，Primer 收语义，Atlassian 收治理。
- 顺码 3.0 的合成公式：**Linear 的注意力纪律 × Primer 的令牌分层 × Atlassian 的迁移与上下文工程**；不采纳 Linear 的 3.6:1 弱对比、Primer 的 28–32px 桌面密度、Atlassian 的装饰性品牌色。

## 1. 三体系速览

| 维度 | Linear | GitHub Primer | Atlassian Design System |
| --- | --- | --- | --- |
| 定位 | 项目/议题工具，速度与键盘优先 | GitHub 全产品 UI 指南 + 令牌 + Octicons | 20+ 款 Atlassian 产品的统一系统（ADS） |
| 默认明暗 | 深色优先（暗色是主场） | **浅色优先**（product UI 默认浅色） | 浅/深对等，token 按主题映射 |
| 令牌格式 | 内部工具导出 JSON → Figma；未公开源码 | JSON5 → Style Dictionary → CSS vars/JSON/JS/TS | 公开 tokens（CSS/JS），色/距/字/圆角/层高/动效 |
| 密度策略 | 紧凑默认（13px 级 UI 文字，4px 网格，二手观测） | size 变体 + 间距 token；无「密度档」规范 | spacing token 7 档语义 + 组件外观；无独立密度开关 |
| 动效 | 克制、功能性；材质（玻璃）与按压反馈是重点 | `micro 100 / short 200 / medium 300 / long 500ms` × `hover/enter/exit/move/linear` | 动效系统（2026）：`slide/fade/scale/rotate/content` 五组令牌 |
| 无障碍 | Increase Contrast 镜像系统描边；键盘全等价；弱文本对比度有反例 | 8 主题：light/dark × high-contrast / colorblind / tritanopia / dimmed | 3:1 边界与焦点环；选中态必须非颜色提示；a11y 写进 AI 上下文 |
| 迁移机制 | dev toolbar 特性开关一键新旧对比 | 主题 override delta 文件 | 特性开关 + 新主题「翻开关」；Figma legacy/modern/refreshed 三态 |
| 开源程度 | 闭源；仅有博客与 changelog | 开源（primitives、design 文档、Octicons） | 公开文档与令牌；组件 `@atlaskit` |

## 2. Linear（11 维度）

| 维度 | 事实与机制（含数字） | 对顺码的取舍 |
| --- | --- | --- |
| 哲学 | 两条原则：「Don't compete for attention you haven't earned」「Structure should be felt not seen」。目标是在不让人窒息的前提下保住信息密度（2026-03-12 博客）。暗色优先、键盘优先是长期身份，不是这次刷新才有 | 采纳：**每个 chrome 元素都要证明自己配得上注意力**。顺码的 chrome 包括顶栏、底部 dock、分页器、toast |
| 度量 | 4px 网格、13px 级 UI 文字；命令面板约 560pt 宽、40pt 行高（iOS，二手）；桌面三栏 240px 侧栏 + 320–400px 列表（二手）；命令面板 120–150ms 过渡（二手，两处口径 120/150ms） | 不照搬 13px；顺码正文 15px/次级 13px 不变，取「行长/行高/分组」的节奏 |
| 令牌 | 2026 刷新在开发工具栏里做了逐 token 的 **hue / chroma / lightness** 调节器（Claude Code 写的，几小时完成），选值导出 JSON 再进 Figma；明暗两套灰从偏冷蓝转向**更暖、更低饱和**的灰；中文二手报道称色空间迁到 **LCH**、标题用 Inter Display、正文 Inter | 采纳：**OKLCH 生成 + 逐角色调参**已是顺码 2.0 路线，继续；取「冷→暖灰调」教训：车间高照度下，中性偏暖灰可减轻眩光下的蓝偏 |
| 组件 | 命令面板（⌘K）是第一等界面：模糊搜索、方向键移动、Enter 执行、Esc 即关；侧栏、紧凑标签页、图标重画并缩小；头部动作（分享/复制链接/开 PR）位置标准化；按钮内嵌快捷键提示（「Create new issue ⌘C」，二手） | 采纳：**动作位置标准化**（顺码每个页面的「下一步」位置固定）；外接键盘/桌面 PWA 下才显示 shortcut hint |
| 动效 | 产品动效极度克制：淡入 + 位移 4px / 缩放 0.96，120–150ms（二手）。Liquid Glass（2025-10-21）另成一套材质：SwiftUI 修饰器 = UIVisualEffectView 高斯模糊 + 细渐变 + SDF 连续圆角 + 法线贴图计算每点受光 + Plus Lighter 混合 + GPU 实时光源；支持抬升按压、边缘拖拽形变、随滚动变化的边缘模糊；**主动放弃折射**（缺像素级数据 + 密集界面更难读） | 不采纳玻璃/实时着色（WebView 159 + 强光 + 零依赖不划算）；采纳其裁决逻辑：**任何装饰必须在「高密度可读性」面前让路** |
| 密度 | 「保持信息密度但不压倒」是明文目标；紧凑标签页、更紧的收件箱间距；缩小图标数量与尺寸；去掉团队图标的彩色底 | 采纳：图标**少而小**（20px 以下只用于辅助），去掉彩色底块；密度靠留白层级而非字号变小 |
| 无障碍 | Increase Contrast 开启时，系统给玻璃加实线描边，Linear 材质**逐像素镜像**该行为；键盘全等价；但暗色下 `#62666d` 在画布上约 3.6:1，**低于 AA**（二手测算）——是一次真实的取舍失误 | 采纳：**对比度由脚本守门**（顺码 audit-contrast 已有）；Increase Contrast / prefers-contrast 时切实色描边；不复制低对比「高级灰」 |
| 反模式 | ① 弱文本 3.6:1；② 近黑低彩「Linear 风」已被大量 AI 生成界面复制，辨识度贬值（二手评论）；③ 玻璃折射伤密集可读性（官方自己承认）；④ 侧栏压暗过量会让「当前位置」难找 | 顺码避开：暗色 + 强光下弱文本等于消失；「近黑 + 蓝紫」不是工业语汇 |
| 工程代价 | Liquid Glass 由 2 名 iOS 工程师自建，绕过系统 API 换取 iOS 18 兼容与自定义标签栏（>5 项）；GPU 实时光照、变模糊、SDF 在旧机上是否有帧率预算官方未披露；2026 刷新由 2 人团队约 6 周完成（中文二手），配套 feature-flag 开发工具栏 | 顺码不复制；但其**「特性开关 + 新旧一键对比」**代价低、收益高，值得照搬（`data-theme` 指针） |
| 审美 | 暖近黑、低饱和灰、细而软的圆角边框、小图标、无彩底、排版精密（Inter Display / Inter）；「precision」来自对齐与克制 | 转译为「仪器感」：等宽数字、细线、单强调色，不用玻璃和辉光 |
| 可借鉴 | ① 注意力预算（压暗 chrome）；② 动作位置标准化；③ 命令面板作为速度层；④ 快捷键提示进按钮；⑤ 逐 token 的 hue/chroma/lightness 调参；⑥ 特性开关新旧对比；⑦ 玻璃服从可读性（弃折射）；⑧ Increase Contrast 镜像 | 见 Top 8 |

### 2.1 Linear 2025–2026 时间线（证据）

| 日期 | 事件 | 关键数字/机制 |
| --- | --- | --- |
| 2025-06 | Apple WWDC 发布 Liquid Glass（iOS 26 等） | Linear 认为系统 API 给不了导航自由度 |
| 2025-10-16 | Linear 移动端重设计 changelog | 面向高管/经理等更广角色、角色化导航 |
| 2025-10-21 | 「A Linear spin on Liquid Glass」 | 自建材质，兼容 iOS 18；2 名工程师；跳过折射；镜像 Increase Contrast |
| 2026-03-12 | 「A calmer interface for a product in motion」+ UI refresh changelog | 侧栏更暗、标签更紧凑、图标更少更小、边框更少更软、色相更暖更低饱和；快捷键修复 Cmd/Ctrl+数字、Enter 或 Cmd/Ctrl+Enter 发评论 |

### 2.2 Linear 的交互机制（可迁移清单）

| 机制 | 事实 | 顺码可迁移的形态 | 不迁移的部分 |
| --- | --- | --- | --- |
| 命令面板 | ⌘K 模糊筛选所有动作；方向键移动、Enter 执行、Esc 即关；约 560pt 宽、40pt 行（二手） | 长按 dock 图标弹出「跳转到…/已扫/待配码/重排」命令层；同时保留按钮路径 | 不以命令面板替代主流程（顺码是 Do-first） |
| 快捷键提示 | 主按钮内嵌 `⌘C` 之类提示（二手）；Cmd/Ctrl+数字切页 | 只在外接键盘时显示；`kbd` 元素 + `aria-keyshortcuts` | 触屏不显示 |
| 动作位置标准化 | 分享、复制链接、开 PR 等头部动作位置统一 | 每页固定「主操作位 / 次操作位 / 危险操作位」三个槽 | 不做随页面漂移的浮动按钮 |
| 逐 token 调色 | 工具栏内调 hue/chroma/lightness，导出 JSON → Figma | 顺码可用一个离线 HTML 调色页（读 `spec.json`） | 不引入 Figma 流程 |
| 新旧对比开关 | dev toolbar 特性开关一键对比 | `?design=3` / `data-design-version` 开关 | — |

## 3. GitHub Primer（11 维度）

| 维度 | 事实与机制（含数字） | 对顺码的取舍 |
| --- | --- | --- |
| 哲学 | Primer Product UI = guidelines + principles + patterns + primitives + Octicons。设计观：**用色有目的**（产品 UI 不用装饰色）、**颜色默认可访问**（绝不用颜色单独传意）。The Zen of GitHub 格言：「Anything added dilutes everything else」「Responsive is better than fast」「Favor focus over features」「Encourage flow」。产品 UI **默认按浅色设计** | 采纳「用色有目的」：顺码每个颜色必须绑定状态或语义，禁止品牌色铺底；浅色仍是车间强光主场景，暗色作为对等主题 |
| 度量 | 间距统一语义刻度 `--space-*`（4px 基数，4/8/16/24/32/40/48/64px）；字阶 12/14/16/20/24/32/40/48（text-* shorthand）；表格行 32–40px（二手观测）；圆角/边框走功能令牌 | 不采纳 32px 行高（顺码 48px 触控底线）；采纳「统一 spacing 令牌 + 字阶 shorthand」命名法 |
| 令牌 | `@primer/primitives` v11.x：`src/tokens/` JSON5 → Style Dictionary → `dist/css`（CSS 变量）+ `dist/json` + `dist/js` + TS 类型。**三层**：base scales → functional scales → 每主题覆盖。8 套主题：light、light-high-contrast、light-colorblind、light-tritanopia、dark、dark-colorblind、dark-dimmed、dark-high-contrast。**override 只写 delta**。变换器：`alpha`（继承某色改透明度）、`mix`（在色阶两步间插值做 hover）。`$extensions` 带 W3C DTCG 元数据（`org.primer.figma`）。命名：`bgColor-*`、`fgColor-*`、`borderColor-*`、`control-*`、`text-[role]-shorthand-[size]`、`borderRadius-*`、`motion-*`；强规则：**禁止裸 hex/px**；配对（`bgColor-*-emphasis` 只能配 `fgColor-onEmphasis`）；lint 守命名 | 直接照搬结构：顺码 `spec.json` → 生成 CSS/JS → 审计；3.0 增设 **override-delta 主题文件**（高对比、色弱、暗色只写差异）；采纳 `on*` 配对命名与 lint |
| 组件 | Primer React / ViewComponents / Brand 三层；ActionList、DataTable、TreeView、NavList、UnderlineNav、Dialog、Popover、Tooltip、Flash、Banner；Octicons（16/24px 为主） | 采纳 Flash/Banner 区分：**页级错误用 error summary**、行内错误同文案；ActionList 的「行内动作 + 键盘表」用于列表行 |
| 动效 | `motion.duration`：`micro 100 / short 200 / medium 300 / long 500ms`；`motion.easing`：`hover / enter / exit / move / linear`（意图命名，非 ease-in-out 这类几何命名）；组合 `transition`：`hover / stateChange / enter / exit`。指南：hover/focus 用 micro(100ms)，状态变化用 short(200ms)，UI 交互 ≤ medium(300ms)，**永不超过 long(500ms)**；必须尊重 `prefers-reduced-motion` | 采纳「意图命名」：顺码 90/150/240/280ms 映射为 press/state/enter/sheet；新增 `--motion-*` 意图别名，禁止组件里写裸毫秒 |
| 密度 | 无用户可见「密度档」文档；以组件 size 变体（small/medium/large）+ spacing 语义 token 控制；GitHub 界面以紧凑/高信息量著称 | 采纳「size 变体不缩触控热区」原则（Fluent 式）；顺码 `data-density` 只改内边距与组间距 |
| 无障碍 | 主题工程把色盲/低视力当**一等主题**：色觉主题不是滤镜，而是重映射色阶；high-contrast 主题只写 delta；语义配对 + 4.5:1 文本 / 3:1 非文本；焦点环有专门令牌 | 采纳「a11y 主题 = 覆盖 delta」；顺码 8 套色板可按此扩到「高对比/色弱」两套而非再乘 8 |
| 反模式 | 裸 hex/px；装饰性用色；颜色单独表意；先做浅色再「补」暗色导致语义断裂；令牌改名破坏主题；`alpha` 令牌叠加后对比度漂移 | 顺码避开：审计脚本要检查**合成后**（含 alpha/混色）的对比度 |
| 工程代价 | Style Dictionary 构建链；8 主题 × 多文件；`overrides/` 目录；`npm run lint:tokens`；Figma 元数据导出；文档与代码同仓库 | 顺码零依赖，可用 ~100 行 Node 脚本实现等价「base → functional → override」三段生成，不引入 Style Dictionary |
| 审美 | 中性灰阶 + 蓝强调 + 等宽代码字 + 1px 边框 + 扁平、实用主义；「restraint is the brand」（二手总结）；高信息密度 | 契合顺码；但要补「强光下 1px 边框会消失」的问题：关键边界 ≥2px 或改为填充差异 |
| 可借鉴 | ① 三层令牌 + override delta；② 8 主题的 a11y 主题思维；③ `alpha`/`mix` 变换器；④ 动效意图命名与 100/200/300/500ms 上限；⑤ `on*` 配对与 lint；⑥ 「用色有目的 / 默认可访问」写进入门检查；⑦ DTCG `$extensions` 元数据；⑧ 浅色优先 | 见 Top 8 |

### 3.1 Primer 令牌命名规则（摘）

| 族 | 例 | 规则 |
| --- | --- | --- |
| 背景 | `bgColor-default`、`bgColor-accent-muted`、`bgColor-danger-emphasis` | 角色 + 强度（default/muted/emphasis） |
| 前景 | `fgColor-default`、`fgColor-muted`、`fgColor-onEmphasis`、`fgColor-link` | `on*` 只用于已知底色 |
| 边框 | `borderColor-default`、`borderColor-muted`、`borderColor-accent-emphasis` | 与背景同结构 |
| 控件 | `control-bgColor-rest`、`control-borderColor-rest`、`control-fgColor-rest` | 交互态：rest/hover/active/disabled |
| 数据 | `data-[color]-color-[variant]` | 数据可视化专用，不用于 UI 状态 |
| 文本 | `text-[role]-shorthand-[size]` | 排版 shorthand（body/title/display/caption） |
| 动效 | `motion-duration-micro`、`motion-easing-enter`、`motion-transition-stateChange` | 意图命名，禁止几何名 |

## 4. Atlassian Design System（11 维度）

| 维度 | 事实与机制（含数字） | 对顺码的取舍 |
| --- | --- | --- |
| 哲学 | 价值：Foundational / Harmonious / Empowering；原则（现行官网）：① Trusted fundamentals before comprehensive patterns；② Meet system needs before delivering individual features；③ Bring people on the journey before helping for the moment。2025 Team '25 启动「Atlassian UI refresh」：新字体、线形图标、新颜色，组件早期访问，用 Styles 选择器 + 特性开关预览 | 采纳「先基础后模式」：3.0 先冻结 8 套色板 + 4px/8px 间距 + 类型，再谈新组件；「刷新用开关灰度」直接照搬 |
| 度量 | 8px 基准，后缀为百分比：`space.0/025/050/075/100/150/200/250/300/400/500/600/800/1000` = 0/2/4/6/8/12/16/20/24/32/40/48/64/80px；三档用法：小 0–8、中 12–24、大 32–80；负值 -2…-32。字阶：heading 12/16/14→32px（xxsmall 12/16 … xxlarge 32/36，Bold）；body 12/16、14/20、16/24；metric 16/24/28（Bold）；code 12/20；rem 单位（1rem=16px）；**取消全大写**；次三度音阶（minor third，二手报道）；图标描边 1.5px 与字体描边一致 | 采纳：**间距 token 用 8px 基准百分比命名**（`space.150=12px` 这种命名比 `--space-7` 自解释）；顺码现有 0/2/4/8/12/16/20/24/32/40/48/64px 可对齐改写；字阶不照搬（顺码 15px 正文） |
| 令牌 | 颜色三类：saturated（传意）/ neutral（绝大多数背景、文字、形状、禁用）/ alpha（适应背景与层高）。命名 `color.{property}.{role}.{emphasis}.{state}`，property 含 background/border/icon/text；角色：neutral、brand、information、success、warning、danger、discovery、accent（无语义可替换色）、inverse、input；强调度从 subtle 到 bold；bold 底必须用 inverse 令牌；交互态有 hovered/pressed/selected/focused/disabled；selected 与 focused 必须可区分且 selected 需非颜色线索；图标无独立 hover/pressed 令牌，用中性底 | 采纳：`accent`（无语义强调色）与 `discovery`（新功能）分开——顺码 3.0 可把「新功能提示」独立成角色，不污染 danger/success；采纳「selected 必带非颜色线索」（顺码已有填充+勾选+边框三重编码） |
| 组件 | `@atlaskit`；2025 刷新后：Lozenge / Tag / Badge / Label 四级标签（beta，更清晰层级、原生交互、语义默认）；日期时间选择器重做（减少键盘输入、语义结构、边框/焦点环全主题 ≥3:1、聚焦不再自动弹日历）；社区贡献 275+ 图标、550+ 设计师用图标插件；20+ 应用共用 | 采纳：**标签四级**（状态/过滤/计数/元信息）在顺码里对应「状态徽标 / 筛选芯片 / 计数 / 元信息」；日期选择器「聚焦不自动弹层」是防误触的好例子 |
| 动效 | 2026-05-28 博客：动效系统开发中，令牌分五组 **slide / fade / scale / rotate / content**，让「人和 AI 都能理解动画意图」；动效以两种方式交付：motion tokens + 动效内嵌组件；已在 Rovo、Confluence Remix、Spotlights 试用；配套「UX motion guideline」站点 | 采纳五类语义分组作为顺码动效令牌的二级分类（顺码：`press/state/geometry/sheet` 对应 scale/fade/move 等）；**content 类**（内容变化）值得单列：扫码成功卡片更新用 content 过渡 |
| 密度 | 无「密度档」一等令牌；通过 spacing token 与组件 appearance 控制；新日期选择器等组件强调减少输入次数 | 顺码 `data-density=comfortable / compact` 更完整；不照搬 |
| 无障碍 | a11y 作为基线写进上下文文件、agent 技能与工具链；日期选择器边框/焦点环 ≥3:1（全主题）；选中态非颜色线索；WCAG AA：≥24px 文本/关键 UI 3:1，<24px 4.5:1；黄色 warning 底用专用 inverse 令牌保证 AA | 采纳：**对比度按组件状态逐一登记**（default/hover/selected/focus/disabled）；inverse 令牌专配 |
| 反模式 | 刷新期 Figma 里 legacy / modernized / refreshed 三态并存，设计-开发对不上；特性开关长期不关导致双主题分叉；token 改名引发迁移债；只用品牌色传意 | 顺码规避：**开关必须有截止版本**（写入 refactor-plan）；令牌只增不删，旧名留别名 |
| 工程代价 | 三层组合模型：**Core（ADS 共享令牌/组件/指南）→ Platform（跨产品组合）→ App（领域组件）**，采纳向下流动、成熟模式向上毕业。12 个月 58+ 次更新；35+ 设计师；20+ 应用；15 年演进。AI 上下文基础设施：结构化上下文文件、ADS MCP server、统一代码生成模板、ADS skills/可移植 markdown、Rovo/Figma Make/Replit 集成；官方称 AI 调用准确率 +52%、ADS 任务快 34%、工具调用 -26%、token -16% | 采纳三层模型 + 「参考文档生成」：顺码 docs/design-system.md + tokens/spec.json 可自动生成 `AGENTS.md` 式上下文；不采纳 MCP（离线场景无服务） |
| 审美 | 刷新后更圆润、更有「personality」，字阶对比更明确，线形图标更轻，颜色更暖；但仍是「产品化」而非品牌海报 | 采纳：线形图标 1.5px 与文字笔画匹配；不采纳大圆角与玩趣插画 |
| 可借鉴 | ① 8px 基准 + 百分比后缀的 spacing 命名；② 角色化颜色 + emphasis + inverse；③ `accent` 与 `discovery` 独立；④ 动效五分类 + content 类；⑤ Core/Platform/App 三层；⑥ 特性开关灰度迁移；⑦ 令牌上下文文件（AI 可读）；⑧ 选中态非颜色线索 | 见 Top 8 |

### 4.1 三体系动效令牌对照

| 意图 | Linear（二手） | Primer | Atlassian（2026） | 顺码 3.0 对应 |
| --- | --- | --- | --- | --- |
| 即时反馈 | 未公开 | `micro 100ms` + `hover` | `fade`/`scale` 短档 | `--motion-press: 90ms` |
| 状态切换 | 约 120–150ms | `short 200ms` + `stateChange` | `fade`/`slide` | `--motion-state: 150ms` |
| 进入/展开 | 淡入 + 位移 4px / 缩放 0.96 | `enter`（≤ medium 300ms） | `slide`/`scale` | `--motion-geometry: 240ms` / `--motion-sheet: 280ms` |
| 退出 | 未公开 | `exit`（≤ medium） | `fade`/`slide` | 同上，出口 ≤ 入口 70% |
| 循环/内容 | 实时 GPU 光照（不适用） | `linear`（循环用） | `rotate`/`content` | 扫码进度条用 `linear`；内容更新用 `content` |
| 上限 | — | **≤ 300ms；绝不超过 500ms** | 未公开 | 顺码全部 ≤ 280ms；reduced-motion 归零 |

### 4.2 ADS 三层组合与 AI 上下文的量化结果

| 层 | 内容 | 采纳方向 | 实例 |
| --- | --- | --- | --- |
| Core | 共享令牌、组件、指南 | 向下分发 | 颜色/间距/字阶/动效令牌 |
| Platform | 跨多产品组件与模式 | 稳定后沉淀 | Panel、表单布局、日期选择器 |
| App | 单产品领域组件 | 向上毕业候选 | 顺码「扫码进度」「序号网格」属 App 层 |

- 官方披露的 AI 上下文收益：准确率 +52%、ADS 任务耗时 -34%、工具调用 -26%、token 用量 -16%（样本与口径未公开，只能当方向性证据）。
- 治理数字：12 个月 58+ 次更新、35+ 设计师、20+ 应用、550+ 设计师使用图标贡献插件；动效系统五组令牌 + 动效内嵌组件 + AI skill 三路交付。
- 对顺码的含义：**把设计系统写成机器可读的一等产物**（spec.json + 生成的参考表），而不是只有给人看的 Markdown。

## 5. 横向裁决（不是拼贴）

| 冲突 | Linear | Primer | Atlassian | 顺码 3.0 裁决 |
| --- | --- | --- | --- | --- |
| 暗色 vs 浅色默认 | 深色优先 | 浅色优先（product UI） | 对等 | **浅色默认**（车间强光），暗色对等；`prefers-color-scheme` 之外提供显式切换 |
| 文字尺寸 | 13px 级 | 12–16px 主体 | body 14/20 默认 | **正文 15px/次级 13px/说明 12px**（2.0 已有），不向 13px 靠 |
| 对比度 | 弱文本 3.6:1 反例 | 4.5:1 / 3:1 配对 + 主题 | 4.5:1 / 3:1 + inverse | **正文 ≥4.5:1、主正文 ≥7:1、关键控件 ≥3:1，且强光下 ≥7:1** |
| 密度 | 紧凑默认 | size 变体 | spacing token | `data-density` 两档只改内边距，触控盒 48px 不动 |
| 圆角/边框 | 更软更少的边 | 1px 细线 | 圆润刷新 | 6/8/12px；**关键边界不用 1px 浅线**（强光消失）→ 2px 或填充差 |
| 动效 | 极克制 + 材质 | 意图令牌 100–500ms | 五分类 | **意图命名 + 顺码 90/150/240/280ms + reduced-motion 归零** |
| 迁移 | 开发工具栏开关 | override delta | 翻开关换主题 | `data-design-version="3"` 开关 + 只增不删令牌 |

### 5.1 组件机制横向对照（只取与顺码有关的 7 类）

| 组件问题 | Linear | Primer | Atlassian | 顺码 3.0 裁决 |
| --- | --- | --- | --- | --- |
| 页级错误 | 未公开 | Flash / Banner | Flag + 表单错误摘要 | 置顶 `error-panel` + 移焦点 + 行内同文案（2.0 已有） |
| 行内动作 | hover 才出现（二手） | ActionList 行内动作 + 键盘表 | 按钮/图标按钮 | 触屏无 hover：行内动作常驻 ≥44px，不藏 |
| 导航选中 | 侧栏底 + 图标 | NavList 选中强调 | 选中态 + 非颜色线索 | 填充 + 图标 + `aria-current` + 左侧 3px 条（四重编码） |
| 标签/徽标 | 小图标、去彩底 | Label / Counter | Lozenge/Tag/Badge/Label 四级 | 状态徽标 / 筛选芯片 / 计数 / 元信息四类，不合一 |
| 弹出层 | 命令面板（遮罩） | Dialog / Popover 焦点回收 | Popover / Modal | 原生 `<dialog>` + `showModal()` + `partFlowBack` 回收焦点 |
| 进度 | 未公开 | ProgressBar | ProgressBar | 原生 `<progress>` + 等宽 `cursor/total` |
| 空状态 | 未公开 | 文案 + 单一主操作 | 文案 + 主操作 | 一句话说明 + 唯一主操作 + 不出现装饰插图 |

## 6. 对顺码 3.0 的合成结论

1. **注意力有预算**：每个 chrome（侧栏/顶栏/dock/分页/提示）都有「亮度上限」，主内容区是唯一高对比区域；错误/异常是唯一允许「抢注意力」的角色。
2. **令牌三层 + delta 主题**：`spec.json`（base 尺度）→ 语义角色（functional）→ 主题覆盖（override 只写差异）；新增「高对比」「色弱」两个 delta 主题，不乘 8。
3. **动效按意图而非几何命名**：`motion.transition.{hover,stateChange,enter,exit,content}`，时长上限 300ms；`content` 单列给扫码反馈。
4. **刷新可回滚**：`data-design-version` 开关 + 审计脚本 `--check`，离线包内同时可切新旧令牌。
5. **令牌即文档即上下文**：由 spec 自动生成参考表，供后续 agent/脚本读取，避免文档漂移。

## 7. 对顺码可借鉴 Top 8

| # | 机制 | 顺码用法 | 风险 |
| --- | --- | --- | --- |
| 1 | Linear「注意力预算」：压暗 chrome、动作位置标准化 | 给 dock/顶栏/分页器设 `--fg-muted` 档（≥4.5:1），主内容唯一高对比；每页「下一步」位置固定 | 压暗过度 → 当前位置难找；弱文本跌破 4.5:1（Linear 的 3.6:1 就是反例） |
| 2 | Linear「结构靠层级不靠边框」+ Primer 1px 细线 | 卡片最多一层；用 tone 分层替代嵌套卡片；非关键分隔用细线 | 强光下 1px 浅线消失 → 关键边界改 2px 或填充差 |
| 3 | Primer 三层令牌 + override delta（8 主题含色弱/高对比） | `spec.json` 生成 base→functional→override；新增 high-contrast、colorblind 两套 delta | 主题爆炸、命名漂移、alpha 合成后对比度漂移 |
| 4 | Primer 语义配对 `bgColor-*-emphasis` ↔ `fgColor-on*` + lint | 每对前景/背景写成角色对，`audit-contrast.py` 逐对校验（含 alpha 合成） | 只查文本对漏非文本 3:1；只查静止态漏 hover/focus/disabled |
| 5 | Primer 动效意图令牌 + Atlassian 五分类 | 90/150/240/280ms 映射 press/state/geometry/sheet；新增 `content` 给扫码反馈；禁止裸毫秒 | 动效过频抢注意力；reduced-motion 只覆盖 CSS 漏 JS（WAAPI） |
| 6 | Linear 快捷键提示进按钮 + 命令面板 | 仅当 `(pointer:fine)` 外接键盘/桌面 PWA 显示 shortcut hint；长按 dock 图标出命令面板 | 手机场景无键盘白占空间；命令面板与 Do-first 主流程冲突 |
| 7 | Linear dev toolbar / ADS 特性开关刷新 | `data-design-version="3"` 开关，离线包内可切换新旧令牌；审计脚本 `--check` | 开关长期不关导致双主题分叉（ADS 已见三态并存的债） |
| 8 | ADS 令牌即上下文（结构化上下文文件/skills 思路） | 由 `spec.json` 自动生成 `docs/tokens.generated.md`，给脚本/未来 agent 读 | 文档与代码漂移；额外构建步骤失败未阻断 |

## 8. Sources

- Linear · A calmer interface for a product in motion — https://linear.app/now/behind-the-latest-design-refresh
- Linear · A Linear spin on Liquid Glass — https://linear.app/now/linear-liquid-glass
- Linear · Changelog: UI refresh (2026-03-12) — https://linear.app/changelog/2026-03-12-ui-refresh
- Linear · Keyboard shortcuts（文档）— https://linear.app/docs/keyboard-shortcuts
- Linear · 中文二手报道（LCH / Inter Display / 六周）— https://baike.baidu.com/item/Linear/68045239
- linear-modules（二手令牌/尺寸）— https://github.com/vibecoder3000/linear-modules
- Linear iOS 设计拆解（二手，命令面板尺寸）— https://github.com/Meliwat/awesome-ios-design-md/blob/5d3aeca239caef3ea4080034eb22ab87cc77fa24/design-md/productivity/linear/DESIGN.md
- forge-brand Linear 参考（二手，按钮内快捷键）— https://github.com/nino-chavez/forge-brand/blob/main/references/linear.md
- buildmvpfast · The Linear Aesthetic, Decoded（二手，3.6:1 测算）— https://www.buildmvpfast.com/blog/linear-aesthetic-tokens-density-keyboard-first-ux-2026
- Primer Product UI — https://primer.style/product/
- Primer Foundations — https://primer.style/product/getting-started/foundations/
- Primer Guides: Introduction（Zen of GitHub）— https://primer.github.io/design/guides/introduction/
- Primer Color foundations（source）— https://raw.githubusercontent.com/primer/design/270dc21e9fd0d35e354497be0813a083f6d23733/content/foundations/color.mdx
- primer/primitives — https://github.com/primer/primitives
- @primer/primitives DESIGN_TOKENS_GUIDE（v11.9.0）— https://app.unpkg.com/@primer/primitives@11.9.0/files/DESIGN_TOKENS_GUIDE.md
- primer/primitives PR #1350 功能动效令牌（100/200/300/500ms）— https://github.com/primer/primitives/pull/1350
- primer/primitives PR #1080 基础动效令牌 — https://github.com/primer/primitives/pull/1080
- Primer Theme Reference — https://primer.style/product/getting-started/react/theme-reference/
- Atlassian · About ADS（价值与原则）— https://atlassian.design/get-started/about-atlassian-design-system
- Atlassian · Spacing tokens — https://atlassian.design/foundations/spacing
- Atlassian · Typography tokens — https://atlassian.design/foundations/typography
- Atlassian · Color tokens — https://atlassian.design/foundations/color
- Atlassian · UI refresh updates（2025-04-22）— https://atlassian.design/whats-new/atlassian-ui-refresh-updates/
- Atlassian · Typography and iconography updates（2025-03-18）— https://atlassian.design/whats-new/typography-and-iconography-updates
- Inside Atlassian · Implementing typography at scale — https://www.atlassian.com/blog/how-we-build/implementing-typography-at-scale-the-journey-behind-the-screens
- Inside Atlassian · ADS: building the context engine for the AI era（2026-05-28）— https://www.atlassian.com/blog/ai-at-work/atlassian-design-system-building-the-context-engine-for-the-ai-era
- Atlassian · Icon system（16px / 1.5px stroke）— https://atlassian.design/whats-new/building-atlassians-new-icon-system
- 说明：Linear 未公开令牌数值，文中 13px/4px/命令面板 560pt 等为第三方逆向，已标「二手」；Atlassian tokens 8.0.0 默认刷新主题为第三方说法，未采信为事实。
