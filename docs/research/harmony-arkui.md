# HarmonyOS NEXT / ArkUI 设计规范调研档案

> 调研日期：2026-12-29。样本：华为开发者官网「设计-应用设计」文档中心的机器可读 `.md` 版本（索引 `docs-ux-design.txt`，update_time 2026-12-27），包括：设计理念、色彩、鸿蒙黑体、文本排版、圆角参数、间隔参数、布局基础、响应式布局方法、响应式应用架构、动效属性、动效设计原则、动效概述、手势动效、转场动效、深色模式、沉浸光感、HarmonyOS Symbol、手机、按钮、弹出框、底部页签、控件概览、手势、通用应用 UX 体验标准、UX 体验标准概述。
> 证据标记：**A**＝官方文档原文；**B**＝官方文档转述；**C**＝本档案推算/对照。

## 0. 速览卡

| 项 | 取值 |
| --- | --- |
| 设计理念 | One · Harmonious · Universe（万物归一 / 平衡共生 / 演化自如）〔A〕 |
| 单位 | 尺寸 `vp`（虚拟像素）、字体 `fp`（默认 1fp = 1vp，随用户字体缩放 × scale）〔A〕 |
| 网格 | 8vp 基本网格，小控件（图标）可对齐 4vp 子网格〔A〕 |
| 断点 / 栅格 | <600vp：4 列；600–840vp：8 列；≥840vp：12 列；分栏 ≥600vp，侧边 Tab/导航 ≥840vp〔A〕 |
| 屏幕边距（手机） | 左右 16vp、顶 36vp、底 28vp〔A〕 |
| 圆角常用五档 | 4（标签/角标）· 8（图片/图标/基础）· 16（卡片/通知）· 20（按钮/菜单/页签）· 32（半模态/弹出框）〔A〕 |
| 品牌色 | 浅 `#0A59F7` / 深 `#317AF7`；警示 `#E84026` / 二级警示 `#ED6F21` / 确认 `#64BB5C`〔A〕 |
| 字体 | HarmonyOS Sans（9 字重 Thin–Black + Condensed/Italic + 可变字体 VF）〔A〕 |
| 字阶（手机） | Display 56/48/38（Light）· Title 30/24/20（Bold）· Subtitle 18/16/14（Medium）· Body 16/14/12 · Caption 12/10（Medium）〔A〕 |
| 动效 | 标准 `cubic-bezier(0.40,0,0.20,1)`；减速 `cubic-bezier(0,0,0.40,1)`；时长 100–350ms；弹簧 stiffness 128 / damping 12 / mass 1 ≡ response 0.555 / dampingFraction 0.53〔A〕 |
| 触控目标 | 48×48vp 推荐、40×40vp 必须（手机/平板/折叠屏）；穿戴 46 推荐/40 必须〔A〕 |
| 对比度 | 正文 ≥4.5:1（深色 ≥5:1）、大字/图标 ≥3:1、控件背板与页 ≥2.2:1、相邻状态色 ΔEuv ≥20、文字上限 17.6:1〔A〕 |
| 图标 | HarmonyOS Symbol：24×24vp 标准网格，主体 22×22vp，描边 1.5vp，圆头，断口 1.3vp，外圆角 3vp / 内圆角 1.5vp〔A〕 |

## 1. 设计哲学与定位

**一句话**：为「万物互联的多设备」建立一套有物理感、可自适应、直觉化的界面秩序——One Harmonious Universe。

**三条原则**〔A，设计理念〕：

1. **One（以人为本）**：一切表现符合人的本质需求——文字清晰易读、图标精确、色彩协调、动效流畅；操作符合本能，让人无需思考。
2. **Harmonious（平衡共生）**：在物理世界寻找数字世界的映射，用光影、材质、圆角把真实世界的体验记忆转化为界面语言。
3. **Universe（演化自如）**：面向多设备，兼顾**一致性**（元素设计与交互方式一致，降低学习成本）与**差异性**（不同设备的屏幕、交互、场景差异化设计）——即「一次开发，多端部署」（一多）的设计侧表述。

## 2. 度量体系

### 2.1 单位、网格与布局原则〔A〕

- **vp**：随屏幕密度缩放的虚拟像素；**fp**：字体像素，`1 fp = 1 vp × 用户字体缩放系数`。
- **8vp 网格**：元素大小、位置、对齐基于 8vp；图标等小控件可对齐 4vp。
- **移动优先**：先保证最小屏幕的完整，再向大屏延展；不使用固定像素定义布局，用弹性布局 + 断点 + 媒体查询。
- **响应式布局 8 法**：自适应拉伸（左右/均分）、自适应缩放（等比/占比）、自适应延伸与隐藏、自适应折行、缩进布局（8/12 列栅格下用 6/8 列缩进）、挪移布局（宽高比 >200% 时上下→左右）、重复布局（放大 >150% 时横向并列）、分栏布局（≥600vp）。

### 2.2 断点与窗口栅格〔A，布局基础 + 响应式应用架构〕

| 窗口宽度 | 栅格 | 边距 margin | 沟槽 gutter | 典型应用架构 |
| --- | --- | --- | --- | --- |
| 0 ≤ w < 600vp | 4 列 | 16vp | 8vp（通用型）或 16vp（宽松型） | 单栏；底部页签 |
| 600 ≤ w < 840vp | 8 列 | 24vp | 12vp | 分栏（默认 4:6，可 5:5 / 6:4） |
| w ≥ 840vp | 12 列 | 32vp | 16vp 或 20vp | 侧边 Tab / 侧边导航栏（嵌入或悬浮） |

- 栅格最大使用宽度 2220vp，超出后内容区不再变宽、两侧留白。
- 断点以**应用窗口宽度**为准（分屏/多窗按分屏后的窗口宽度），并叠加宽高比（横向/纵向断点）与折叠屏状态（折叠方式、折痕位置、折叠/开合、悬停态）。
- 手机参考尺寸（vp）：Mate 60 374×826、Mate 60 Pro 388×836、Mate 70 374×826、Mate 80 366×809、Pura 70 372×818。

### 2.3 屏幕边缘间隔（多设备）〔A，间隔参数〕

| 设备 | 手机 | 折叠屏 | 平板 | 智慧屏 | 穿戴 | PC | 智能座舱 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 左右 margin | 16vp | 24vp | 32vp | 48vp | 26vp | 40vp | 48vp |
| 顶部 | 36vp | 36vp | 36vp | 27vp | 20vp | – | – |
| 底部 | 28vp | 28vp | 28vp | 27vp | 20vp | – | – |

### 2.4 间距令牌与常用值〔A〕

- 系统间隔 Token 全量（`Padding_level*`，数值递增偶数列）：0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 32, 34, 36, 38, 40, 42, 44, 46, 50, 52, 54, 56, 58, 60, 64, 66, 68, 70, 72。
- 泛手机常用：卡片之间 **12vp**；有明显边界的控件间 **16vp**；无明显边界的控件间 **8vp**；主次文本上下 **2vp**、左右 **8vp**。
- 规则：间距取 4vp/8vp 基数倍数；层级越高间距越大；同类元素间距一致；屏幕边缘间距固定。

### 2.5 圆角〔A，圆角参数 + 系统圆角 Token 全量〕

- **原则**：同层统一（同类型控件同圆角）；层级正相关（视觉/功能层级越高、圆角越大：半模态/弹窗 > 图片/标签/角标）。
- **常用五档**：4vp（标签、角标、小状态标识）→ 8vp（图片、图标、小容器、列表内模块）→ 16vp（通知卡片、普通卡片、内容容器）→ 20vp（按钮、菜单、选项卡、功能入口）→ 32vp（半模态、大型弹出框、顶层浮层）。
- **Token 全量**：`corner_radius_none` 0；level1…level13 = 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26；level16 = 32；level18 = 36。

### 2.6 字阶（fp；手机 / PC / 手表）〔A，文本排版〕

| 类别 | 层级 | 字重 | 手机 | PC | 手表 |
| --- | --- | --- | --- | --- | --- |
| 展示 Display | L / M / S | Light | 56 / 48 / 38 | 54 / 46 / 36 | 56 / 48 / 38 |
| 标题 Title | L / M / S | Bold | 30 / 24 / 20 | 28 / 22 / 18 | 30 / 24 / 20 |
| 副标题 Subtitle | L / M / S | Medium | 18 / 16 / 14 | 16 / 14 / 12 | 18 / 16 / 14 |
| 正文 Body | L / M / S | Medium / Regular / Regular | 16 / 14 / 12 | 14 / 14 / 14 | 16 / 14 / 12 |
| 说明 Caption | L / M / S | Medium | 12 / 10 / – | 12 / 9 / – | 12 / 10 / 8 |

### 2.7 目标尺寸、图标与符号〔A，UX 体验标准 + HarmonyOS Symbol〕

- 点击热区：手机/平板/折叠屏主要交互元素 **≥48×48vp（推荐），不得小于 40×40vp（必须）**；穿戴 46×46vp 推荐 / 40×40vp 必须；电脑键鼠 ≥5mm、触屏 ≥7mm；智慧屏 ≥4cm 推荐 / 2.5cm 必须。
- 最小字号：手机/折叠/平板 ≥12vp 推荐、不得小于 8vp；电脑 ≥14 / 10；智慧屏 ≥16 / 14（正文建议 22–26vp）；穿戴 ≥13 / 10。
- 最小图标：手机/折叠/平板 ≥12vp 推荐、≥8vp 必须；电脑 ≥14 / 10；智慧屏 ≥26 / 22；穿戴 ≥20 / 16。
- HarmonyOS Symbol：**24×24vp** 标准网格，主体保留在 **22×22vp** 蓝色安全区，可突破网格；描边 **1.5vp**、圆头端点、断口 **1.3vp**、外圆角 **3vp** / 内圆角 **1.5vp**；角标 8vp；斜切断口 45°、两边留白。Symbol 具备字体属性（随 fontSize/fontWeight 变化、与文本基线对齐），支持分层着色与 9 种动效策略（出现/消失/弹跳/缩放/替换/快速替换/脉冲/可变颜色/禁用，默认无）。
- 层级：UX 文档未公布统一阴影/z-index 令牌；深色模式明确以**明度**表达层级（深色下投影感知降低）。

## 3. 令牌架构〔A，色彩〕

自上而下三层：

```
控件 Token（控件私有参数，唯一、不可复用）
   e.g. comp_background_emphasize、comp_emphasize_secondary(20% brand)、comp_divider
        ▲ 引用
语义 Token（固定场景、不可随意改名）
   文本类 font_* / 图标类 icon_* / 组件类 comp_* / 交互事件类 interactive_*
        ▲ 引用
基础 Token（primary · on_primary · brand · container · background）
   基础色 × 透明度系数 → 映射出 12 个对比度色彩参数
```

- **基础 Token 语义**：`primary` 用于最上层文本/图标（低对比度可作二/三/四级文本）；`on_primary` 只用于强调色/图片之上的反色内容；`brand` 为系统主题色/高亮色（可定制，联动所有引用它的组件）；`container` 为组件容器色（普通按钮、搜索框背景等）。默认 `primary` 与 `container` 同色系（同级配色），可分别配置。
- **系统默认语义 Token（浅 / 深，ARGB）**：

| Token | 浅色 | 深色 |
| --- | --- | --- |
| brand | `#ff0a59f7` | `#ff317af7` |
| warning / alert / confirm | `#ffe84026` / `#ffed6f21` / `#ff64bb5c` | `#ffd94838` / `#ffdb6b42` / `#ff5ba854` |
| font_primary / secondary / tertiary / fourth | `#e5000000`(90%) / `#99000000`(60%) / `#66000000`(40%) / `#33000000`(20%) | `#e5ffffff` / `#99ffffff` / `#66ffffff` / `#33ffffff` |
| font_emphasize | brand | brand |
| background_primary / secondary / tertiary / fourth | `#ffffffff` / `#fff1f3f5` / `#ffe5e5ea` / `#ffd1d1d6` | `#ffe5e5e5` / `#ff191a1c` / `#ff202224` / `#ff2e3033` |
| background_emphasize | brand | brand |
| comp_background_primary | `#ffffffff` | `#ff202224` |
| comp_background_gray | `#fff1f3f5` | `#ffe5e5ea` |
| comp_background_secondary / tertiary | `#19000000`(10%) / `#0c000000`(5%) | `#19ffffff` / `#0cffffff` |
| comp_emphasize_secondary / tertiary | 20% brand / 10% brand | 20% brand / 10% brand |
| comp_divider | `#33000000`(20%) | `#33ffffff` |
| interactive_hover / pressed / click | `#0c000000`(5%) / `#19000000`(10%) / `#19000000` | `#0cffffff` / `#19ffffff` / `#19ffffff` |
| interactive_focus / active / select | brand / brand / 20% brand | brand / brand / 20% brand |

- **主题换肤**：基础色中 `primary`、`on_primary`、`brand`、`container` 均可单独定义；修改 `brand` 会联动所有引用 brand 的组件（「主题色影响系统默认组件」）。
- **深色模式**：同名 Token 换值；`background_primary` 与 `background_secondary` 在深色下**默认同为黑色**（文档原文，不区分界面色彩差异化）；从 `gray_02` 灰阶起，无论深色还是浅色都按显示层级逐级提高或降低灰阶对比度；界面背景色**不得为透明色**。

## 4. 组件语法

### 4.1 状态

- 交互事件色是独立 Token 组：`interactive_hover`（5%）、`interactive_pressed`（10%）、`interactive_click`（10%）、`interactive_focus`（brand）、`interactive_active`（brand）、`interactive_select`（20% brand）、`interactive_disable`。
- 按钮不可用态：**背板不变，仅文本不透明度降到 40%**〔A，按钮〕；按钮等待态（loading）用于替代闪现的加载弹窗。
- 页签未激活：降低透明度或置灰；激活：品牌高亮色 + 激活动效（Symbol 弹跳 BounceSymbolEffect）。

### 4.2 变体与尺寸

- **按钮**：重要程度 强调按钮 > 填充按钮 > 文字按钮；另有图标按钮（带容器/普通）、胶囊/圆形/弧形（仅圆表）。圆角 20vp（胶囊）；横屏/半模态内最大宽 **448vp**（半模态最大宽 480vp，两侧各留 16vp），双按钮并排间距 **12vp**，≥3 个按钮上下排列、间距 12vp；半模态与弹窗按钮跟随容器宽度。电脑端使用更小圆角与轻阴影区分焦点窗口。
- **弹出框**：标题区 + 内容区（必选）+ 按钮区；纯标题单/双行；按钮 ≤3 个左右布局、≥3 个改上下布局（由左→右改为从下→上）；宽度 = 屏幕/窗口宽 − 两侧 margin，**最大 400vp**；最大高度 = **0.9 ×（屏高 − 状态栏 − 导航栏）**；移动端用蒙层，电脑端用阴影/边框；文字左对齐/居中/换行对齐明确。
- **底部页签**：平铺式默认高 **48vp**、悬浮式默认高 **56vp**；图标默认 **24×24vp**；标签默认 **10vp**（横排布局放大到 12vp 以配图标）；3–5 个页签（推荐 4 个以下，可用 4+1 运营位）；悬浮容器为胶囊矩形容器，**高 56vp**，4 个页签最大宽 **328vp**、≥5 个最大宽 **360vp**；窗口 <600vp 时 3 个页签固定 248vp、2 个 168vp；≥600vp 时 3 个 272vp、2 个 184vp；渐变层高出内容顶边 16vp；支持跟手隐藏、动态反色。

### 4.3 表单 / 列表 / 弹层 / 导航

| 类别 | 机制 |
| --- | --- |
| 表单 | 输入类控件遵循容器色（`comp_background_*`）+ 交互事件色；最小热区 48vp；文字最小 12vp；聚焦用 `interactive_focus`（brand） |
| 列表 | 卡片间 12vp、控件间 8/16vp 规则；列表项热区 ≥48vp；底部安全区避让系统导航条（内容可滚到导航条下，底部留白避免遮挡） |
| 弹层 | 弹出框最大 400vp / 高 0.9；半模态最大 480vp；32vp 圆角；遮罩/阴影按设备；Android 式「返回」须可关闭且不拦截二次返回 |
| 导航 | 底部页签（48/56vp）→ ≥840vp 可切换为侧边 Tab 或侧边导航栏（默认嵌入、可收起/悬浮）；分栏 ≥600vp；系统返回手势为边缘内滑（普通屏幕），大屏用三指；**禁止二次返回手势挽留**（游戏首次可 Toast 提示） |

## 5. 动效规律

### 5.1 三属性（时长、曲线、帧率）〔A，动效属性〕

| 场景 | 时长 |
| --- | --- |
| 简单动画（仅颜色变化，如按压反馈） | 100ms |
| 小范围运动（开关图标） | 150ms |
| 局部范围（删除一条列表） | 200ms |
| 复杂动画（旋转） | 300ms |
| 全屏范围（打开图片） | 350ms |
| 设计原则给出的上限 | 长距离 ≤350ms、短距离 ≤250ms、短动画 ≤150ms |

- **曲线**：标准 `cubic-bezier(0.40, 0, 0.20, 1)`（图片缩放、Tab 切换、Switch；变体 `(0.20,0,0.10,1)` 与 `(0.33,0,0.67,1)`）；减速 `cubic-bezier(0, 0, 0.40, 1)`（弹框出现；变体 `(0,0,0.20,1)`、`(0,0,0,1)`）；加速曲线用于退场（窗口出场、卡片删除）；线性用于 loading。
- **弹性曲线（物理）**：`interpolatingSpring` 由 Stiffness / Damping / Mass / Velocity 决定（**Stiffness 128、Damping 12、Mass 1、Velocity 0** ≡ `springMotion` **Response 0.555、DampingFraction 0.53**）；`springMotion` / `responsiveSpringMotion` 由 Response / DampingFraction / overlapDuration 决定。支持**可打断且时长自动匹配**（继承上一段速度）、**继承速度**、**自然时长**；用于跟手运动（列表滚动、桌面翻页、手势上滑退出）与微动效；区分「继承手速（动能：抛滑）」与「不继承手速（势能：长按、拖拽松手、点击）」。
- **帧率**：交互类动效 60FPS 稳定（与屏幕刷新率一致）；纯动画早期 24FPS 可接受。
- **UX 体验标准（必须项）**：全屏页面转场时长下限——<8.5 英寸 ≥**200ms**、8.5–12 英寸 ≥**250ms**、>12 英寸 ≥**300ms**；相邻界面不得单帧直切；滑动需跟手、有边界反馈（过界弹性）、离手后减速；启动页有内容 ≤3s、空白启动页 ≤300ms〔A，UX 标准 2.1.5〕。

### 5.2 转场与手势〔A〕

- **一镜到底**：共享元素 / 共享容器（通过大小、高度、圆角补间）/ 共享动势（位移、缩放、旋转）；元素分四类：进场、出场、持续、静止；转场占系统动效 **60% 以上**。淡入淡出分单向与交叉两种。
- **手势**：点击在**按下那一刻即响应**（按下→抬起平均 100–130ms）；滑动分跟手 / 离手瞬间（继承手速）/ 离手后；翻页为限位属性（成功翻页 / 未成功回弹；可过界拖拽）；拖拽含显控比与阻尼（标题联动、卡片左右滑、下拉返回递进阻尼）。
- **reduced-motion**：本次抽样的 UX 标准只规定「动效无缺失、时长下限」，未见到 `prefers-reduced-motion` 等价条款或降动效开关〔A，抽样文档〕——与 HarmonyOS 的系统级动效能力形成对照，属于其规范中未公开的维度。

## 6. 信息密度与排版策略

- **字阶与字重体系**：展示 Light、标题 Bold、副标题 Medium、正文 L Medium / M·S Regular、说明 Medium——同一层级用字号 + 字重双编码；手机正文 16/14/12，PC 统一 14 起步。
- **HarmonyOS Sans**：无衬线；支持简繁中文及拉丁/希腊/西里尔/阿拉伯语系；9 档字重 Thin、UltraLight、Light、Regular、Medium、SemiBold、Bold、Heavy、Black；Condensed 与 Italic；**可变字体**（字重连续轴）；字形设计强调「屏幕可读 + 人文笔意」、增大字母开口、平衡中英宫格比例。
- **OpenType 特性**：`tnum`（等宽数字）、`pnum`（变宽数字）、`frac`（分数）、`sups/subs/sinf`（上下标）、`case`、`ordn`、`liga`、`fwid/hwid`（全宽/变宽字符）、`vert`（竖排）、`numr/dnom`——数字表格用 `tnum` 一键切换。
- **CJK 排版引擎规则**〔A，文本排版〕：行首标点缩进、行首标点禁则、行尾标点悬挂、标点符号连用处理、**中西文混排间空格**、行尾孤字控制、行长缩进、中文两端对齐、英文平衡排版；英文换行分两套场景——碎片化界面（弹窗、按钮、标语）**禁止音节换行**、左对齐自然断词；密集长文可按音节断词（行末/行首最小 3/2 字符、限制连续换行）。
- **系统大字体**：fp 随用户字体缩放；排版体验要求明确「支持系统大字体」。
- **深色模式对比度规则**〔A，深色模式〕：大字号（≥17fp 或 ≥15fp 粗体）/辅助文本/功能图标 ≥3:1；正文 浅色 >4.5:1、**深色 >5:1**；可点击控件背板与页面背景 ≥2.2:1；多彩状态相邻色 ΔEuv ≥20（色盲模拟后仍需 ≥20）；文字对比上限 17.6:1（>17.6 不合格）、小图片/图标背板 ≤15.7:1；深色下不用高饱和色，保持语义色相不变、只调明度。
- **密度策略**：不做全局 density 开关；密度由断点 + 栅格 + margin/gutter（16/24/32vp）+ 8/12/16vp 控件间距规则决定；卡片间 12vp、边界控件 16vp、无边界 8vp、主次文本 2vp/8vp。

## 7. 可访问性

- **硬性数值（UX 体验标准）**：点击热区 48vp 推荐 / 40vp 必须；字号 ≥12vp 推荐 / 8vp 必须；图标 ≥12vp / 8vp；图标或标题文字对比 ≥3:1、正文 ≥4.5:1（深色模式文档要求正文 >5:1）；控件背板与背景 ≥2.2:1；ΔEuv ≥20；对比上限 17.6:1。
- **交互方式包容**：避免多指手势；长按发现性差、常用功能不得用长按；「按下」不可容错（抬起前可滑出取消）；系统返回手势不可被二次挽留；核心功能放在单手可达区域（手机文档明确「考虑单手操作」）。
- **多设备适配**：安全区避让挖孔、底部导航条、折叠屏折痕与悬停态；不能为了避让挖孔造成不对称留白。
- **材质降级**：沉浸光感提供三档用户强度（强 / 均衡默认 / 弱）；「弱档」强调轻盈克制与高对比度，确保核心信息在任何背景下清晰；5 个材质等级（Ultra_Thin → Ultra_Thick）由系统按用户档位自动映射，业务无需分别适配。
- **不足**：本次抽样文档未见「减弱动效」等价设置；未给出键盘焦点环样式；对读屏（TalkBack/屏幕朗读）的文案规范未在样本中展开。

## 8. 反模式

- 用固定 px 定义布局/尺寸、不做断点与弹性伸缩；把手机的四列布局直接放大到平板。
- 在手机上使用两指以上多指手势；用长按承载常用功能；在设计上依赖「再滑一次退出」的二次返回挽留。
- 点击热区小于 40vp；正文小于 12vp；图标小于 12vp。
- 深色模式：背景用透明色；高饱和色大面积铺底；用投影表达层级（深色下投影几乎不可见，应改用明度）；文字对比超过 17.6:1 造成刺眼；深色下出现大片白色图片或黑/白跳转页面。
- 三类设备同一布局不做差异设计（违反 Universe 的差异性）；只用颜色表达状态（ΔEuv 与色盲模拟要求）。
- 弹窗不设最大宽/高（无节制放大）、按钮 ≥3 个仍强行横排。
- 把 32vp 圆角用在标签/小控件上；同层圆角不统一。

## 9. 工程代价（零依赖原生可借鉴性）

- **ArkUI（ArkTS）原生不可直接用**于 Android WebView；但这一套规范几乎全部由「数值 + 规则」构成，可直接转译为 CSS 变量：
  - `vp` ≈ CSS px（或 rem，根字号随系统字体缩放）；`fp` ≈ rem + 根字号缩放（Android WebView 的 `textZoom` 与 `rem` 可近似）。
  - 断点 600/840vp → `@media (min-width: 600px/840px)` 或容器查询；4/8/12 列 + margin/gutter → CSS Grid 三套模板。
  - 圆角 Token 全量 16 个值、间隔 Token 34 个值、字体 15 级 —— 直接写入 `spec.json` 即可，体量约 100 条。
  - 曲线直接写 `cubic-bezier()`；弹簧参数（stiffness 128 / damping 12 / mass 1）仅在需要手势物理时用 Web Animations API 或 JS 弹簧实现，顺码已明确不用弹簧，移植成本为零。
  - 沉浸光感（材质 5 档 + 模糊/折射）在 WebView 中只能部分实现（`backdrop-filter` 在低端机代价高），不建议移植；只用「光边 1px 内描边」的静态近似。
- **一多思想对顺码的价值**：顺码是手机单端 WebView + PWA（桌面浏览器可装），可采用 600vp 一个断点做「单栏 → 双栏（清单 + 详情）」；840vp 以上给 PWA 桌面加侧边导航，不需要重写组件。
- **代价提醒**：HarmonyOS 的语义 Token 名称（`font_primary`、`comp_background_secondary`）是 camel/snake 混排，与顺码 `--primary/--tonal` 风格不同；移植时只取数值与层级关系，不照抄命名。

## 10. 审美取向与辨识度

- **色彩母题**：宇宙蓝（#0A59F7）+ 雪域灰（带淡蓝相的灰），「苍穹与大地」；品牌色是唯一高亮色，functional 色（警示 #E84026 / 确认 #64BB5C）克制使用；大量 5%/10%/20% 的 brand alpha 层次。
- **形态母题**：大圆角（16/20/32vp）+ 8vp 网格 + 宽边距（16→32vp），从手机到平板比例线性放大；按钮/菜单/页签统一 20vp，弹层 32vp，形成「越靠前越圆」的层级感。
- **图标母题**：HarmonyOS Symbol 的 1.5vp 圆头描边、圆角 3vp 外角 / 1.5vp 内角、断口 1.3vp、45° 斜切——比线性图标更「软」，与 20vp 大圆角同构；Symbol 可随字重变化、可分层着色、可播 9 种动效。
- **动效母题**：「一镜到底」的连续性（共享元素/容器/动势）+ 手势的物理弹性（刚度/阻尼/速度继承）+ 按下即反馈；转场占比 60%+。
- **2026 新母题「沉浸光感」**：界面元素不再是实色填充或阴影层叠，而是「具备光学扩散与动态透光特性的数字介质」；5 个材质等级（Ultra_Thin 顶部悬浮 → Thin 底部悬浮 → Thick 任意弹层 → Ultra_Thick 半模态/弹窗）+ 3 档用户强度。
- **一句话**：有物理感的秩序——光（材质）、圆（形状）、连（转场）。

## 11. 对顺码的可借鉴清单 Top 6

| # | 机制 / 取值（出处） | 顺码用法设想 | 风险 / 约束 |
| --- | --- | --- | --- |
| 1 | **圆角五档 + 层级正相关**：4 / 8 / 16 / 20 / 32vp（标签→图片→卡片→按钮菜单→弹层），同层统一（§2.5） | 把顺码 `--radius-*` 从 0/4/6/8/12/20/999 重排为「标签 4 / 控件 6–8 / 卡片 12→16 / 底部弹层 20→32 / 胶囊 999」，并在 `components.md` 写明「同层统一」约束；`dialog.sheet` 圆角 20→24 或 32 作样张实测对比 | 顺码控件多为 48px 行内元素，套 20vp 会变药丸；仅容器与弹层升级；圆角变大后卡片内嵌元素需满足「外半径 − 间隙 = 内半径」 |
| 2 | **点击热区硬标准**：48×48vp 推荐、≥40×40vp 必须；热区可大于视觉尺寸（§2.7） | 保留顺码 48/44 底线；为 24px 图标按钮补 `::after` 扩热区到 48×48（不改变视觉）；在 `a11y.cjs` 增加「热区矩形 ≥44×44」断言覆盖分段控件与芯片 | 相邻小热区不得重叠（≥8vp 间隔）；iOS/Android 浏览器手势区（屏幕边缘）要与热区避让 |
| 3 | **600 / 840 断点 + 栅格表**：<600 4 列 margin16 gutter8；600–840 8 列 margin24 gutter12；≥840 12 列 margin32 gutter16；分栏 ≥600、侧边导航 ≥840（§2.2） | 顺码 PWA 宽屏帮助/设置页用 600px 做「单栏→双栏（清单+详情）」；840px 以上加侧边导航（Dock 横移为侧栏）；内容最大宽沿用 900px（介于 840–1200 之间） | 手机竖屏 360–412px 不受影响；横屏（高 <600 宽 >840）需按宽高比走「挪移布局」，不能直接切侧栏 |
| 4 | **对比度双向约束**：正文浅 ≥4.5:1 / 深 ≥5:1；控件背板与页 ≥2.2:1；相邻状态色 ΔEuv ≥20；文字对比上限 17.6:1（>17.6 不合格）；小图标背板 ≤15.7:1（§6、§7） | 在 `audit-contrast.py` 增补四条：深色正文 ≥5:1、`--primary` 等控件填充对 `--paper` ≥2.2:1、状态色两两 ΔEuv 近似（Lab 距离）≥20、禁止纯黑纯白对（上限 17.6:1）；顺码 7:1 主正文目标可保留但需 <17.6 | 现有 8 套色板中深色正文可能在 4.5–5:1 之间被新规打回，需重新生成而非手工改色；ΔEuv 需在 CI 里实现 Lab 转换 |
| 5 | **动效分层与「按下即反馈」**：颜色 100ms、小范围 150ms、局部 200ms、复杂 300ms、全屏 350ms；标准 `cubic-bezier(0.40,0,0.20,1)`、减速 `(0,0,0.40,1)`；转场下限 200ms（<8.5 英寸）；点击在按下瞬间（100–130ms 内抬起也）即响应（§5） | 顺码现有 90/150/240/280ms 的 productive 曲线可对齐为「按压 90–100ms、状态 150ms、几何 240ms、sheet 280ms、全屏页切换 ≥200ms」；`press` 态在 `pointerdown` 立即上色（不等 `click`）；不引入弹簧 | 顺码现行「页面滑动 1:1 跟手、松手直接落位」与鸿蒙「离手继承速度 + 弹簧」冲突——保持无惯性；按下即反馈需防误触回滚（`pointercancel` 复原） |
| 6 | **底部页签规格**：平铺 48vp / 悬浮 56vp；图标 24vp；标签 10vp（横排 12vp）；3–5 项；胶囊容器高 56vp、4 项最大宽 328vp / ≥5 项 360vp；选中弹跳 Symbol；点当前页签回顶（§4.2） | 顺码 Dock 4 项、按钮 56px 正好对应「悬浮 56vp」；可借「点当前页签 → 回到顶部」这一等价行为；选中态用图标轻微弹跳（≤4vp 位移）替代整块缩放 | 顺码刚删除弹簧/惯性；图标弹跳与「动效不抢注意力」冲突，建议只做 150ms 颜色/指示器位移，不做弹跳；328/360vp 最大宽约束可作为 4 项 Dock 胶囊宽度上限参考 |

## 12. 2030–2040 演进预判

1. **「光感材质」成为系统级令牌维度**：2026 年的沉浸光感已给出 5 档材质（Ultra_Thin→Ultra_Thick）× 3 档用户强度，并被用于顶部/底部悬浮、弹层、半模态；到 2030 设计系统会把 blur、折射、透光、光边、厚度写成一等令牌，并强制「高对比弱档」降级。依据：沉浸光感文档（2026）；深色模式 17.6:1 上限与弱档高对比说明。
2. **「一镜到底」与可打断物理动效成为默认导航语法**：共享元素/共享容器/共享动势 + 弹簧三参数（response / dampingFraction / overlapDuration）+ 速度继承，配合转场占 60% 以上的现状；贝塞尔只保留给非跟手的进场/退场。依据：转场动效、手势动效、动效属性文档。
3. **容器/窗口形态感知取代固定断点**：横向断点 + 宽高比 + 折叠屏状态（折痕、悬停）+ 分屏窗口宽度共同决定布局；「一多」成为 SDK 默认而非最佳实践。依据：布局基础、响应式应用架构、折叠屏设计原则文档。
4. **CJK 排版规则下沉为引擎默认**：行首禁则/标点悬挂/中西文混排空格/音节换行/两端对齐与 `tnum` 等 OpenType 特性，会随 HarmonyOS Sans VF 成为文本组件默认能力，而非设计师手工调。依据：文本排版文档、鸿蒙黑体文档。
5. **可访问性从检查项变为运行时守护**：48vp 热区、暗色正文 ≥5:1、ΔEuv ≥20、fp 字体缩放、单手可达区域会被系统在安装/运行时校验（UX 体验标准的「必须/推荐/强烈推荐」分级已是雏形）。依据：通用应用 UX 体验标准（2.1.3.3、2.1.4.1、2.1.4.2、2.1.5.2 等条目）。

## Sources

- HarmonyOS Design 官网：https://developer.huawei.com/consumer/cn/design/
- UX 设计文档索引（机器可读）：https://developer.huawei.com/consumer/cn/llms/docs-ux-design.txt
- 设计理念：https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/design-concepts-0000001795698445.md
- 色彩：https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/color-0000001776857164.md
- 鸿蒙黑体（HarmonyOS Sans）：https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/font-0000001828772001.md
- 文本排版：https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/typography-0000002622688363.md
- 圆角参数：https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/corner-radius-parameter-0000002556468705.md
- 间隔参数：https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/interval-parameter-0000002562577161.md
- 布局基础：https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/design-layout-basics-0000001795579413.md
- 响应式布局方法：https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/design-responsive-layout-method-0000001795698449.md
- 响应式应用架构：https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/design-responsive-layout-structure-0000001748539684.md
- 动效属性：https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/animation-attributes-0000001797117229.md
- 动效设计原则：https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/animation-design-principles-0000001750237392.md
- 动效概述（引力动效体系）：https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/design-animation-overview-0000001750985338.md
- 手势动效：https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/gesture-animation-0000001797038213.md
- 转场动效：https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/transition-animation-0000001750078488.md
- 深色模式：https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/dark-mode-0000001823255497.md
- 沉浸光感：https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/immersivelight-0000002612101053.md
- HarmonyOS Symbol：https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/system-icons-0000001929854962.md
- 手机：https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/phone-0000001776694632.md
- 按钮：https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/button-0000001929683228.md
- 弹出框：https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/dialog-0000001957012569.md
- 底部页签：https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/bottomtab-0000001956787789.md
- 手势（触屏）：https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/hmi-touchscreen-0000001928273206.md
- 通用应用 UX 体验标准：https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/ux-guidelines-general-0000001760708152.md
- UX 体验标准概述：https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/ux-guidelines-overview-0000001760867048.md
