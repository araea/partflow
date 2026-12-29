# IBM Carbon · 调研档案

> 调研日期：2026-12-29。基准：npm 最新 `@carbon/styles` 1.122.0、`@carbon/motion` 11.59.0、`@carbon/layout` 11.65.0、`@carbon/type` 11.73.0、`@carbon/themes` 11.88.0、`@carbon/grid` 11.68.0；官网文档更新至 2026-09/12。文中「源码」均指 GitHub `carbon-design-system/carbon` 的 `main` 分支。
> 用途：顺码 PartFlow 3.0 跨体系设计调研。只取机制、数值与思想，不引入 React/Sass 骨架。

## 1. 设计哲学与定位

**一句话**：IBM 的企业级开源设计系统，用 8px 迷你单位与 2x Grid、角色化颜色令牌、productive/expressive 双模式，为高密度任务型产品提供可预测、可缩放、可换主题的界面语法。

三条原则（均可在官网/源码找到依据）：

1. **网格先行**：2x Grid 的基本单位是 8px「迷你单位」，margin、padding、固定盒尺寸都取迷你单位整数倍；到断点边界时列宽才变成迷你单位的整数倍，断点之间按百分比流式缩放。
2. **Productive 默认，Expressive 例外**：productive 追求 "efficiency and responsiveness, while remaining subtle and out of the way"，用于按钮态、下拉、表格、可视化等任务时刻；expressive "enthusiastic, vibrant, and highly visible"，只留给开页、主操作、系统通知等少数时刻。
3. **令牌是角色，不是色值**：主题只换「值」不换「角色」；层级靠 layer 色阶与 1px border-subtle 表达，不靠阴影；状态色从调色板步进推导（hover 半步、selected 一步、active 两步）。

对顺码的定位差异：Carbon 面向桌面企业软件（productive 正文 14px、表格行 40px、圆角为 0），顺码是单手触屏 + 强光车间。取「尺度关系、状态推导、动效 token、表格等高规则」，不取 14px 密度、方角皮相与 24px 行高。

## 2. 度量体系

**间距**（`@carbon/layout` 11.65，官网 spacing 页同为 13 行；部分二手资料写的「9 步」已不符，以 13 个 token 为准）：

| token | 01 | 02 | 03 | 04 | 05 | 06 | 07 | 08 | 09 | 10 | 11 | 12 | 13 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| px | 2 | 4 | 8 | 12 | 16 | 24 | 32 | 40 | 48 | 64 | 80 | 96 | 160 |
| rem | .125 | .25 | .5 | .75 | 1 | 1.5 | 2 | 2.5 | 3 | 4 | 5 | 6 | 10 |

- 不是纯 8 的倍数：2/4/12 与 24/40 都存在；官网只说 "multiples of two, four, and eight"，并明确 "deviating from the spacing scales should be avoided whenever possible"。
- 间距 token 不随断点变化，但允许在断点处直接跳到别的步。

**2x Grid 与断点**（`packages/grid/scss/_config.scss`、layout `breakpoints`）：

| 断点 | 宽度 | 列数 | 边距 margin | 列宽 | 栏间距 |
| --- | --- | --- | --- | --- | --- |
| sm | 320px (20rem) | 4 | 0 | 80px | 0（可选 gutter 32） |
| md | 672px (42rem) | 8 | 16px | 80px | 32px（半栏 16px） |
| lg | 1056px (66rem) | 16 | 16px | 64px | 32px |
| xlg | 1312px (82rem) | 16 | 16px | 80px | 32px |
| max | 1584px (99rem) | 16 | 24px | 96px | 32px |

- `miniUnit = 8`，`miniUnits(n) = n × 8px`；condensed gutter 仅 1px（用于密集表格）。
- padding 在所有标准断点固定 16px；`grid-gutter: 2rem` 即 32px，半栏 16px。

**圆角**（`@carbon/layout` 11.65 新增）：`border-radius-00/02/04/08/16/24/max` = 0 / 2 / 4 / 8 / 16 / 24 / 999999px。v11 产品默认仍是方角（`$button-border-radius: 0`，tag 为 pill）；`enable-v12-release` 预览下按钮默认 `border-radius-max`（全圆），菜单 8、菜单项 4、输入框与 tag 4、小 tag 2、搜索清除键圆形（24/32px）。

**字阶**（`@carbon/type/scss/_scale.scss`）：`get-type-size(1)=12px`，递推 `Yn = Y(n-1) + (floor((n-2)/4)+1) × 2`，共 23 级到 92px：12, 14, 16, 18, 20, 24, 28, 32, 36, 42, 48, 54, 60, 68, 76, 84, 92… 字体 IBM Plex Sans / Mono / Serif，字重 300 light、400 regular、600 semibold。

**阴影**：只有一个通用 `$shadow`（black @30%，用于浮层）；层级主用 layer 色阶 + 1px `border-subtle`。**焦点**：2px `$focus`（浅色 Blue 60 `#0f62fe`，深色 White），`focus-inset` / `focus-inverse` 处理高对比上下文；无效态 `outline: 2px solid support-error`；`prefers-contrast` 时 outline 改 dotted。

**z-index**（`styles/scss/utilities/_z-index.scss`）：dropdown 9100 > modal 9000 > header 8000 > overlay 6000 = floating 6000 > footer 5000 > hidden −1。

**目标与尺寸**：

| 对象 | 尺寸 |
| --- | --- |
| 按钮 | xs 24 / sm 32 / md 40 / lg 48 / xl 64 / 2xl 80px，默认 lg=48；圆角见上 |
| 输入框 | xs 24 / sm 32 / md 40 / lg 48px，默认 md=40；textarea 最小 40px |
| 数据表行 | xs 24 / sm 32 / md 40 / lg 48 / xl 64px，默认 md=40 |
| 图标 | iconSize01 16px、iconSize02 20px；按钮内 16px，expressive 大按钮内 20px |
| 容器 | container01–05 = 24 / 32 / 40 / 48 / 64px；size xs–2xl = 24 / 32 / 40 / 48 / 64 / 80px |

**布局**：页面最大内容宽无硬性上限，按 max 断点 1584px 与 16 列网格；弹窗/侧板内表单改用迷你单位（8px）而非列。

## 3. 令牌架构

**三层**：

1. 调色板：每个色相 10 级（10–100）+ Black/White，共 12 个 grade；Blue 60 `#0f62fe`、Gray 10 `#f4f4f4`、Gray 90 `#262626`、Gray 100 `#161616`。
2. 核心角色令牌：10 组——Background、Layer、Field、Border、Text、Link、Icon、Support、Focus、Skeleton；另有独立的 `$overlay`、`$highlight`、`$interactive`。白色主题共 234 个 token，`styles.css` 中唯一 `--cds-*` 自定义属性 659 个（含组件 token）。
3. 组件令牌：如 `$button-primary`、`$layer-selected-01`；官网规定 "should never be used for anything other than their own component"。

**命名**：`[element]-[role]-[order]-[state]`，例：`$background-hover`、`$layer-accent-01`、`$border-subtle-selected-01`、`$text-primary`、`$support-error`。状态后缀 `-hover / -active / -selected / -disabled`；焦点单独用 `$focus`；校验用 `invalid`/`warning`。

**主题与图层**：

| 主题 | background | layer-01 | layer-02 | layer-03 | text-primary | focus |
| --- | --- | --- | --- | --- | --- | --- |
| white | `#ffffff` | gray-10 | white | gray-10 | gray-100 | blue-60 |
| g10 | `#f4f4f4` | white | gray-10 | white | gray-100 | blue-60 |
| g90 | `#262626` | gray-80 | gray-70 | gray-60 | gray-10 | white |
| g100 | `#161616` | gray-90 | gray-80 | gray-70 | gray-10 | white |

- 浅色主题每加一层在 White / Gray 10 间交替；深色主题每加一层亮一级。`field-01/02/03`、`border-subtle` 与 layer 绑定。
- 上下文令牌（contextual tokens）：`layer`、`layer-hover`、`layer-active`、`layer-selected`、`layer-selected-hover`、`layer-accent`、`field`、`field-hover`、`border-subtle`、`border-subtle-selected`、`border-strong`、`border-tile`；放进某层容器后自动取该层的值——这是 Carbon 能在深浅主题同时保持对比的关键。
- 规则：不要用比背景更深的组件（除非高对比语境用 inverse token）；"Avoid use of midtones"；disabled 只用灰阶且不受 WCAG 对比约束。

**状态派生**（官网 color 页 & v12 文档）：

- Hover = 半点：grade 100–70 变亮，60–10 变暗（White 视同 Gray 10，Black 视同 Gray 100）。例：White 主题 layer = Gray 10，layer-hover = Gray 15（半步）。
- Selected = 一步；Active = 两步（例：button primary Blue 60 → active Blue 80）。
- 次要文字/图标在 hover/selected 时升为 primary，并伴随背景变化。
- 焦点态必须 3:1 对比；hover token 不得用于非 hover 场景。

**令牌源格式（2026 现状）**：themes 与 motion 已迁到 DTCG 2025.10 JSON + resolver（`tokens/themes.resolver.json` 用 modifier 选 white/g10/g90/g100）；v12 预览用 OKLCH 生成 71 个 light/dark 基础 token，并让 8-bit hex fallback 也逐项通过 4.5:1 / 3:1 校验（如 `text-on-color` 白字在 Blue 60 上 5.00:1，`text-placeholder-01..03` 对三种 field 背景求解）。

## 4. 组件语法

**状态全集**：enabled、hover、active、selected、focus、disabled、invalid、warning、read-only。焦点为 2px 实线 + `outline-offset: -2px`（`focus-outline('outline')`），另有 1px border、3px blurred box-shadow 两种模式；invalid 为 2px support-error；`prefers-contrast` 改 dotted。

**按钮**（`components/button/usage`）：

- 种类：primary（每屏仅 1 个；modal、侧板、临时流程可自带 primary）、secondary（只能与 primary 配对，承担 Cancel/Back 等负向动作）、tertiary（次要不抢眼，可单独用）、ghost（最弱，可作表格/流式流程动作）、danger（primary/tertiary/ghost 三种强度）。
- 规则：不要用按钮做导航；icon-only 必须配 tooltip、图标居中，danger 不允许 icon-only；文案首字母大写、图标在文字右侧（16px，expressive 大按钮 20px，ghost 8px 间距）；不要混用尺寸；加载中按钮禁用。
- 位置：整页表单主按钮在左，对话框/向导主按钮在右；按钮组 2–3 个，更多用 menu button；垂直组主按钮在上。

**表单**（`patterns/forms` + text-input usage）：

- 标签永远在输入框上方（"only label arrangement currently offered"），句首大写、1–3 词、不加冒号；helper text 在标签下、输入框上；placeholder 可省，不能代替标签；首次出现必填字段时自动聚焦。
- 默认输入框 40px 高。字段间距：独立页面 32px，容器内 24 或 16px；分区前 32–40px；最后一个输入到按钮 48px。
- 必填标记二选一：多数必填只标 `(optional)`；多数选填只标 `(required)`，全产品一致。
- 单列优先；2–3 个逻辑成组的输入（姓/名、卡号/有效期）可同一行；dialog 表单 <5 个输入，侧板表单 >5 个；不要用 accordion/tabs 藏信息。
- 校验：错误态 "红色边框 + 错误图标 + 错误文案" 三件套，文案替换 helper text、位于字段下方；客户端在失焦时校验；服务端错误用 inline notification + 行内错误；错误消失条件满足即消失。**失焦即验**与 GOV.UK「提交才验」相反。
- 按钮：短表单提交时禁用主按钮防重复；长表单不要禁用；提交后左侧主按钮 / 向导右侧主按钮；dialog 与侧板全宽。"back" 不应做成 secondary 按钮。
- disabled 不可聚焦、读屏不读、无需对比；read-only 可聚焦、可读、需对比。

**数据表**（`components/data-table/usage`）：

- 行高/表头高/工具栏高/批处理条高/分页高**五者必须等于同一行高**；tall toolbar 只能配 lg/xl，small toolbar 只能配 xs/sm；xl 行仅在需要两行内容时用。
- 选择列：行内 checkbox 只有 checked/unchecked 两态，表头三态（含 indeterminate），支持 radio；展开图标在勾选图标左侧。
- 排序三态：unsorted（hover 才显示）/ sorted-up / sorted-down；只有排序列常显图标。
- 溢出菜单在触摸设备上常驻；菜单少于 3 项改行内 icon button；工具栏最多 5 个动作。
- 列标题 1–2 个词，超长换两行再截断并 hover tooltip；行 hover 必须常开；加载用 skeleton 不用 spinner；禁止表套表。

**弹层**（modal 新站页面 + `components/dialog/_dialog.scss`）：

- 类型：passive（无动作，点外部关闭）、transactional（有 Cancel + primary，不响应外部点击）、acknowledgment（单按钮）、progress（Cancel + Previous/Next）、danger（transactional 的破坏性变体）。
- 焦点：打开时聚焦第一个可输入位置；无输入的 transactional 聚焦主按钮；Tab 循环锁定在弹窗内；Close × 与 Esc 永远可用。
- 结构：header/footer 固定、body 纵向滚动，底部渐隐提示可滚；绝不横向滚动；正文占宽 80%（大断点右侧留 20% margin）；底部按钮占 50%/50% 全宽，三按钮各 25% 右对齐。

**通知**（notification）：

- inline：任务流内、贴近相关项；不自动消失；表单错误置于表单底部、提交按钮上方；高度 ≤2 行。
- toast：顶部右侧滑入，固定宽，堆叠间距 `$spacing-03` = 8px，新 toast 在顶部把旧的下推；默认常驻，可配置 5 秒自动消失。
- actionable：只有 1 个动作；常驻；动作按钮在移动端换行到正文下；打开时动作先获焦。
- callout：不可关、无动作、仅 info/warning。正文 ≤2 句；标题不加句号；状态 = 颜色 + 图标（info 蓝、success 绿、warning 黄、error 红）。

**错误处理**：字段级（红边 + error 图标 + 行内文案，helper 被替换）→ 表单级 inline notification（补充字段错误）→ 系统级 toast（仅短暂成功反馈）；错误文案必须给出解决动作。

**Carbon for AI**（`guidelines/carbon-for-ai`、`components/ai-label/usage`）：AI label（旧名 AI slug，已转 stable）是「AI 出现的首要标识 + explainability popover 的触发器」，有 Default 与 Inline 两个变体，尺寸 default 16–64px（mini/2xs/xs/sm/md/lg/xl）、inline 16/18/22px 对应 12/14/16px 文字；结构三件：AI indicator/button、Text label、Explainability popover。popover 四段：Overview / Supporting details / Artifacts and resources / Additional actions。每个 AI 组件必须内嵌 AI label 与 popover，AI label 永不可 disabled；已列 13 个带 AI-presence 规范的组件（Checkbox、Data table、Date picker、Dropdown、Form、Modal、Number input、Popover、Radio button、Select、Tag、Text input、Tile）。三条规则：标注任何 AI 实例；各层级保持透明；解释按需出现、不打扰。AI 样式不得作装饰。AI token 并入主主题（无需另装包）：`ai-aura-start`（Blue 50 @10%）、`ai-aura-end`（white @0）、`ai-aura-start-sm`（@16%）、`ai-border-start`（Blue 30 @64%）、`ai-border-end`（Blue 40）、`ai-border-strong`（Blue 50，满足 3:1 非文本对比）、`ai-inner-shadow` / `ai-drop-shadow`（Blue @10%）、`ai-overlay`（Blue 100 @50%）；打开 label 只改外观，功能不变，改完可 revert。

## 5. 动效规律

**时长**（`@carbon/motion` 11.59）：`duration-fast-01` 70ms（按钮、开关）、`fast-02` 110ms（淡入）、`moderate-01` 150ms（小展开、短距移动，默认）、`moderate-02` 240ms（展开、toast、系统通信）、`slow-01` 400ms（大展开、重要通知）、`slow-02` 700ms（背景压暗、大 hero）。

**曲线**（DTCG `cubicBezier`，官网 motion overview 与源码一致）：

| 语义 | Productive | Expressive |
| --- | --- | --- |
| standard（元素一直在场） | `cubic-bezier(0.2, 0, 0.38, 0.9)` | `cubic-bezier(0.4, 0.14, 0.3, 1)` |
| entrance（入场） | `cubic-bezier(0, 0, 0.38, 0.9)` | `cubic-bezier(0, 0, 0.3, 1)` |
| exit（离场） | `cubic-bezier(0.2, 0, 1, 0.9)` | `cubic-bezier(0.4, 0.14, 1, 1)` |

- 离场用 exit；若离场后仍留在附近可召回（如侧板），改用 standard。入场用 entrance，其余用 standard。
- 时长随位移/缩放非线性增长；距离越大越久。

**2026 新增「motion surfaces」复合配方**（`tokens/surfaces.tokens.json`）：disclosure（手风琴/表格行展开）150ms entrance productive；contextual（图标→tooltip/popover）110ms expressive，退场 scale(0.96)；expand（卡片→侧板 tearsheet）240ms standard productive；invoke（按钮→modal/menu）240ms standard expressive，从触发元素 origin 变形。弹窗源码：240ms moderate-02，entrance/exit expressive，`translateY(-24px)`（spacing-06）。

**编排**（choreography）：入场顺序固定为 ① 静态外壳/顶栏侧栏 → ② 静态正文/标题/图片 → ③ 动态内容（表格、查询结果）→ ④ 主操作按钮 → ⑤ 动画内容（图表）。多元素入场要错峰：表格行 20ms 步进，"significantly reduces the cognitive load"，总时长仍须 ≤500ms。路径只走网格线、不走斜线；正向运动表示确认、反向表示取消；同义同动。微交互检查表：输入反馈用 ease-out，静态时长 90–120ms（与 token 70–150 并存，实际实现以 token 为准）。

**减弱动效**：`prefers-reduced-motion: reduce` 下 dialog、skeleton、accordion、tooltip、toggle 均 `transition: none` / `animation: none`；`prefers-contrast` 下焦点 outline 改 dotted。官网要求「始终提供状态过渡的静态等价物」。

## 6. 信息密度与排版策略

- **表格等高链**：行 = 表头 = 工具栏 = 批处理条 = 分页，五者同高；默认行高 md 40px（紧凑软件界面），产品级触控要另选大值。行 padding：xs 上下 2px、sm 7/6px、md 7/6px、xl 上下 16px；1px 底边线。
- **两套字集**：productive 以 14px 为基（`-01` 后缀），expressive 以 16px 为基（`-02`）。

| 角色 | Productive | Expressive |
| --- | --- | --- |
| label | 12/16 400 +0.32px | 14/18 400 +0.16px |
| body-compact | 14/18 400 +0.16px | 16/22 400 0 |
| body | 14/20 400 +0.16px | 16/24 400 0 |
| heading-compact | 14/18 600 +0.16px | 16/22 600 0 |
| heading / fluid | 20/28、28/36、32/40、42/50（300）、54/64（300） | 20/28→24/32、28/36→32/40、32→36→42→48→60（300） |
| code | 12/16 Plex Mono 400 +0.32px | 14/20 Plex Mono 400 +0.32px |

- productive 标题固定不随断点变；expressive 的 heading-03 起为 fluid——`fluid-heading-05` 在 md 36/1.22（300）、lg 42/1.19、xlg 48/1.17、max 60；`fluid-display-04` 到 92/102、-0.64px。
- **数字**：Carbon 样式里没有 `tabular-nums` 工具类，表格数字默认用 Plex Sans 比例数字；等宽仅用于 code-01/02。顺码的数据列应另加 tabular-nums，不能照搬这一空白。
- 密度靠「尺寸变体（xs–xl）+ layer 色阶 + 1px 边框」三件事，不靠缩放字体；同一布局禁止混用按钮/输入尺寸。
- 字阶 23 级只用于极值场景（80/92px），产品主体集中在 12–32px 段。

## 7. 可访问性

- 对标：组件遵循 **IBM Accessibility Checklist**（基于 WCAG AA、美国 Section 508、欧洲 EN 301 549）；颜色主题「strive to comply with WCAG 2.1 AA contrast」。不是某个单一 WCAG 版本的认证。
- 对比数值：<24px 文本 ≥4.5:1；≥24px 文本 ≥3:1；图形/数据可视化 ≥3:1；焦点态 ≥3:1；disabled 灰色不要求对比，但不得承载关键信息。调色板对比表以 grade 步数给出（如 Black 到 4.5:1 需 ≥6 步、到 3:1 需 ≥5 步）。
- 焦点：所有可交互元素必须有焦点态，2px `$focus`（浅色 Blue 60 / 深色 White）；反色/高对比用 `$focus-inverse`；`$focus-inset` 在元素内部加内衬分隔；`prefers-contrast` 改 dotted。
- 不能只靠颜色：色彩盲用户 "Rely on non-color information to use an interface"；图标 + 文案 + 颜色三重编码（通知、错误态同理）。
- 动效：禁止自动播放、闪烁；提供静态等价；`prefers-reduced-motion` 全部关掉；避免复杂语言与低对比。
- 读屏与键盘：逻辑阅读顺序、键盘全可达、图像信息转文本、音视频字幕；AI 组件 "Tested for color contrast"，AI label 不可禁用，必须让用户知道正在用 AI，可 revert 回普通组件。
- 参考人群数字（官网 overview）：低视力约全球 4%；色盲 8% 男性、0.4% 女性；视力从 40 岁左右开始下降。工具：IBM Equal Access Toolkit、High Contrast Chrome、Stark、在线对比检查器。

## 8. 反模式

- 在任务型界面用 expressive 动效/大字号；把 expressive 当默认。
- 一屏多个 primary 按钮，或 primary 同时出现在页头与正文。
- 用按钮做导航（应使用链接）；给 secondary 单独使用或赋予正向主操作。
- 把 placeholder 当标签；helper text 与标签混写；同时标 `(required)` 与 `(optional)`。
- 用颜色单独表达状态；用 hover token 做常态背景；在非高对比模式使用比背景更深的层。
- 靠阴影堆层级（应改 layer 色阶 + 1px 边框）；表格套表格；行高与工具栏/表头/分页不等高。
- 错误只给红色边框不给图标和文案；长表单提交时禁用主按钮；通知超过 2 行；toast 自动消失承载错误。
- 用 AI 渐变/光晕做装饰；把 AI label 做成可禁用的装饰徽标。
- 用 24px xs 行高承载可点击行（Carbon 允许，但顺码触屏不可）；混用按钮尺寸。

## 9. 工程代价（零依赖原生可借鉴性）

- 体量：`@carbon/styles` 的 `styles.css` 1.40 MB 原始 / `styles.min.css` 约 111 KB gzip，659 个 `--cds-*`；主题 token JSON 单主题 234 个；完全使用需 React 或 Lit Web Components + Sass 构建。Motion 包是无依赖纯常量。
- 可零依赖移植的部分很小：6 个时长 + 6 条曲线 + 13 个间距 + 2x 网格表 + 5 套断点 + 两组字集（约 10 个样式）+ 状态派生 4 条规则 + z-index 表（8 个键），折成 CSS 变量约 60–80 行。
- 值得直接用原格式的是 **DTCG JSON**（`$type: duration / cubicBezier / color`）：顺码 `tokens/spec.json` 已是单源生成，可把 motion 与 layer 规则并入，不需要 Carbon 运行时。
- 不要移植：Sass 命名空间、主题 mixin、React 组件 API、无障碍脚本（dialog 焦点陷阱等由顺码自家 `nav.js` 负责更轻）。

## 10. 审美取向与辨识度

- 瑞士国际主义 + IBM 工程理性：严格网格、方角（v11）、黑白灰大面、单一 Blue 60 `#0f62fe` 强调、IBM Plex 14px 正文，像「精密仪器面板」而非消费产品。
- 深浅主题靠 layer 交替而不是阴影；hover/selected/active 是调色板上的精确步进，所以界面看起来「层级清楚但不浮」；数据表、工具栏、通知的等高链形成横向节拍。
- 辨识度三件套：8px 网格导致的 32/48 节奏、Plex 字形与 14px 密度、Blue 60 焦点 + 方角按钮。2026 的 v12 预览开始软化（按钮 pill、菜单 8px 圆角、输入框 4px），是从「工程方角」向「亲和圆角」过渡的信号。

## 11. 对顺码的可借鉴清单 Top 8

| # | 机制 / 取值 | 用法设想 | 风险 |
| --- | --- | --- | --- |
| 1 | 动效双模式：productive 默认、expressive 例外；6 时长 70/110/150/240/400/700ms；3×2 曲线，含 entrance/exit 独立值 | 顺码已有 standard 曲线；补齐 entrance `cubic-bezier(0,0,0.38,0.9)` 与 exit `cubic-bezier(0.2,0,1,0.9)`，用于 sheet 进出与列表项展开；press 70–90ms、state 150ms、geometry 240ms、sheet 240–280ms | 曲线太多会失控：代码里只保留 3 条 + 4 档时长；不用 expressive |
| 2 | 状态派生：hover 半步、selected 一步、active 两步；100–70 变亮、60–10 变暗；White≡Gray10、Black≡Gray100 | 在 `make-tokens.mjs` 中用 OKLCH L 偏移实现 `--layer-hover/selected/active`，不手挑颜色；深色按反方向 | OKLCH L 步长 ≠ IBM grade 步长，需按对比度实测校正，不能直接抄步数 |
| 3 | layer 模型 + 上下文令牌：layer-01/02/03 交替、field 组、border-subtle/strong、layer-selected/accent；命名 `element-role-order-state` | 顺码现有 paper/surface/layer/layer-2 升级为 layer-01/02/03 + field + border-subtle/strong + layer-selected，并让嵌套容器自动取层 | token 膨胀（Carbon 234 个）；顺码上限 40–50 个，只保留用得到的角色 |
| 4 | 表格等高链：行=表头=工具栏=批处理条=分页；5 档行高 24/32/40/48/64，默认 40；xl 仅两行内容 | 目录列表 48（紧凑）/56（舒适）时，表头、搜索工具栏、批量条、分页条必须同高；24/32 只用于不可点的元信息 | 24/32 行高违反触屏 44px 底线；必须明确「不可交互」白名单 |
| 5 | 表单错误三件套 + 失焦校验 + `(optional)/(required)` 二选一 + 字段间距 32/48 | 配码/清单校验：错误 = 红边 + 图标 + 替换 helper 的文案；字段距 24–32px，末字段到主按钮 48px；短表单提交时禁用主按钮防重复提交 | 失焦校验会打断连续扫码节奏；顺码只对「人工输入字段」用失焦，扫码确认用提交/确认时校验 |
| 6 | 通知四型：inline / toast（默认常驻，可 5s 自动消失）/ actionable（仅 1 动作）/ callout（不可关，仅 info/warning）；toast 间距 8px | 离线保存、同步、扫码成功分级：成功 toast 可 5s 自动消失；错误用 inline 常驻；「重试」类用 actionable 且只有 1 个动作 | 扫码页 toast 可能遮挡二维码；toast 固定顶部且避开取景区，错误不进 toast |
| 7 | AI label + explainability popover 的「来源标注」结构（Overview / Supporting details / Artifacts / Actions）；ai-* token 入主主题 | 3.0 若加入 OCR/自动识别/智能匹配：每个机器推断结果挂「来源」徽标，点开四段说明；沿用 ai-border-strong 的 3:1 非文本对比要求 | 顺码当前无 AI；过度标注会变成噪声，只对「非用户输入、非扫码原文」的数据加标 |
| 8 | OKLCH 生成 + hex fallback 双校验：placeholder 对 3 种 field 背景求解 4.5:1，helper 对 canvas 求解，8-bit hex 也验 4.5:1 / 3:1 | 顺码已有 OKLCH 生成器；再加「hex fallback 同验」与「按背景（paper/surface/layer/field）上下文求解」，并把主文字目标提到 7:1 | 旧 WebView 不支持 oklch()；必须输出 hex fallback 并用构建脚本双跑对比度 |

## 2030–2040 演进预判

1. **令牌从手填走向「数学求解」**：DTCG 2025.10 resolver + OKLCH 生成 71 个 token 的预览已经出现，且要求 hex fallback 也独立通过 AA。到 2030，主题更可能由「色空间 + 对比约束」自动求解（placeholder 对 3 层 field、helper 对 canvas），设计系统交付的是求解器而非色表。依据：v12 迁移文档「OKLCH theme tokens (preview)」与 themes 的 DTCG resolver。
2. **Carbon 视觉去方角化**：v12 预览把按钮从 0 改成 `border-radius-max`，菜单 8、菜单项 4、输入框/tag 4、tag 小号 2、搜索清除键圆形。预计 2030 前 Carbon 完成从「工程方角」到「圆角亲和」的切换，productive 密度不变。依据：`enable-v12-release` 下的 Sass 变更清单（button/menu/popover/tag/search radius）。
3. **动效从「时长 token」升级为「意图 surface」**：2026 已把 disclosure/contextual/expand/invoke 四种 intent 写成 DTCG composite，并预留 View Transitions/Motion layout projection 适配；官网称 dynamic duration 即将内置。未来动效按「用户在做什么」声明，由运行时按距离/尺寸算时长。依据：`surfaces.tokens.json`、motion 源码 `MotionSurfaceDefinition` 与官网「Dynamic duration is an upcoming built-in feature」。
4. **AI 存在感成为正式视觉层**：ai-* token 并入主主题、AI label 转正、13 个组件已有 AI-presence 规范、`@carbon/ai-chat` 与 MCP server 已出现。到 2030，「AI 变体 + 可解释 popover + 可 revert」可能像 hover/disabled 一样成为每个组件的标准状态位，而非附加组件。依据：Carbon for AI 指南、AI label usage 与 2025–2026 release/PR 记录。
5. **设计系统变成「机器可读规范 + 代理接口」**：官网预览站已把「MCP server 构建 chat/agent/automation」列为主打，仓库加入 AGENTS.md、DTCG resolver。未来设计系统的主要消费者一半是人一半是代理，token 与组件规则会被要求自带机器可校验的约束（对比度、3:1 焦点、状态派生）。依据：carbon 预览站首页、仓内 `AGENTS.md`、`docs/migration/v12.md`。

## Sources

- Carbon 官网首页与文档索引：https://carbondesignsystem.com/
- 2x Grid：https://carbondesignsystem.com/elements/2x-grid/overview/
- Spacing：https://carbondesignsystem.com/elements/spacing/overview/
- Typography type sets：https://carbondesignsystem.com/elements/typography/type-sets/
- Motion overview：https://carbondesignsystem.com/elements/motion/overview/
- Motion choreography：https://carbondesignsystem.com/elements/motion/choreography/
- Color overview：https://carbondesignsystem.com/elements/color/overview/
- Color foundations（新站）：https://carbondesignsystem.com/building-blocks/foundations/color
- Data visualization color palettes：https://carbondesignsystem.com/data-visualization/color-palettes/
- Carbon for AI：https://carbondesignsystem.com/guidelines/carbon-for-ai/
- AI label usage：https://carbondesignsystem.com/components/ai-label/usage/
- Accessibility overview：https://carbondesignsystem.com/guidelines/accessibility/overview/
- Data table usage：https://carbondesignsystem.com/components/data-table/usage/
- Text input usage：https://carbondesignsystem.com/components/text-input/usage/
- Button usage：https://carbondesignsystem.com/components/button/usage/
- Modal（新站）：https://carbondesignsystem.com/building-blocks/core/components/modal
- Notification（新站）：https://carbondesignsystem.com/building-blocks/core/components/notification
- Forms pattern：https://carbondesignsystem.com/patterns/forms/
- 源码：motion tokens https://github.com/carbon-design-system/carbon/blob/main/packages/motion/tokens/motion.tokens.json
- 源码：motion surfaces https://github.com/carbon-design-system/carbon/blob/main/packages/motion/tokens/surfaces.tokens.json
- 源码：motion 时长/曲线 https://github.com/carbon-design-system/carbon/blob/main/packages/motion/src/tokens.ts
- 源码：layout 断点/迷你单位 https://github.com/carbon-design-system/carbon/blob/main/packages/layout/src/index.ts
- 源码：grid 配置 https://github.com/carbon-design-system/carbon/blob/main/packages/grid/scss/_config.scss
- 源码：type styles https://github.com/carbon-design-system/carbon/blob/main/packages/type/scss/_styles.scss
- 源码：type scale 公式 https://github.com/carbon-design-system/carbon/blob/main/packages/type/scss/_scale.scss
- 源码：white 主题 token https://github.com/carbon-design-system/carbon/blob/main/packages/themes/tokens/themes/white/theme.tokens.json
- 源码：themes resolver https://github.com/carbon-design-system/carbon/blob/main/packages/themes/tokens/themes.resolver.json
- 源码：z-index https://github.com/carbon-design-system/carbon/blob/main/packages/styles/scss/utilities/_z-index.scss
- 源码：focus-outline https://github.com/carbon-design-system/carbon/blob/main/packages/styles/scss/utilities/_focus-outline.scss
- 源码：data-table 行高 https://github.com/carbon-design-system/carbon/blob/main/packages/styles/scss/components/data-table/_data-table.scss
- 源码：dialog 动效 https://github.com/carbon-design-system/carbon/blob/main/packages/styles/scss/components/dialog/_dialog.scss
- v12 迁移文档：https://github.com/carbon-design-system/carbon/blob/main/docs/migration/v12.md
- npm 版本：https://www.npmjs.com/package/@carbon/styles （motion/layout/type/themes/grid/colors 同源）
