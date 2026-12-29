# Material 3 Expressive 档案

> 调研日期：2026-12-29 ｜ 体系：Google Material 3 Expressive（2025-05-13 发布；2026-11-18 Compose Material3 1.5.0 稳定）｜ 定位：M3 的表达性演进，不是 M4，也不是新版本号；基础色板/字阶/形状/状态层见 `material-ui.md`。
> 第一手取值：Compose `ExpressiveMotionTokens.kt` / `StandardMotionTokens.kt`（v41.1.19）、`TypeScaleTokens.kt`、`ShapeTokens.kt`、`MaterialShapes.kt`、`Button*Tokens.kt`、`ConnectedButtonGroupSmallTokens.kt`、`LoadingIndicatorTokens.kt`、`FloatingToolbarTokens.kt`；m3.material.io；design.google 研究文章。标「据已知资料 / 社区整理」者为未获第一手正文的条目。

## 0. 速览（2025–2026）

- 2025-05-13 发布：官方称「自 2014 以来研究最多的更新」——3 年、46 项研究、18,000+ 参与者；20+ 组件新增/修订；七种表达策略（shape、color、typography、containment、motion、component flexibility、hero moments）。
- 2025 关键新组件：button group、split button、loading indicator、floating toolbar、FAB menu、flexible top app bar、wavy progress indicator；35 个 MaterialShapes + shape morph；弹簧动效系统（expressive / standard 两套 scheme）。
- 2026-05 I/O：Expressive layout system（8dp spacing system）、列表与菜单更新、scroll fields（3 尺寸）、时间选择器 scroll 变体、chip / text field 形状与颜色更新；Android 宣布 Compose-first；Views（MDC 1.14.0 为最后稳定）与 Web 维护；Web 未实现 M3 Expressive。
- 2026-11-18：Compose Material3 1.5.0 稳定（配 Compose 1.13）；核心与 Expressive API 稳定；Material 2 弃用；`MaterialTheme.motionScheme` 取代实验性 `LocalMotionScheme`；Navigation 3 进入 Material adaptive 库。
- 2026 年底：motion duration 按元素尺寸与距离跨布局自适应；参数化原型（parametric prototyping）；桌面设计指南。
- 关键 API 状态：多数组件稳定；`MaterialShapes` / `toShape()` 在 1.5.0 仍标 experimental（据 1.5.0 release notes）。

## 1. 设计哲学与定位

**一句话**：把「注意力引导」做成可用性机制——在少量关键交互上用形状、色彩、字号、容器、动效的协同制造 hero moment，其余一切保持安静。

**三原则**

1. **表达即注意，而非装饰**：每个表达性选择必须回答「引导用户看哪里」；眼动研究称关键 UI 元素定位最多快 4 倍（Send 按钮 4 倍），45+ 参与者追平年轻组，48 人实验室研究 33% 更快首次注视、20% 更快完成任务。
2. **五要素 + 克制**：shape / color / size / motion / containment / typography 协同；hero moment 限制 1–2 个/产品，且「brief, delightful, surprising, unexpected」；小形状会让关键动作显得次要（官方 Caution）。
3. **物理化与包容**：运动用弹簧（spatial 可过冲、effects 不过冲）；动态取色扩展；研究报道称 tap target 与对比度「超过无障碍标准」；定位是 evolution 而非 replacement（M3 不弃用）。

**研究证据（design.google，2025）**

- 3 年、46 项研究、数百方案、18,000+ 全球参与者；方法含眼动、问卷、焦点小组、实验、可用性测试。
- 偏好：全年龄偏好，18–24 岁最高 87%；「subculture +32% / modernity +34% / rebelliousness +30%」。
- 可用性：关键元素最多 4 倍更快被发现；45+ 用户与年轻组差距基本消失；对多样行动与视觉能力参与者更「直观、易用」。
- 边界：熟悉模式被打破会伤可用性（非常规歌单布局测试差；去掉邮件动作文字标签降低可用性）；「没有表达性能弥补功能缺失」；强少数用户仍偏好平静设计。
- 同期 ACM 论文（48 人、10 个 app、眼动眼镜）：33% 更快首次注视、20% 更快任务完成。

**七种表达策略（官方 blog）**

| 策略 | 要点 | 官方 Caution / Do |
| --- | --- | --- |
| Shape variety | 混合圆/方、圆角与抽象形制造张力或聚合 | 小形状让关键动作显弱；用不同形状聚光一个元素 |
| Color | primary / secondary / tertiary 与 surface tone 组合排序 | 对比弱会糊在一起；把主信息做出对比 |
| Typography | 重字重、大字号、颜色、间距制造编辑感 | — |
| Containment | 用空间、亮度、节奏、相似性分组 | 不分组会糊；把相似项分组 |
| Motion | 形变、表面效果、表达性弹簧、微动效 | — |
| Component flexibility | 按折叠屏/大屏调整 app bar、toolbar、button 等 | — |
| Hero moments | 组合以上策略，1–2 个/产品 | 超过 1–2 个会压倒与分心 |

## 2. 度量体系

### 2.1 网格与 spacing

- 4dp 原子、8dp 主节律；2026 Expressive layout system 明言建立在 8dp spacing system / spacing tokens 上。
- Compose MeasurementTokens：2/4/6/8/10/12/14/16/20/24/32/36/40/48/56/64/72 dp（Space25…Space900）。
- 版心/断点/窗格沿用基础 M3：600/840/1200/1600dp；compact 1 窗格、expanded 2、extra-large 1–3（详见 `material-ui.md`）。

### 2.2 尺寸：按钮 / 图标按钮 / 组 / 工具栏

| 组件 | XS | S（默认） | M | L（hero） | XL（hero） |
| --- | --- | --- | --- | --- | --- |
| Button 高 | 32 | 40 | 56 | 96 | 136 |
| 图标尺寸 | 20 | 20 | 24 | 32 | 40 |
| 前/后内边距（LeadingSpace） | 12 | 16 | 24 | 48 | 64 |
| Label 字阶 | Label Large | Label Large | Title Medium | Headline Small | Headline Large |
| 圆角 round / square | full / 12 | full / 12 | full / 16 | full / 28 | full / 28 |
| 按下形状（pressed） | 8 | 8 | 12 | 16 | 16 |

- 图标按钮五档同高：32/40/56/96/136，图标 20/24/24/32/40。
- XS/S 视觉小于 48dp 时必须保留 ≥48×48dp 命中目标（官方）。
- L/XL 为 hero 尺寸，建议每页只用一个（据已知资料）。
- 按钮组：standard group 高 40、小号间距 12dp（XS 18、M+ 8 为社区整理）、按下项宽 ×1.15、邻项压缩、总宽不变、单行、放不下进 overflow menu；connected group 高 40、间距 2dp、内角 8dp→按下 4dp、选中内角 50%、替代 segmented button、支持单选/多选。
- Split button：五档同按钮；中等 56 高；filled / tonal / elevated / outlined；尾部按钮展开时图标旋转 180° 并变形。
- Floating toolbar：横向高 64dp、纵向宽 64dp；外部间距 16dp（横）/ 24dp（纵）；元素间距 4dp；首尾内边距 8dp；standard / vibrant 配色；可配 FAB；可随滚动收起或滑出。
- Flexible top app bar：medium 112dp（带副标题 136dp）；large 120dp（带副标题 152dp）；small 64dp。
- FAB / FAB menu：FAB small 40（已不推荐）、FAB 56、medium 80、large 96；extended FAB 高 56；FAB menu 项 56；FAB menu 最多约 6 个动作（据已知资料）。
- Loading indicator：容器 48×48dp、活动形 38dp、full 圆角；determinate 变形并旋转 −progress×180°（据实现）。
- Chips 32dp、text field 56dp、列表 56/72/88 与基础 M3 相同；2026 更新了 chip / text field / time picker 的形状与对比色，未给新数值。

### 2.3 圆角与形状

- 圆角档：0 / 4 / 8 / 12 / 16 / **20（large-increased）** / 28 / **32（xl-increased）** / **48（xxl）** / full。
- 35 个具名形状（`MaterialShapes`）：Circle、Square、Slanted、Arch、Fan、Arrow、SemiCircle、Oval、Pill、Triangle、Diamond、ClamShell、Pentagon、Gem、Sunny、VerySunny、Cookie4/6/7/9/12Sided、Ghostish、Clover4Leaf、Clover8Leaf、Burst、SoftBurst、Boom、SoftBoom、Flower、Puffy、PuffyDiamond、PixelCircle、PixelTriangle、Bun、Heart。
- 形状用途：头像、图片裁切、空状态、loading、hero 装饰；**不用于需预测边界的点击目标与表单控件**（据已知资料/实现指南，shape-morph 官方页未列）。
- 新圆角 token 已进入组件：medium FAB 用 20、large FAB 用 28、large button square 用 28。

### 2.4 海拔 / z / 触控 / 断点

- 海拔 0–5 = 0/1/3/6/8/12dp，沿用基础体系（nav bar / menu 2、dialog / FAB 3、modal sheet 1）；没有独立 z token。
- 触控 48×48dp、间距 8dp、状态层 40dp；hero 大按钮不改变触控规则。
- 断点 600 / 840 / 1200 / 1600dp，窗格 1 / 1–2 / 2 / 2 / 1–3；compact 边距 16、其余 24（详见基础档）。

## 3. 令牌架构

- **继承基础语义层**：reference 层仍是 5 组色调板 × 13 tone；`md.sys.color.*`（45 角色，HCT 生成，深浅 + 三档对比度）；Expressive 不新增颜色空间，用更鲜的 `SchemeExpressive` 变体（2025：手机 primary chroma 浅 48 / 深 36、secondary 24/16、tertiary 48、neutral 浅 18（黄相 6）/ 深 14、neutral-variant ≈ neutral×1.6–2.3、error 64），并在 Compose 提供 `expressiveLightColorScheme()`（及对应深色版本）。
- **Expressive 专属令牌族**：
  - 运动：`md.sys.motion.spring.{fast|default|slow}.{spatial|effects}`（damping / stiffness，见 §5）；旧 `duration` / `easing` 归为 legacy，仍用于转场与回退。
  - 字体：`md.sys.typescale.emphasized.<style>`（15 档 emphasized，尺寸/行高/字距不变，只改字重）。
  - 形状：新圆角 20/32/48；`MaterialShapes` 35 个 `RoundedPolygon`（实验 API）。
  - 组件：`md.comp.*` 扩展尺寸（Button XS–XL、IconButton XS–XL）、Group、LoadingIndicator、FloatingToolbar、SplitButton 等。
- **命名规则**：scheme 名不进 token 名（`spring.fast.spatial` 不写 expressive），由产品级 `MotionScheme` 决定；可在元素/屏幕级用 CompositionLocal 覆盖或整体换 standard。
- **运行时主题（Compose 1.5）**：`MaterialExpressiveTheme(colorScheme = expressiveLightColorScheme(), motionScheme = MotionScheme.expressive(), shapes, typography)`；`MaterialTheme.motionScheme` 暴露 `fastSpatialSpec()` / `defaultSpatialSpec()` / `slowSpatialSpec()` 与 `*EffectsSpec()`；自定义可返回 `spring(dampingRatio, stiffness)`；Flutter 质量取 1.0，故 damping 值 = ratio×2×√stiffness（如 0.9/700 ≈ 47.62）。
- **Web 现状**：官方无 Expressive 实现；m3 只给「spring → cubic-bezier + 时长」回退表（§5），CSS 尚无原生 `spring()`（CSSWG 2026-09 仍在讨论），需预采样为 `linear()` 或回退曲线。
- **字体**：默认仍是静态 Roboto；Roboto Flex 是可选可变字族（wght、wdth、GRAD、opsz 等轴；wdth 25–150、GRAD −200…+150，据已知资料）；Compose `TypefaceTokens.VariableBrand/VariablePlain = "Roboto Flex"`；Wear 文档把可变轴（字重/字宽）用于交互反馈。
- **HCT / OKLCH**：见基础档；Expressive 只是把 HCT 方案的彩度拉高，角色 tone 映射与对比度曲线不变。

## 4. 组件语法

- **状态层不变**：hover 8% / focus 10% / pressed 10% / dragged 16%，disabled 内容 38% / 容器 12%；状态层 40dp / 目标 48dp。Expressive 增加「形状」这一状态信号：pressed 变形、selected 变形，与填充、文字/图标共同编码。
- **变体轴**：size（XS–XL）、shape（round / square）、color style（filled / tonal / elevated / outlined / text）、state（rest / hover / focus / pressed / selected / disabled）、orientation（toolbar 横/纵）。
- **组语法**：standard group 的按压扩展与 overflow 是「协调式交互」；connected group 用 `ToggleButton` + `connectedLeading/Middle/TrailingButtonShapes()`，语义用 radio（单选）或 checkbox（多选），不要用于「没有一项可切换」的场景。
- **语法载体**：Compose 以参数 + slot + `shapes` 对象表达（`ButtonShapes`、`ToggleButtonShapes`）；Web 无官方 Expressive 语法可参照；若在原生 HTML 复刻，用属性/ARIA（`aria-pressed`、`role=radio`）+ 小段 JS 状态机，不要发明第二套状态属性。
- **表单**：text field 仍是 filled / outlined 56dp；2026 更新形状与颜色，新增 connected fields（把相关字段成组，减少嵌套边框）；错误用 error 角色 + 文本。
- **列表 / 菜单**：2026 官方刷新 lists & menus（expressive 版式与形状）；可选中列表项用 emphasized 字重或形状标记，不用颜色单独承载。
- **弹层**：dialog（280–560、radius 28、padding 24）与 modal sheet（level 1）沿用；loading indicator 用于「进行中」而非装饰，官方建议用于约 5 秒内的等待；超过 5 秒用进度指示，200ms 内不显示（200ms/5s 组合为社区整理，官方明示「typically under five seconds」）。
- **导航**：floating toolbar 可承担页面内导航与上下文动作，放不下进 overflow；可随滚动收起；flexible app bar 随滚动折叠；split button 尾部默认开 menu；Navigation 3 进 adaptive 库，大屏用 breakpoint 适配。
- **动效归属**：按钮/组/loading 的形状变化用 spatial spring；颜色/透明度/elevation 变化用 effects spring；shape morph 默认 expressive scheme，可切 standard。

## 5. 动效规律

### 5.1 弹簧参数（Compose 源码值）

| 速度 | Expressive spatial（damping / stiffness） | Standard spatial | Effects（两套 scheme 相同） |
| --- | --- | --- | --- |
| fast | 0.6 / 800 | 0.9 / 1400 | 1.0 / 3800 |
| default | 0.8 / 380 | 0.9 / 700 | 1.0 / 1600 |
| slow | 0.8 / 200 | 0.9 / 300 | 1.0 / 800 |

- 三属性：stiffness（越大越快收敛）、damping（1.0 无回弹）、initial velocity（带手势速度）；duration 不是 token 属性，由三者与速度涌现；token 值按设备（手表/手机/平板）适配但保持 fast < default < slow。
- 分工：**spatial** 管位置、旋转、尺寸、圆角（可过冲回落）；**effects** 管颜色、透明度与 elevation（绝不过冲，damping 恒 1.0）。
- 默认用 expressive；实用主义产品用 standard；产品通常只用一套，但可按元素/屏幕切换；不得把 spatial 弹簧套在 effects 上，不得对 <100ms 的微小交互用弹跳（据已知资料）。
- 可中断、可重定向、带速度接管——这是相对旧「时长 + 曲线」的核心收益。
- 速度选择：default 用于多数运动、bottom sheet、展开的 nav rail 等部分屏表面；fast 用于 switch / button 等小控件；slow 用于全屏切换与全屏内容刷新。
- 2026 方向：duration 按元素尺寸与距离跨布局自适应（官方 2026 wrapped，未给数值）。

### 5.2 Web / 非 Compose 回退（m3 官方表：cubic-bezier + 时长）

| Spring | cubic-bezier | 时长 |
| --- | --- | --- |
| Expressive fast spatial | 0.42, 1.67, 0.21, 0.90 | 350ms |
| Expressive default spatial | 0.38, 1.21, 0.22, 1.00 | 500ms |
| Expressive slow spatial | 0.39, 1.29, 0.35, 0.98 | 650ms |
| Expressive fast / default / slow effects | 0.31, 0.94, 0.34, 1.00 / 0.34, 0.80, 0.34, 1.00 / 0.34, 0.88, 0.34, 1.00 | 150 / 200 / 300ms |
| Standard fast / default / slow spatial | 0.27, 1.06, 0.18, 1.00（三者同曲线） | 350 / 500 / 750ms |
| Standard fast / default / slow effects | 同 Expressive effects | 150 / 200 / 300ms |

- 官方规则：能弹簧就弹簧；无手势、无中断的动画才用回退曲线；旧 duration / easing token 可忽略（仍服务转场）。

### 5.3 旧过渡令牌（仍用于转场）

- 时长 short1–4 50/100/150/200，medium1–4 250/300/350/400，long1–4 450/500/550/600，extra-long1–4 700–1000ms；easing emphasized (0.2,0,0,1)、emphasized-decelerate (0.05,0.7,0.1,1)、emphasized-accelerate (0.3,0,0.8,0.15)、standard (0.2,0,0,1) 等。
- 转场：container transform ≈300ms；shared axis 300ms 入 / 200ms 出；fade through 90ms 出 + 210ms 入（≈300ms）；fade 100–200ms（据已知资料）。

### 5.4 编排、可中断、reduced-motion

- 编排：形状先行、颜色/elevation 立即跟随、内容淡入稍后（社区总结的 hero 编排，官方未给 stagger 数值）；loading indicator 每形 650ms、7 形一轮 ≈4550ms、背景旋转 4666ms/360°、按弹簧 0.6/200 变形（Flutter 实现值，据已知资料）。
- 可中断：弹簧天然可中断/重定向；回退曲线只用于不会被中断的动画。
- **reduced-motion**：M3 Expressive 规范未定义 scheme 切换规则；工程须在 `prefers-reduced-motion: reduce` / Android「移除动画」下改 standard 或直接跳到终态/交叉淡入（不能只关 opacity 而保留形状抖动）。

## 6. 信息密度与排版策略

- Expressive 整体比基础 M3 更松、更大：默认按钮 40→中号 56、hero 96/136；app bar 112–152；toolbar 64；组高 40；chip 32；列表 56/72/88 与文本框 56 不变。
- 密度：沿用基础 M3 的 0…-3 档（每档 4dp、字号不变、目标不缩），无 Expressive 专属密度 token；Expressive 组件默认更松（按钮 M 56、app bar 112+），高密度场景应留在基础档或自建容器级密度。
- 对顺码：不采用 56/96/136 的默认按钮与 112+ app bar；只借 emphasized 字重、形状状态、组交互、1–2 个 hero moment，保持顺码 48dp 密度。
- **30 档字阶**：15 基础 + 15 emphasized，尺寸/行高/字距不变，只升字重：
  - Body / Display / Headline / Title Large：400 → 500；
  - Title Medium / Title Small：500 → 700；
  - Label 三档：500 → 700。
- Emphasized 用法：只用于「选中/激活/未读/主操作/编辑性标题」；不是组件默认；替换对应的基础 token；仅对已用 medium/bold 的文本使用；同屏保持一致性。
- 字族：Brand（Display / Headline / Title Large，偏表达）与 Plain（Body / Label，偏可读）可分别设置；默认 Roboto；Roboto Flex 可变轴可用于字重/字宽微调，但不属基础字阶；Wear 文档强调用可变字轴做交互反馈（动态字重/字宽）。
- CJK：Roboto Flex 仅约 900 字形（拉丁/希腊/西里尔），中文必须回退 Noto Sans CJK；emphasized 的 +100/+200 字重需用 CJK 的 500/700 对应并复核换行与等宽数字；正 tracking 对 CJK 需关闭。
- 数据展示：M3 无表格规范；顺码继续 `tabular-nums`、右对齐、料号等宽；强调字重不要把数字列撑宽（应为等宽字重一致或 `font-variant-numeric`）。
- 行宽 40–60 字符/行；CJK ≤40 字；12sp 最小字号。

## 7. 可访问性

- 官方：M3 Expressive 在 tap target 与对比度上「超过无障碍标准」；XS/S 按钮视觉 32/40dp 但目标 ≥48×48dp；目标间距 8dp；状态层 40dp。
- 对比度沿用 M3：正文 4.5:1、大字/图形 3:1；角色成对；三档用户对比度 standard / medium / high；动态取色与 Expressive 鲜色方案都必须过曲线。
- 不以颜色单独承载：形状变形、填充、图标、文字共同表达；pressed / selected 同时改形状与内容色。
- 形状（35 个）不得用于需预测边界的点击目标；hero 大按钮不改变目标尺寸。
- 字体缩放 200%：emphasized 加粗会改变换行，需在 200% 下回归；sp / rem；最小 12sp。
- 焦点/键盘/读屏：可见焦点（≥3:1）、逻辑顺序、dialog 焦点陷阱与归还、方向键 / Home / End、Esc、Enter / Space；图标按钮需可访问名（展开状态用 `stateDescription` 如 "Expanded/Collapsed"）。
- 动效：弹簧可中断但可能引发前庭不适；规范未给 reduced-motion；必须自建降级（standard 或静态），并避免只靠形变传达状态。
- 强制颜色 / 高对比：Web 端测试 `forced-colors: active` 与 `prefers-contrast: more`；色板用角色而非直接色值，保证系统强制配色下形状/文字仍可读。
- 研究证据：Expressive 对 45+ 与多样行动/视觉能力参与者更易用；但若移除动作文字标签（只留图标/形状）可用性下降——表达不替代标签。

## 8. 反模式

- 一屏/一产品塞满 hero moment（>1–2）；所有按钮都用 L/XL；所有组件都变形——层级崩溃。
- 把 35 形状用在点击目标、输入框、表格；用抽象形做按钮边框导致边界不可预测。
- 把 spatial 弹簧用于颜色/透明度（会看起来坏掉）；对 <100ms 交互用弹跳；同屏混用两套 scheme；把 effects 弹簧用于位置。
- 小形状用于关键动作（官方 Caution：显弱）；弱对比（官方 Caution：糊）；不分组（官方 Caution：糊）。
- 定制字体时改字号（官方：避免改 size，会影响组件渲染与回流）；把 emphasized 当默认正文；emphasized 用在常规 400 字重上。
- loading indicator 当装饰、不反映进行中进程；用它表示 >5s 的确定进度；200ms 内闪一下。
- standard group 换行成两行；connected group 用于「没有可切换项」的场景；组内项过宽/过窄。
- floating toolbar 跑出屏幕；不放 overflow；把 toolbar 当唯一导航而无等价路径。
- 忽略 XS/S 的 48dp 目标；用密度或小尺寸压目标；未做 200% 字体回归。
- Web 端假设官方 `<md-*>` 提供 Expressive（官方未实现）；依赖实验性 MaterialShapes 作为稳定 API。
- 无 reduced-motion 降级；只用形变/动效传达选中或错误。

## 9. 工程代价

- **平台现实**：M3 Expressive 只有 Compose 完整实现（1.5.0 稳定，2026-11-18；`MaterialShapes` / Morph 仍 experimental）；Android Views 维护模式（1.14.0 final）；Web 维护模式、M3 Expressive 未实现（2024-06 公告，`@material/web` 2.5.0，7.9 MB / 2169 文件，lit 依赖）；社区有 Lit/CSS 端口但非官方。
- **无需依赖即可复刻的子集**：弹簧（闭式阻尼谐振子约数十行 JS，或构建期采样为 CSS `linear()`）；回退曲线表（直接写 CSS cubic-bezier）；emphasized 字重（token 层）；连接组（2dp 间距 + 内角 + 选中 50% 圆角）；形状 morph（SVG path 插值，需顶点数对齐，35 形状需几何库——不建议在顺码做）。
- **高代价部分**：35 形状几何 + 任意两形 `Morph`（`androidx.graphics.shapes`，RoundedPolygon 构建昂贵；官方 loading indicator 源码用 LruCache 缓存 Morph）；材料形变在 WebView 上需 JS/SVG 或 Canvas，逐帧成本高；无官方 Web 组件意味着没有升级路径。
- **运行时成本**：CSS transform / opacity 弹簧动画与 `linear()` 在低端 WebView 可行；连续形状 morph（loading indicator）是持续重绘，避免在扫码主循环屏幕常驻；字体（Roboto Flex 可变字体）增加包体，需子集化；颜色/形状/elevation 用 CSS 变量，无 JS 成本。
- **API 稳定性**：1.5.0 前大量 `@ExperimentalMaterial3ExpressiveApi`；升级需改 import / 参数；基础 M3 的 `LocalMotionScheme` 已被移除（改 `MaterialTheme.motionScheme`）。

## 10. 审美取向与辨识度

- 标志母题：药丸↔圆角方形的按压形变（morph）、35 个有机形（Cookie / Clover / SoftBurst / Heart 等）、Emphasized 粗字重、弹性过冲、floating toolbar、split button、wavy / loading indicator、flexible app bar、96/136dp 巨型按钮。
- 字体：Roboto / Roboto Flex，标题更重、更编辑化；强调风格靠字重而不是新字号；可变轴可做动态字重/字宽反馈。
- 色彩哲学：比基础 M3 更鲜（primary 浅 48 / 深 36，tertiary 48，neutral 浅 18）；仍受 HCT tone 与三档对比度约束；dynamic color 与个性化并存。
- 与基础 M3 的辨识度差异：基础 M3 是「平静、系统、个人色」；Expressive 是「情绪、注意力、物理感」，并明确不是 M4；研究同时提醒熟悉度与平静偏好，因此它是产品级可选项而非强制默认。

## 11. 对顺码的可借鉴清单 Top 8

| # | 机制 / 取值 | 顺码用法设想 | 风险 |
| --- | --- | --- | --- |
| 1 | 双域弹簧参数：spatial 0.8/380（default）、0.6/800（fast）、0.8/200（slow）；effects 1.0/1600（default） | 只给「状态改变」用：校验通过/失败、面板开合；用 standard 0.9/700 或曲线兜底，避免弹跳 | 顺码是高频重复扫描，弹跳会拖慢节奏；工业场景应取 standard / productive 曲线，勿用 expressive fast 弹跳 |
| 2 | Standard button group：按下项 +15% 宽、邻项压缩、总宽固定、单行、overflow | 用于「模式切换/批量动作」这类低频组，按下有协调反馈，不增加控件数 | 宽度抖动会影响读数与定位；必须保持 48dp 目标；高频操作禁用 |
| 3 | Connected group：高 40、间距 2、内角 8→按下 4、选中内角 50%、单选 radio 语义 | 替换顺码分段控件/筛选组：选中变换圆角 + 填充 + 勾选图标三重编码 | 40dp < 顺码 48dp 基线，需外包 48dp 命中盒；语义不可用 role=button 替代 radio |
| 4 | Loading indicator：48/38dp、7 形、每形 650ms、约 5s 内使用、contained 版提供对比底 | 扫码校验/批量提交的未知等待（<5s）；contained 版在强光下更清晰 | 连续重绘耗电、分心；reduced-motion 要停；>5s 改确定进度；不要常驻 |
| 5 | Emphasized 字阶：尺寸不变，Body/Display/Headline 400→500，Title M/S 与 Label 500→700 | 只标当前扫描件、选中行、主操作文字；与基础字阶成对使用 | CJK 加粗会变宽/换行，等宽数字列会抖；需 200% 缩放与中英混排回归 |
| 6 | 形状即状态：pressed / selected 触发 shape morph，默认 expressive、可切 standard | 确认按钮按下从药丸→圆角方（12dp）+ 填充 + 文案变化，形成「按下去」的确认感 | 仅装饰会干扰；不能替代文字/图标；不可用于点击目标边界本身（会漂移） |
| 7 | Split button 56dp + floating toolbar 64dp + FAB menu（≤6） | 主操作 + 溢出菜单用 split 结构（批量配码/打印）；底部动作条用 64dp 容器 | 浮动工具条会遮挡 WebView 内容与安全区；顺码已有 dock，只借「主+溢出」结构 |
| 8 | Hero moment 预算 1–2 个/产品 + L/XL 尺寸 96/136 + 研究 4× 定位 | 只在「任务完成/提交成功」做一个大号确认时刻（96dp 按钮或大形变），其余界面保持安静 | 工业每日数百次重复会审美疲劳；45+ 用户偏好平静；必须可关动效、可跳过 hero |

## 2030–2040 演进预判

1. **「运动人格」产品级可配置**：scheme 不进 token 名、按产品切换 + Compose 自定义 `MotionScheme` + 2026 duration 随尺寸/距离自适应 + CSSWG `spring()` 推进 ⇒ 2030–2040 运动令牌变成 `{stiffness, damping, velocity, mass}` 的参数集，按品牌/设备/输入方式生成，而非固定时长表；reduced-motion 会成为用户级「运动强度」设置。依据：m3 motion how-it-works、Web 回退表、2026 更新。
2. **形状与可变字轴成为一等状态令牌**：35 形状 + Morph + 可变字体轴（wght / wdth / GRAD）+ emphasized 字阶 ⇒ 状态表达从「颜色切换」扩展到「连续形变/字重/字宽」，设计系统会提供形状插值 token 与可访问性护栏（形状不用于目标边界）。依据：MaterialShapes、graphics-shapes、m3 字体页、Wear 可变轴示例。
3. **「注意力预算」进入设计系统治理**：hero moment 1–2、官方 Caution 与 46 项研究（4× 定位 vs 熟悉度/平静偏好） ⇒ 未来规范/工具可能用 lint 限制每屏表达密度（hero 数、同时变形数、强调字重比例），从「风格指南」变成「注意力配额」。依据：官方 blog、design.google 研究、ACM 论文。
4. **动效可访问性标准化**：M3 目前缺 reduced-motion 规则，而弹簧与形变越来越强 ⇒ 2030–2040 很可能出现跨平台「运动敏感度」标准（系统级 motion intensity + 应用级 fallback），类似对比度三档已 token 化。依据：现状空白 + 三档对比度先例 + OS 无障碍要求。
5. **表达性语言跨平台化靠规范而非组件库**：2026 Compose-first、Views / Web 维护、M3 Expressive 不上 Web、社区 Lit / CSS 端口与参数化原型并存 ⇒ 以后设计系统交付「令牌规范 + 生成器 + 参考实现」三层；WebView / 零依赖端只取参数（弹簧、字重、圆角）自实现，平台差异扩大但规范统一。依据：2026 平台状态、material-web 维护公告、community ports、parametric prototyping。

## Sources

- https://m3.material.io/blog/building-with-m3-expressive
- https://m3.material.io/blog/m3-expressive-motion-theming
- https://m3.material.io/styles/motion/overview/how-it-works
- https://m3.material.io/styles/motion/overview/specs
- https://m3.material.io/styles/shape/shape-morph
- https://m3.material.io/styles/shape/shape-scale-tokens
- https://m3.material.io/styles/typography/type-scale-tokens
- https://m3.material.io/styles/typography/fonts
- https://m3.material.io/styles/color/roles
- https://m3.material.io/styles/elevation/tokens
- https://m3.material.io/foundations/interaction/states/state-layers
- https://m3.material.io/foundations/layout/breakpoints/overview
- https://m3.material.io/components/buttons/specs
- https://m3.material.io/components/dialogs/specs
- https://m3.material.io/components/navigation-bar/specs
- https://m3.material.io/blog/2026-wrapped
- https://m3.material.io/blog/compose-material-3-is-stable
- https://design.google/library/expressive-material-design-google-research
- https://dl.acm.org/doi/10.1145/3772318.3790373
- https://developer.android.com/design/ui/wear/guides/get-started/design-language
- https://developer.android.com/develop/ui/compose/components/button-group
- https://developer.android.com/develop/ui/compose/components/split-button
- https://developer.android.com/develop/ui/compose/components/floating-toolbar
- https://developer.android.com/develop/ui/compose/components/loading-indicator
- https://developer.android.com/jetpack/androidx/releases/compose-material3
- https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ExpressiveMotionTokens.kt
- https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/StandardMotionTokens.kt
- https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/TypeScaleTokens.kt
- https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ShapeTokens.kt
- https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/MaterialShapes.kt
- https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/StateLayerTokens.kt
- https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ButtonXLargeTokens.kt
- https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ButtonMediumTokens.kt
- https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ConnectedButtonGroupSmallTokens.kt
- https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/StandardButtonGroupSmallTokens.kt
- https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/LoadingIndicatorTokens.kt
- https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/FloatingToolbarTokens.kt
- https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/AppBarMediumFlexibleTokens.kt
- https://github.com/material-foundation/material-color-utilities/blob/main/typescript/dynamiccolor/dynamic_scheme.ts
- https://github.com/material-foundation/material-color-utilities/blob/main/typescript/dynamiccolor/color_spec_2025.ts
- https://github.com/material-components/material-web
- https://github.com/material-components/material-web/discussions/5642
- https://lists.w3.org/Archives/Public/public-css-archive/2026Sep/0312.html
- https://developer.android.com/jetpack/androidx/releases/graphics-shapes
