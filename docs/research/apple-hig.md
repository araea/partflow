# Apple HIG 调研档案（iOS 26/27 时代）

> 调研日期：2026-12-29 ｜ 样本：Apple Human Interface Guidelines、WWDC25/26、UIKit/SwiftUI 文档
> 版本坐标：iOS 26（2025-09）引入 Liquid Glass；iOS 27（2026-09）是当前最新基线，主题是「重新调校 + 把透明度交给用户」，不是第二次推翻重来。
> HIG 更新节奏：Layout 2026-09-09；Sheets 2026-03-24；Tab bars / Search fields / Scroll views 2026-06-08；Typography / Buttons 2025-12-16；Accessibility 2025-06-09。
> 口径提醒：Apple 不发布 spacing / radius / duration / z-index 的公开 token 表；本档案把「规范强制值」与「社区测量/推断」分开标注，不把后者写成 Apple 官方。

## 1. 设计哲学与定位

**一句话：** 内容优先，控件是浮在内容之上的「功能层」；用系统材质、动态字体与可预测手势，让同一套界面在手机、平板、桌面和空间计算里自动适配。

| 原则 | 含义 | 设计后果 |
| --- | --- | --- |
| 层级 Hierarchy（Deference） | 界面退后，内容向前；控件与内容必须一眼可分 | 控制层用 Liquid Glass 悬浮，内容层用普通材质；一屏只有 1–2 个 prominent 按钮 |
| 和谐一致 Harmony（Consistency） | 跨平台共享同一种语法：同心圆角、胶囊控件、SF 字体、系统组件 | 优先用系统组件；自定义控件也要与 bar 的圆角同心；同一动作在各平台保持熟悉形态 |
| 适配与可达 Adaptability（Accessibility） | 布局服从可用空间与用户能力，而不是设备型号 | 用 size class 而非断点；Dynamic Type 到 AX5；Reduce Motion / Reduce Transparency / Increase Contrast 都是一等状态 |

- Liquid Glass 被定义为 **functional layer**（导航、工具栏、tab bar、浮动控件），**不是** 内容层样式；内容层继续用 standard materials（ultraThin / thin / regular / thick）与 vibrancy。
- 2025 年后的 HIG 不再以「漂亮皮肤」为中心，而是把 **legibility（可读性）** 写成材质选择的第一约束：regular 用于绝大多数控件，clear 只用于媒体之上的悬浮控件，亮背景需加 35% 暗色压层。
- visionOS 把同一哲学延伸到空间：窗口/体积/沉浸空间三种容器，按「所需最低沉浸度」选择；眼睛看向目标、手势保持放松，所有内容留在视野内并避免边缘运动。
- 无障碍不是附录：HIG 把「支持至少 200% 文字放大」「为手势提供屏幕等价按钮」「不要依赖颜色」写进基础规则，Assistive Access 甚至要求把多步流程拆成每屏一个交互。

## 2. 度量体系

### 2.1 间距、网格与安全区

| 项目 | 取值 / 规则 | 性质 |
| --- | --- | --- |
| 基础单位 | pt（逻辑点）；4pt 子网格、8pt 主节律是社区约定，Apple 未发布 spacing ramp | 社区约定 |
| 布局边距 | compact width 16pt；regular width 20pt（UIKit `systemMinimumLayoutMargins` / layout margins guide） | 系统行为，非 HIG 表格 |
| iOS 27.1+ 变化 | `UIView` 默认 margins 变为 0（见 iOS 27.2 发行说明）；view controller 仍提供 system minimum margins；子视图需 `preservesSuperviewLayoutMargins = true` 继承；SwiftUI 用 `contentMargins` guide 读取而非写死 | 开发者文档 |
| 安全区 | 内容与背景可延伸至屏幕边缘，控件必须留在 safe area 内；不要写死 bar 高度（标准导航栏约 44pt，大标题另加一行；iOS 26 悬浮 tab bar 高约 62–64pt，为社区测量） | HIG Layout |
| 控件内边距 | 有边框控件周围约 12pt；无边框控件周围约 24pt；控件命中区不得小于 44×44pt | HIG Accessibility |
| tvOS 安全区 | 上下 60pt、左右 80pt | HIG Layout |
| visionOS 间距 | 常规按钮中心至少相距 60pt（约 16pt 以上间隙）；控件命中区 60×60pt | HIG Layout / Buttons |
| 网格 | 不规定列数；用 layout guides、readable content guide 限制行长；可读宽度约 672pt（社区常引 UIKit 默认值） | 系统 guide |
| 断点 | 不用 px 断点；用 horizontal/vertical size class 的 compact / regular 组合，按实际可用空间而非设备型号布局 | HIG Layout |
| 参考画布 | 390×844pt 起，检查到 440×956pt；大屏/横屏/分屏必须重新排布 | 第三方汇总，非 HIG |

### 2.2 目标尺寸与按钮高度

| 平台 | 默认控件尺寸 | 绝对最小尺寸 | 说明 |
| --- | --- | --- | --- |
| iOS / iPadOS | 44×44pt | 28×28pt | HIG 的 44pt 是推荐默认，28pt 是可访问性底线；按钮文字/图标可视觉更小，但命中区 ≥44pt |
| macOS | 28×28pt | 20×20pt | 不要把 44pt 照搬到桌面 |
| tvOS | 66×66pt | 56×56pt | 焦点态会放大元素，间距要留足 |
| visionOS | 60×60pt | 28×28pt | 眼睛+间接手势，中心间距 ≥60pt |
| watchOS | 44×44pt | 28×28pt | 一屏避免超过 2–3 个并排控件 |

- 按钮高度档（visionOS 表，常被当作通用尺度）：Mini 28 / Small 32 / Regular 44 / Large 52 / Extra large 64pt；iOS 主按钮以 44pt 为基准，全宽主按钮更易点。
- 视觉层级靠 **style（prominence）** 而不是尺寸：同组按钮应同高同尺寸，否则会被读成不一致。

### 2.3 圆角、z 与阴影

- Apple 没有公开 radius ramp。iOS 26 的核心几何是 **concentric（同心）圆角**：嵌套元素与父容器共享圆心，半径按「父半径 − 间距」递减；控件普遍采用 **capsule（胶囊）**，工具条内控件圆角与 bar 角同心。
- iOS 26 的 tab bar 是 **悬浮胶囊**：左右下约 21pt inset、高约 62–64pt 为社区测量值；Apple 只公开「inset floating capsule、可随滚动 minimize、搜索可作为尾部独立 tab」，不公布精确数。
- 没有公开 z-index token 阶梯。层级由系统语义决定：内容 < 悬浮控制层（tab/toolbar）< popover/menu/sheet < alert（模态最高）；系统组件自动管理，开发者不应硬编码 z。
- 阴影不承担主要分层：控制层靠材质/模糊/滚动边缘效果（scroll edge effect）与内容分离；`soft` 是轻模糊，`hard` 是更明确的边界，用于高可读性区域（如固定表头）；每个 view 只用一个，且只在浮动控件背后使用。
- Sheet 的 `large` detent 为全高，`medium` 约为全高一半；可自定义 detent，拖拽 grabber 或滚动扩展。

### 2.4 字阶表与按钮/控件尺度（默认 Large）

| Style | 字重 | 默认 字号/行高 | AX5 字号/行高 |
| --- | --- | --- | --- |
| Large Title | Regular（强调 Bold） | 34 / 41pt | 60 / 70pt |
| Title 1 | Regular（强调 Bold） | 28 / 34pt | 58 / 68pt |
| Title 2 | Regular（强调 Bold） | 22 / 28pt | 56 / 66pt |
| Title 3 | Regular（强调 Semibold） | 20 / 25pt | 55 / 65pt |
| Headline | Semibold | 17 / 22pt | 53 / 62pt |
| Body | Regular（强调 Semibold） | 17 / 22pt | 53 / 62pt |
| Callout | Regular | 16 / 21pt | 51 / 60pt |
| Subhead | Regular | 15 / 20pt | 49 / 58pt |
| Footnote | Regular | 13 / 18pt | 44 / 53pt |
| Caption 1 | Regular | 12 / 16pt | 43 / 51pt |
| Caption 2 | Regular | 11 / 13pt | 40 / 48pt |

- 最小默认/最小字号：iOS/iPadOS 17/11pt；macOS 13/10pt；tvOS 29/23pt；visionOS 17/12pt；watchOS 16/12pt。
- 导航大标题 34pt Regular，滚动后折叠为 17pt Semibold compact title；tab 标签约 10pt（约定，不是 HIG 字阶）。
- 毛玻璃的几何/材质尺寸：tab bar 的工作默认通常是 2–5 个目的地，官方硬规则是避免 overflow 的 More tab（可自定义 iPad tab bar 默认 ≤5 个）；segmented control iPhone ≤5 段、宽界面 5–7 段；toolbar 分组上限 3 组；alert 最多 3 个按钮。

## 3. 令牌架构

Apple 没有像 Fluent 那样公开可下载的 token JSON；它的「令牌」是 **语义角色 + 系统组件在运行时生成的变体**，以封闭的 SwiftUI/UIKit API 暴露。

| 层 | 角色 / 示例 | 机制 |
| --- | --- | --- |
| 色彩 | `label`、`secondaryLabel`、`tertiaryLabel`、`quaternaryLabel`；`fill` / `secondaryFill` / `tertiaryFill`；`separator`；`systemBackground` / `secondarySystemBackground` / `groupedBackground` | 每个角色自带 light / dark / increased contrast 变体；系统色随 appearance、vibrancy、Increase Contrast 自动调整；Accent Color 可被用户系统设置覆盖 |
| 材质 | Liquid Glass `regular` / `clear`；standard `ultraThin` / `thin` / `regular` / `thick` | `regular` = 模糊 + 亮度调整，适合有文字的控件；`clear` = 高透明，仅用于媒体之上；亮背景需 35% 暗色 dimming；glass 不可叠 glass |
| 活力 Vibrancy | labels 4 级；fills 3 级；separators 1 级 | 与材质配套的对比度层级；`quaternary` 不要放在 `thin` / `ultraThin` 上，对比不足 |
| 字体 | 11 个 text style；SF Pro 可变字体（连续 optical size，合并 Text/Display）；SF Symbols | 用 text style 而非固定字号；Dynamic Type 按 style 各自缩放；系统按字号动态插值 optical size 与 tracking，不要手动切 Text/Display |
| 动效 | `.smooth` / `.snappy` / `.bouncy`、`.spring(response:dampingFraction:)`、`.interactiveSpring(...)` | 没有公开 ms token；预设有物理参数，可被 Reduce Motion 降级；SwiftUI 默认 spring `response 0.5, dampingFraction 0.825` |
| 几何 | 44pt 命中区、16/20pt 边距、safe area、concentric radius | 以系统 guide/控件行为实现，不暴露为 CSS 式 token |
| 状态 | pressed / selected / disabled / focused | 由系统控件自动提供；自定义按钮必须实现 press state；没有 `colorPrimaryHover` 式命名表 |

- 工程映射建议：只借「语义角色 + 运行时变体」思想，在 Web 侧定义 `--sys-label`, `--sys-label-2`, `--sys-accent`, `--sys-material-regular`, `--sys-type-body`, `--sys-target-min: 44px`；不要把 Apple 的 `clear` 玻璃当作普通卡片背景。
- iOS 27 的新个人化参数：Settings → Appearance → Liquid Glass 连续滑块（ultra-clear ↔ fully tinted，默认在中点）；开启 Reduce Transparency 或 Increase Contrast 时滑块禁用并覆盖用户选择；Show Borders、Reduce Bright Effects 进一步改变材质表现。

## 4. 组件语法

### 4.1 状态与按钮

- 自定义按钮必须有 press state；否则像「没收到输入」。
- role：Normal / Primary / Cancel / Destructive。每视图 **1–2 个 prominent** 按钮为上限；primary 不适合作 destructive；primary 最好响应 Return 键。
- 同一组选项用相同尺寸，用 style 区分主次；不要用大小区分优先级。
- 文案用动词开头（"Add to Cart"），动词+宾语；长时间操作在按钮内显示 activity indicator，并把标签改为进行时（"Checking out…"）。
- iOS 27 的 Liquid Glass 按钮：默认单色 text/symbol 适应背景明暗；颜色只给真正需要强调的状态/主操作，且优先给背景而不是文字；同时给多个控件上色会破坏层级。

### 4.2 表单、列表与选择

- Text field：短输入用 text field，长文用 text view；占位文字不是标签，需持续可见的 label；iOS 尾部有 Clear 按钮；按内容长度决定宽度；多个字段垂直堆叠、宽度一致；按场景在 blur 或输入时校验；用 number formatter / 合适键盘类型。
- Segmented control：只表达紧密相关的互斥（或 macOS 多选）选项；段等宽；文字或图标二选一，不混用；iPhone ≤5 段；切换独立栏目用 tab bar 而不是 segmented control。
- List/table：优先文本行；行内容简洁；选中反馈按用途分为「持久高亮路径」或「短暂高亮 + checkmark」；分组样式用 header/footer 与额外间距；info button 只用于揭示信息，进入子页面用 disclosure indicator；trailing 已有控件时不要加 alphabet index。
- 选择后立即生效优先；复杂编辑流程在 iOS/iPadOS 先进入 edit mode。

### 4.3 弹层：Sheet 与 Alert

- 一次只显示一个 sheet；关闭后回到父视图，不要 sheet 叠 sheet；后一个 sheet 要等前一个关闭再出现。
- Sheet 头部：Cancel 在 leading，Done 在 trailing；不要同时出现 Cancel + Done + Back；需要的情况下提供非模态 sheet 承载持续辅助任务。
- 可调整高度的 sheet 提供 grabber（可点击循环 detent，VoiceOver 可调）；支持下滑关闭；有未保存改动时先确认。
- Alert：标题 + 可选说明 + **最多 3 个按钮**；只用于重要、不可撤销或需要决策的场景；不要用于可撤销的常见操作、纯信息或 App 启动；标题写清发生了什么，不要写 "Error"。

### 4.4 导航、Tab bar 与 Toolbar

- Tab bar 是导航不是动作入口；始终可见（模态覆盖除外）；不要隐藏/禁用某个 tab，空内容要解释原因；标签下方/旁边始终显示，单词优先；badge 只给关键信息。
- iOS tab bar 悬浮于内容底部、Liquid Glass 背景；带 accessory 时可随滚动 minimize，点 tab 或滚回顶部恢复；iPadOS 在顶部，可转 sidebar；搜索可作为尾部 tab。
- 避免 overflow 的 More tab；可自定义时默认 ≤5 个；iPad 更复杂信息架构考虑 sidebar。
- Toolbar：leading（返回/侧栏/标题/文档菜单）/ center（常用控件，可自定义）/ trailing（检查器、搜索、More、Done）；系统自动管理 overflow；按功能与频率分组，**最多 3 组**；Back/Close 用标准符号，文本标签与符号按钮之间留间隔。
- 搜索：边输入边搜；iOS 三种入口——tab、toolbar、inline；scope bar 默认宽范围再收窄；token 用于高频过滤条件。

### 4.5 visionOS 空间语法

- 容器：window（2D 工作）、volume（无边框 3D 内容）、immersive space（全沉浸）；按每个关键时刻选择最低沉浸度。
- 交互：优先间接手势（眼看+轻捏），直接手势只给近距离短时操作；控件 60pt，中心间距 60pt；toolbar ornament 放 app 专属控件而非补充内容。
- 深度：用深度表达层级（sheet 出现时父窗口后退）；不要给文字加深度；不要用过度 depth 动画；大对象移动时降低对比/半透明；避免 0.2Hz 左右的持续振荡。
- 移动大对象或重新定位时用 fade out → fade in，而不是旋转整个世界；把内容锚定在空间中，不要锚定在佩戴者头上。

## 5. 动效规律

- 目的性：反馈、方向、连续性；不为动效而动效；频繁操作不加装饰动画；不让用户等动画结束才能操作。
- Apple 不公布固定 duration 表；SwiftUI 的现代实现是 **物理弹簧预设**：

| 预设 / API | 行为参数 | 适用 |
| --- | --- | --- |
| `.smooth` | bounce 0，预定义 duration（社区等价约 response 0.5s, dampingFraction 1.0） | 安静、无回弹的位移/展开 |
| `.snappy` | bounce 0.15（社区等价 damping≈0.85, response≈0.5s） | 按钮/快捷反馈，轻快但不弹 |
| `.bouncy` | bounce 0.3（社区等价 damping≈0.7, response≈0.5s） | 奖励/趣味瞬间，高频工业界面慎用 |
| `.spring(response:dampingFraction:)` | 默认 response 0.5、dampingFraction 0.825 | 通用状态变化，保留速度连续性 |
| `.interactiveSpring(response:dampingFraction:blendDuration:)` | 默认 0.15 / 0.86 / 0.25 | 跟手拖拽、手势交互 |
| 推荐范围 | response 0.2–0.5；dampingFraction 0.7–1.0；不要 0 damping | 工程约束，避免过慢/过硬 |

- iOS 26 起 `withAnimation` 默认采用弹簧；同一属性上的连续动画会继承 velocity，可被打断/接续，避免「动画中不能点」。
- Liquid Glass 动效是 **kinetic** 的：按压/指针悬停时材质响应；`GlassEffectContainer(spacing:)` 控制多个玻璃形状何时融合；morph 默认用 matched geometry，距离远时用 `materialize`；这些 morph 必须在 Reduce Motion 下关闭。
- Reduce Motion 具体做法：收紧弹簧减少回弹；用 fade 替代 x/y/z 位移；不要动画 z 轴深度；不要做进入/离开 blur 的动画；自动/重复动画（缩放、周边运动）要减少；重要信息不能只靠动效传达。
- 触感（Haptics）：三族 `UIFeedbackGenerator`——Notification（结果）、Impact（物理隐喻）、Selection（值变化）；短促、离散、与视觉/声音同强度同锐度；可关闭；不要滥用，理想状态是「关闭后才发现少了什么」。自定义 Core Haptics 可用 transient / continuous + sharpness / intensity 组合。
- visionOS：优先静止参照系；避免周边视野中的运动；必要时降低亮度/对比度，避免大对象造成自身在动的错觉。

## 6. 信息密度与排版策略

### 6.1 Dynamic Type 缩放（不是线性乘数）

| 样式 | xSmall | Small | Medium | Large | xLarge | xxLarge | xxxLarge | AX1 | AX2 | AX3 | AX4 | AX5 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Large Title | 31 | 32 | 33 | **34** | 36 | 38 | 40 | 44 | 48 | 52 | 56 | 60 |
| Title 1 | 24 | 25 | 26 | **28** | 30 | 32 | 34 | 38 | 43 | 48 | 53 | 58 |
| Body | 14 | 15 | 16 | **17** | 19 | 21 | 23 | 28 | 33 | 40 | 47 | 53 |
| Subhead | 12 | 13 | 14 | **15** | 17 | 19 | 21 | 25 | 30 | 35 | 41 | 49 |
| Footnote | 11 | 12 | 12 | **13** | 15 | 17 | 19 | 23 | 27 | 31 | 37 | 44 |
| Caption 1 | 10 | 11 | 11 | **12** | 14 | 16 | 18 | 22 | 26 | 30 | 36 | 43 |

- Body 从 14 → 17 → 53pt（约 3.1×），Large Title 只从 34 → 60pt（约 1.8×）；大标题缩放系数更小，正文放大更激进；不能用单一 `zoom` 或统一比例替代。
- 行高来自字体度量：系统字阶约 1.18×–1.38×（Body 17/22≈1.29，Large Title 34/41≈1.21，Caption2 11/13≈1.18）；不要写死标签高度，否则放大后会裁切。
- 支持文字放大时布局要重排：相邻视图改纵向堆叠；行高随内容增长；单行变多行；避免截断正文。

### 6.2 中文、数字与行长

- 拉丁正文建议 35–50 字符/行；中文移动端常见 18–25 字/行（第三方中文排版资料，非 HIG 原文）；正文左对齐、避免两端对齐；长文避免全大写。
- iOS 中文回退到 PingFang SC（系统字体栈 `-apple-system, "PingFang SC"`）；CJK 行高通常需要比拉丁的 1.29 更宽，第三方 iOS 中文规范常用 1.5–1.7（正文 17/28≈1.65）；标题可用 1.4。PingFang 没有真正的 Bold 字重，Semibold 用作强调。
- 数字：SF Pro 默认比例数字；数字列/计时器/计数用 `UIFont.monospacedDigitSystemFont` 或 SwiftUI `.monospacedDigit()`（tabular figures），保留字体风格而只固定数字宽度；代码/ID 才用 SF Mono。等宽数字不等于等宽字符，9:59→10:00 仍需固定列宽或补零。
- SF Pro 光学尺寸：系统字体已改为可变字体，在 6–32pt+ 连续插值 optical size，把历史上的 SF Pro Text / Display 离散切分合并；HIG 明确「不需要再手动选 discrete optical size」，仅在不支持可变字体的设计工具里才按约 19/20pt 分界。官方 tracking（iOS/iPadOS/visionOS）：11pt +0.06、13pt −0.08、15pt −0.23、17pt −0.43、19pt −0.45、24pt +0.07pt，运行时自动调整，不要手动加字距。
- 文案句首大写（sentence case），避免长全大写；假设本地化膨胀 30–40%；动态字体下优先换行而非 `minimumScaleFactor` 缩字。

### 6.3 密度策略

- Apple 没有 Comfortable / Compact 密度模式；密度靠 **渐进披露 + 分组 + 大标题折叠 + 按需展开** 管理。
- 列表 plain 适合高密度连续数据，grouped/inset grouped 适合分组设置与表单；分组通过 header/footer 和间距，不靠卡片堆叠。
- 大标题滚动折叠为 inline compact title，把垂直空间还给内容；tab bar 可随滚动 minimize。
- 单屏视觉层级控制在：页面标题 → 分组/卡片 → 行；超过三层时用 disclosure / 新页面拆开。

## 7. 可访问性

| 维度 | Apple 规则 / 数值 | 工程含义 |
| --- | --- | --- |
| 对比度 | Accessibility Inspector 采用 WCAG AA：≤17pt 所有字重 ≥4.5:1；18pt 任意字重 ≥3:1；Bold 任意字号 ≥3:1；同时提到 APCA | 文字放大后阈值可降到 3:1，但工业强光下不要把它当目标；正文仍应 ≥7:1 |
| 文字放大 | 理想支持 ≥200%；Dynamic Type 原生可到 AX5（Body 53pt） | 布局需重排，不能裁切；支持 Bold Text 设置 |
| 目标尺寸 | 默认 44×44pt，绝对最小 28×28pt；visionOS 60×60pt | 命中区可大于视觉元素；相邻控件留 12/24pt 间距 |
| VoiceOver / 读屏 | 所有交互元素有 label；图标按钮必须有含义；读屏可调 sheet detent | 用原生 button/label；Web 侧 `aria-label`、`aria-expanded`、`aria-current` |
| 替代输入 | Voice Control、Full Keyboard Access、Switch Control、AssistiveTouch、Pointer Control；Siri/Shortcuts | 核心功能不能只靠手势；每个手势有可见按钮 |
| 减少动态 | Reduce Motion：减少自动/重复动画、收紧弹簧、用 fade 替代位移、避免 z 深度和 blur 动画 | CSS `prefers-reduced-motion: reduce`；不仅归零时长，优先改 fade |
| 降低透明度 | Reduce Transparency：材质变实色/近似实色；iOS 27 玻璃滑块被禁用并覆盖 | 自定义玻璃要读 `accessibilityReduceTransparency`；Web 用实色 fallback |
| 增强对比度 | Increase Contrast：颜色差异更明显；每个自定义颜色需 light/dark × 普通/增强 四套；Show Borders 加描边 | 不能只做两套主题；焦点/边框/禁用态都要复检 |
| 其他显示设置 | Bold Text、Button Shapes、Reduce Bright Effects（iOS 26.4+，媒体报道） | 需要 `prefers-contrast`、`prefers-color-scheme` 与实色模式 |
| 颜色以外 | 不能只靠颜色；给形状/图标/文字；测试色盲、P3 与 sRGB、True Tone | 状态用「文字 + 填充 + 标记 + 颜色」四重编码 |
| 认知 | 避免自动消失的限时 UI；用显式关闭；Assistive Access 下困难/不可恢复操作要确认两次；每屏一个交互 | 错误/成功提示不能只靠 3s toast；关键确认保留 |
| 视觉舒适 | 避免快速闪烁与周边运动；visionOS 控制亮度平衡 | 工业场景避免闪烁报警 |

- iOS 27 的透明度是用户偏好：滑块在 Reduce Transparency 或 Increase Contrast 开启时不可用/被覆盖；系统组件与 `.glassEffect()` 自动适配，自定义材质才需要手动读取环境值。
- visionOS 无障碍：Dwell Control、Head Pointer、Zoom；保持内容在视野内；避免快速位置切换；减少周边速度和强度；不要让内容锚定头部。

## 8. 反模式

- 把 Liquid Glass 用在内容层卡片、列表、表格；glass 叠 glass；clear 玻璃压在亮内容上不加 35% 压层；同时开太多玻璃容器导致渲染掉帧。
- 绕过系统设置，自定义 opacity 模拟玻璃，导致 Reduce Transparency / Increase Contrast 失效。
- 一个视图里 3 个以上 prominent 按钮；primary 按钮做删除；靠尺寸区分主次；自定义按钮没有 press state。
- Tab bar 隐藏、禁用、出现 More overflow；给 tab 只放图标不放标签；badge 滥用。
- Sheet 叠 sheet；Cancel/Done/Back 三个同现；用 alert 报告琐碎、可撤销或启动时的问题；alert 超过 3 个按钮。
- 正文小于 11pt；固定行高/标签高度；手动加 tracking；长文全大写、居中、两端对齐；用缩字适配而不是换行；把关键信息放 placeholder。
- 只用自定义多指手势；手势是唯一入口；自动消失的提示承载必须阅读的内容。
- 用重阴影堆层级；圆角不按同心关系；忽略 safe area；硬编码 bar 高度与尺寸。
- Reduce Motion 下仍做缩放、位移、z 轴深度或 blur 动画；在周边视野放高频运动；用无意义动画装饰高频操作。
- 用颜色单独表示状态；忽略 Increase Contrast 的第四套颜色；只测浅色或只测深色。

## 9. 工程代价（对 Web / 原生 JS 的可借鉴性）

- Apple HIG 是 **原生 API 规范**，不是 Web token 包。Liquid Glass 依赖实时 lensing、specular 高光、多点模糊与硬件合成；WebView 的 `backdrop-filter` 只能近似「静态半透明 + blur」，在 Android WebView 上代价高、效果弱，且无法自动响应 Reduce Transparency 的系统材质替换。
- 可低成本落地的部分：
  - safe area：`env(safe-area-inset-top/right/bottom/left)` + `viewport-fit=cover`；底部 dock 用 `max(12px, env(safe-area-inset-bottom))`。
  - Dynamic Type 的 Web 等价：`rem` + `clamp()` + 用户字号档位（1.0/1.25/1.5/2.0），每个 text style 独立上限；避免 `zoom`。Android WebView 没有 SF Pro/PingFang，栈用 `system-ui, "Noto Sans SC", sans-serif`。
  - 数字：`font-variant-numeric: tabular-nums`；等宽数字与等宽字体分开。
  - 对比度：把 HIG 的 ≤17pt 4.5:1 / ≥18pt 3:1 / bold 3:1 写进审计脚本，并另设强光模式更严阈值。
  - Reduce Motion：用 `@media (prefers-reduced-motion: reduce)` 改 fade，而不是只把 duration 设 0；再提供 app 内开关（WebView 的媒体查询不一定跟随 OEM 设置）。
  - 触感：WebView 无 `UIFeedbackGenerator`；需 Android bridge 调 `Vibrator`/`HapticFeedbackConstants`，并遵守系统触感设置；无 bridge 时用视觉/声音替代，不能把触感当唯一反馈。
  - Sheet 语法：原生 `<dialog>` + 手动 detent/backdrop；下滑关闭要与页面的横向分页手势做冲突仲裁（PartFlow 已有 `nav.js` 手势状态机）。
- 不建议照搬的部分：
  - 玻璃材质/scroll edge 模糊作为主视觉：强光车间、低端机、离线 WebView 上不如实色 + 1px 细线稳；如用，只做 1 层低透明度背景，不动画 blur，并提供实色 fallback。
  - 大标题 + 大留白 + 弹簧回弹：会降低单屏信息密度，与工业逐件扫码的高频操作冲突。
  - 系统暗色/高对比 API 的自动切换：WebView 需要自己实现 `prefers-contrast`、`forced-colors` 与 app 设置三套。
- 工程成本判断：借「语义角色 + 变体矩阵 + 目标下限 + 重排规则」成本低、收益高；复刻「材质/弹簧/触感」成本高且平台绑定，应只借机制（fallback、可中断、fade 替代）而不是视觉。

## 10. 审美取向与辨识度

- 关键词：**deference、clarity、depth**。界面像一块干净的玻璃台面：内容铺满、控件轻浮、层级靠材质和留白而不是粗边框。
- 识别性来自：SF Pro 的人本曲线与光学尺寸、大标题滚动折叠、胶囊/同心几何、悬浮 tab bar、sheet 的 grabber 与 detent、弹簧物理、三族触感、以及 Liquid Glass 的实时折射与边缘高光。
- 配色：系统 chrome 默认单色（随背景明暗反转），accent 只用于主操作/选中；材质无色、从背景取色；内容层用普通材质与 vibrancy，避免彩色 chrome 与彩色内容打架。
- 2026 的审美修正：iOS 27 把夸张折射调成更均匀的扩散、加深玻璃边缘并提亮 specular，给出连续透明度滑块；方向从「炫技的玻璃」回到「可读的玻璃」。
- 对顺码的启示：审美上可借「克制、层级清楚、内容优先、主操作唯一」；不要借「通透、留白、弹性、炫光」——工业工作台需要的是可信、密度、快和防错。

## 11. 对顺码的可借鉴清单 Top 8

1. **两层模型 + 滚动边缘效果（只借机制，不借玻璃）**：功能层/内容层分离；当列表滚到吸顶扫描条下时，用一层「自动/soft/hard」边缘处理（实色渐变或 1 层低模糊）保证控件可辨，不遮挡内容、不改成全屏半透明。用法：`scan-header` 吸顶时显示 8–12px 实色过渡带；风险：`backdrop-filter` 在低端 WebView 掉帧，强光下低对比模糊反而更糊，默认用实色。
2. **Dynamic Type 的非线性缩放表**：正文 14→17→53pt（3.1×），大标题 34→60pt（1.8×）；按文字角色分别设上限与重排规则，而不是全局 zoom。用法：设置里给「标准/大/特大/超大」四档，正文可到 2×，标题封顶 1.5×；风险：虚拟列表行高缓存要重算，CJK 行高比拉丁更大，需留 1.5–1.65 行高。
3. **对比度阈值 + 四套变体**：≤17pt ≥4.5:1、≥18pt 或 bold ≥3:1 作为最低线；每个颜色做 light/dark × 普通/增强对比四套；强光模式另加主正文 ≥7:1。用法：写入 `audit-contrast.py` 的额外断言；风险：增强对比下状态色更难区分，必须配图标/文字。
4. **Sheet 语法：medium（约半屏）+ large、grabber、下滑关闭、显式按钮、Cancel 左 / Done 右、一次一个**。用法：筛选/配码/设置统一用底部 sheet；常用操作停在 medium，内容多时拖到 large；风险：下滑关闭与 PartFlow 横向分页手势冲突，需要方向锁；未保存改动要先确认。
5. **按钮角色与「每屏 1–2 个 prominent」**：Normal / Primary / Cancel / Destructive；primary 不做破坏性动作；同组按钮同高同宽，用 style 区分主次；异步时按钮内显示进度并把文案改为进行时。用法：扫码确认页只有「确认本件」一个 primary，「跳过/撤销」用 outline/text；风险：48px 高度 + 强光下仍需保证主按钮与背景对比 ≥4.5:1；不要用按压缩放（误触）。
6. **Reduce Motion 的语义降级 + 触感三族**：减少位移/缩放/z 深度/blur 动画，改用 fade 或直接落位；触感分 Notification（成功/错误）、Impact（吸附/落位）、Selection（值变化），短促、与视觉同步、可关闭。用法：扫码成功 = 绿色填充 + 文字 + 短触感；失败 = 红色 + 文字 + 不同节奏触感；风险：WebView 触感依赖 Android bridge，工厂噪声下触感可能被忽略，必须保留视觉与声音/文字。
7. **Tab bar 规则：默认 2–5 个目的地、避免 More overflow、始终可见、不隐藏/禁用、标签常显、badge 仅关键信息**。用法：顺码四页正好在 2–5 内；保持四个等宽入口；某页无数据时解释原因而不是置灰；风险：底部悬浮玻璃不要照搬，强光/单手误触下用实色 dock + 48px 命中 + 清晰选中态；滚动 minimize 可借，但别让用户找不到导航。
8. **Toolbar 分组：leading / center / trailing 三段，最多 3 组，按功能/频率分组，系统式 overflow**。用法：扫描页把「返回/标题」放 leading，「当前任务/进度」放 center，「手电/相册/更多」放 trailing；风险：手机底部已有 dock，不要把 toolbar 和 dock 叠成两层；overflow 里的项目必须带文字标签，不能只放图标。

## 2030–2040 演进预判

1. **材质从「固定档位」变成「连续可调 + 运行时自适应」**。依据：iOS 27 已把 Clear/Tinted 二元开关换成连续滑块，并在 Reduce Transparency / Increase Contrast 时禁用；HIG 要求自定义玻璃读取系统无障碍环境。预判 2030 年代前半，设计 token 会出现「透明度/对比度偏好」这一维，材质由环境光、电量、无障碍设置和用户滑块共同决定，而不是设计师选定 regular/clear。
2. **动效 API 以物理参数与可中断性为中心，固定 ms 表退为兼容层**。依据：SwiftUI 从 duration 转向 `.smooth/.snappy/.bouncy` 与 response/dampingFraction，动画继承速度并可被连续手势打断；Reduce Motion 要求收紧弹簧、用 fade 替代位移。预判到 2035，动效规范会按「距离/速度/用户运动敏感度」参数化，组件默认内建 reduced-motion 分支，触感与动画同一时间轴编排。
3. **字体从「离散字阶 + 用户档位」走向「连续轴 + 按文字系统校准」**。依据：Dynamic Type 各样式独立非线性曲线（Body 14→53pt），SF Pro 已用可变字体的连续 optical size 取代 Text/Display 离散切分，Segoe UI Variable 已用 opsz 轴（8–36pt）自动调整。预判下一代系统会把用户字号做成连续轴，并给 CJK 单独的行高/标点度量；网页需要放弃固定 px 字阶，改用可变字体 + `rem`/`clamp`。
4. **空间与环境计算成为「第三层」界面**。依据：visionOS 已规定 60pt 控件、60pt 中心间距、间接手势、深度层级、避免周边运动与 0.2Hz 振荡；苹果把空间计算与手机/平板共享同一设计语言。预判工业场景会出现「手机 + 眼镜/HUD」双端：HUD 只显示当前一件的确认状态，深度/周边运动受严格限制，抬手/注视即确认，但不可替代显式防错确认。
5. **生成式/代理界面被纳入 HIG，但「确定性确认」反而更重**。依据：Apple 在 Assistive Access 要求不可恢复操作确认两次，HIG 对 alert 的使用极其克制；同时系统级 AI 能力在增加。预判 2030 年代设计系统会为 AI 建议增加 provenance（来源）、可编辑计划、撤销/审计与「人类确认」组件规范；在扫码防错这类高风险流程里，AI 只能做候选，主路径仍是可预测的四阶段确认。

## Sources

- Apple Human Interface Guidelines（总入口）: https://developer.apple.com/design/human-interface-guidelines/
- HIG Materials: https://developer.apple.com/design/human-interface-guidelines/materials
- HIG Typography: https://developer.apple.com/design/human-interface-guidelines/typography
- HIG Layout: https://developer.apple.com/design/human-interface-guidelines/layout
- HIG Accessibility: https://developer.apple.com/design/human-interface-guidelines/accessibility
- HIG Motion: https://developer.apple.com/design/human-interface-guidelines/motion
- HIG Color: https://developer.apple.com/design/human-interface-guidelines/color
- HIG Buttons: https://developer.apple.com/design/human-interface-guidelines/buttons
- HIG Sheets: https://developer.apple.com/design/human-interface-guidelines/sheets
- HIG Tab bars: https://developer.apple.com/design/human-interface-guidelines/tab-bars
- HIG Toolbars: https://developer.apple.com/design/human-interface-guidelines/toolbars
- HIG Scroll views: https://developer.apple.com/design/human-interface-guidelines/scroll-views
- HIG Lists and tables: https://developer.apple.com/design/human-interface-guidelines/lists-and-tables
- HIG Text fields: https://developer.apple.com/design/human-interface-guidelines/text-fields
- HIG Segmented controls: https://developer.apple.com/design/human-interface-guidelines/segmented-controls
- HIG Alerts: https://developer.apple.com/design/human-interface-guidelines/alerts
- HIG Search fields: https://developer.apple.com/design/human-interface-guidelines/search-fields
- HIG Playing haptics: https://developer.apple.com/design/human-interface-guidelines/playing-haptics
- HIG Designing for visionOS: https://developer.apple.com/design/human-interface-guidelines/designing-for-visionos
- HIG Spatial layout: https://developer.apple.com/design/human-interface-guidelines/spatial-layout
- Apple Newsroom（Liquid Glass 发布，2025-06）: https://www.apple.com/newsroom/2025/06/apple-introduces-a-delightful-and-elegant-new-software-design/
- WWDC25 “Meet Liquid Glass”: https://developer.apple.com/videos/play/wwdc2025/219/
- WWDC25 “Get to know the new design system”: https://developer.apple.com/videos/play/wwdc2025/356/
- UIKit `systemMinimumLayoutMargins`: https://developer.apple.com/documentation/uikit/uiviewcontroller/systemminimumlayoutmargins
- iOS & iPadOS 27.2 Release Notes（UIKit 默认 margins 变化）: https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27_2-release-notes
- Apple Developer Q&A: layout margins 16pt/20pt: https://developer.apple.com/news/?id=s8sl4tpa
- SwiftUI `monospacedDigit()`: https://developer.apple.com/documentation/swiftui/view/monospaceddigit()
- SwiftUI `Animation`: https://developer.apple.com/documentation/swiftui/animation
- SwiftUI `Animation.spring(response:dampingFraction:blendDuration:)`: https://developer.apple.com/documentation/swiftui/animation/spring(response:dampingfraction:blendduration:)
- MacRumors（2026-06-10）Liquid Glass in iOS 27: https://www.macrumors.com/2026/06/10/how-liquid-glass-is-changing-in-ios-27/
- MacRumors（iOS 27）Tone Down Liquid Glass Transparency: https://www.macrumors.com/how-to/ios-27-tone-down-liquid-glass-transparency/
