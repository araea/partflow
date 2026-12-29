# 空间与微屏：visionOS 26 / Android XR / Wear OS 6 / 智能眼镜 HUD

> 档案 04/08 · 调研日期 2026-12-29 · 支柱：深度层级、凝视/手势、Glanceable、圆屏与反色、强光/戴手套/单手
> 方法：WWDC25 官方 session、Android Developers 博客与设计文档、Meta 官方发布、Samsung Design 官方文章；第三方拆解标注「二手」。
> 目的不是做 XR，而是把「环境受限界面」的约束提炼成手机工业扫码可用的数值规则。

## 0. 结论（先看这 6 条）

1. **空间界面的核心不是 3D，而是「注意力在焦点与周边之间流动」**：visionOS 的眼动 hover 在进程外完成，应用只拿到「标准/悬停」两态、拿不到凝视坐标；Android XR 明确「凝视=瞄准、手势=导航、语音=命令」；Wear OS 与眼镜 HUD 都是「一眼即读，读完即走」。
2. **目标尺寸有三级**：眼镜/空间最小 60pt（≈2.5° ≈ 1m 处 4.4cm）、手机触控 44–48px、戴手套 ≥10mm 接触面（3mm 目标手套错误率 76–78%）。
3. **深度是层级，不是装饰**：visionOS 建议交互元素保持同一深度、文字保持平面、深度线索必须一致；对手机的映射是「最多 3 层 tone 层级，不用阴影堆叠」。
4. **微屏的硬约束**：Wear OS 圆屏内容区 ≥192dp、AOD 亮像素 ≤15%、App 背景必须黑、圆屏比同尺寸方屏少约 22% 面积；眼镜 HUD 单目 600×600、20° FOV、30–5,000 nits、**刻意不做常亮**。
5. **强光不是「调亮」而是「对比结构」**：HUD 峰值 5,000 nits、工业屏 1,000 nits 起步；太阳下要求等效对比度 ≥3；手机在 3–10 万 lux 环境靠高对比 + 粗笔画 + 实色，不靠阴影、发丝线、半透明。
6. **手套与单手是同一件事**：减少精度要求。手套把命中面放到 56–64px、间距 8–12px、禁止拖拽微调；单手把主操作放到屏幕下 60%、拇指弧内，顶部只放状态。

## 1. visionOS 26（2025）——空间深度、材质与 hover

### 1.1 官方机制与数值

| 机制 | 事实 | 可迁移到手机工业场景 |
| --- | --- | --- |
| 悬停目标 | 每个交互元素至少 **60pt 总空间**（视觉可以更小）；60pt ≈ **2.5° 视角** ≈ **1m 处 4.4cm**（WWDC25-303） | 换算成手机：48px 触控盒是底线；戴手套 56–64px 相当于「放大后的 60pt 逻辑」 |
| 眼动隐私 | hover 效果 **在应用进程外**运行；应用只定义 standard/hovered 两态，**拿不到凝视位置**（WWDC25-303） | 手机端：不要做「视线/注意力追踪」类暗模式；状态一律显式 |
| Hover 效果类型 | Instant / Delayed / Ramp 三类；建议保留锚定静态元素、从可见元素开始（**不做不可见热区**）、效果要小、**避免给大视图和高频控件（工具栏、表格单元）做自定义效果**，用标准 highlight | 高频列表行不做花哨按压/悬停；hover 只作预览，必须可逆 |
| 深度舒适 | 交互内容保持同一深度；文字保持平面；深度线索（大小/模糊/遮挡/阴影）必须一致；默认放在 1–2m 外，不近于 0.5m，不在身后；眼睛向下、左右看舒适，向上/斜向只作短暂注视（WWDC25 + 二手规则表） | 映射为「最多 3 层：底、任务卡、弹层」；同一层内不混用阴影与描边两套深度语言 |
| 材质（widgets） | visionOS 26 部件两种材质：**paper**（静态内容，随环境光变暗、融入房间）与 **glass**（动态内容，保持可读）；两种呈现：inset / elevated；尺寸与宽高比固定 | 顺码只取一条：**静态信息随环境变暗、动态/异常信息保持高对比**（如普通行降对比、异常行升对比） |
| 持久锚定 | 部件可固定在真实墙面/桌面，跨会话、重启后保持位置；只吸附真实表面；渲染在虚拟内容之后 | 「空间记忆」→ 手机的「位置记忆」：主操作、进度、状态永远在固定槽位，不随内容跳动 |
| 距离感知 | 同一部件随观看距离改变外观与布局：远看只给一个天气符号，近看给完整周预报 | 手机的「距离」= 设备距离/是否戴手套/单手/双手；用容器查询或模式切换改密度，而非改字号 |
| 其他 2025 API | Dynamic Bounds（内容可越出窗口边界）、`depthAlignment.front`、`rotation3DLayout`、`SpatialContainer`、`spatialOverlay`、Object Manipulation API、瞬态 UI 可显示在空间容器内/上方 | 不迁移；只取「瞬态 UI 要保证关键元素仍可见」 |
| 二手细节 | 悬停缩放约 5%；reveal ≈0.8s 进 / 0.2s 出；列表行 4pt 内边距防 hover 重叠；标准按钮 44pt + ≥8pt 间距；堆叠按钮 ≥16pt 间距 | 手机按压反馈 90ms、无缩放（防扫码误触）；行内按钮间距 ≥8px |

### 1.2 visionOS 26 的「可读性」代价

- 玻璃材质永不实心；文字要在复杂背景上可读 → 加重字重、加深遮罩；Increase Contrast 时系统加描边。
- 「深度不是装饰」：频繁的焦点深度变化导致眼疲劳；深度层级使用要少。
- 顺码手记：**在强光手机屏上，半透明表面的对比度会被环境反射吞掉**；因此手机版不做玻璃/半透明，只做「静态降调、动态高对比」的内容分层。

## 2. Android XR（2025–2026）——空间模式与多模态

| 项 | 事实 | 对顺码的启示 |
| --- | --- | --- |
| 两种模式 | **Home Space**：多任务 2D 窗口并排；**Full Space**：空间 UI 与虚拟环境（Android Developers, 2025-10-22） | 「模式决定密度」：任务模式（Full）专注、单任务；Home 模式可并排但更松 |
| Jetpack XR 组件 | `Subspace`、`SpatialPanel`、`SpatialRow/SpatialColumn`、`SubspaceModifier`、`Orbiter`（附着在面板上的上下文控件） | 对应手机：`Orbiter` = 上下文动作条，永远贴着对象而不是固定工具栏 |
| 设计原则（第三方转述 Google 文档） | 利用空间自由、聚焦关键时刻、舒适优先于复杂、沿用熟悉模式（adesso, 2025-11） | 「沿用熟悉模式」：顺码 3.0 不发明新手势，先复用扫码/按钮/下拉 |
| Samsung One UI XR | **Effortless Entry**（极简视觉、无面板起始页）、**多模态 + 对话式**（凝视=瞄准、手势=导航、语音=命令，Gemini 驱动）、三级沉浸：**Home Space → Full Space → Immersive Mode**；窗口可自由摆放、缩放、自动对齐（Samsung Design, 2025-10-22） | 三级沉浸→顺码的「三层注意力」：背景列表（Home）→ 当前任务卡（Full）→ 模态确认（Immersive，极少用） |
| 语音/手势的边界 | 凝视只用于「瞄准」（不用于「确认」）；语音承担命令；手势承担导航 | 确认必须显式（点击/扫码/按键）；凝视/悬停/语音只作候选与预选 |

## 3. Wear OS 5–6 / Material 3 Expressive on Wear（2025）

### 3.1 圆屏与 M3 Expressive（Wear OS 6，Android 16 底座）

| 特性 | 事实 | 数值/机制 |
| --- | --- | --- |
| 圆屏优先 | 从零为圆屏设计；**EdgeButton** 下缘随圆屏弯曲，4 种标准尺寸 | 屏幕角落信息价值低：手机横屏/大屏取同一原则 |
| 磁贴 | 3 槽 `PrimaryLayout`，一眼可读 | 一屏 3 个信息单元上限 |
| 列表 | `TransformingLazyColumn`：滚动时内容沿屏幕边缘变换；`ScrollIndicator` 默认显示 | 滚动位置始终可见（顺码：等宽 `cursor/total`） |
| 字体与颜色 | 可变字体 **Roboto Flex** 取代 Roboto；动态取色自表盘并向全系统扩散；增加 tertiary 强调色 | 可变字重可做「强光模式加粗」 |
| 动效 | 弹簧 + 形状形变（按键按下放大「5」） | 顺码反其道：**按压不缩放**（防误触），只变色 |
| 表盘 | Watch Face Format v4：AOD↔交互的动画过渡、照片表盘、文字自适应；Watch Face Push API 恢复第三方表盘 | — |

### 3.2 微屏与 AOD 的硬数字（Wear OS 质量指南 / Always-on 文档）

| 项 | 规则 | 来源 |
| --- | --- | --- |
| AOD 亮像素 | **≤15% 像素点亮**（≥85% 黑） | Always-on 文档、WO-P7 |
| App/磁贴背景 | 必须黑色（WO-V13） | 质量指南 |
| 内容区 | 必须适配实际显示区、不截断不重叠、**≥192dp 圆形可视区**（WO-V16） | 质量指南 |
| 圆屏面积损失 | 同尺寸圆屏比方屏少约 **22%** 可用面积 | Wear 设计文档（二手转引） |
| 环境模式更新 | 约 **1 次/分钟**；Wear OS 6+ targetSdk 36 的应用默认 always-on，变暗但继续运行 | Always-on 文档 |
| 环境模式画法 | 图标/按钮用**描边**不用实心填充；不用大面积色块/品牌图；实时数值换静态占位 `--`；交互/环境两态元素位置一致 | Always-on 文档 |
| 旧版限制（参考） | 环境模式≤5% 彩色像素、仅黑白灰、无秒针、低色深关抗锯齿 | 旧 Wear 文档 |
| 时间检查频次 | 用户每天看表约 **150 次** → 时间永远第一 | 表盘指南 |
| 其他质量项 | 启动图 48×48dp 图标 + 黑底（WO-V15）；商店图标圆形表盘（WO-G4，2026-07-15 起） | 质量指南 |

### 3.3 从 Wear OS 抽出的「微屏 7 律」

1. **黑底省电**：深色底 + 亮像素 ≤15%（AOD）→ 顺码暗色主题不追求纯黑 OLED 省电，但暗色下避免大面积亮色块。
2. **描边优于填充**：弱光/省电模式下状态图标用描边 + 文字，仍可读。
3. **占位保真**：环境模式把实时数字换 `--`，位置不变 → 顺码加载态用**等宽占位**，不抖动。
4. **一屏三块**：3 槽磁贴是上限 → 顺码每屏最多 3 个信息层级。
5. **滚动指示常显**：`ScrollIndicator` 默认 → 顺码始终显示 `cursor/total`。
6. **圆屏保守**：内接正方形只有直径的 **70.7%** → 圆屏/异形屏只在内接方形放关键内容。
7. **可变字重**：强光/粗手套下加粗而不加大字号，避免布局重排。

## 4. 智能眼镜 HUD：Meta Ray-Ban Display + Neural Band（2025-09）

| 项 | 事实（官方/二手） | 对顺码的启示 |
| --- | --- | --- |
| 显示 | 右镜片单目 **600×600 全彩**；**20° FOV**；**42 px/度**；显示 90Hz、内容刷新 30Hz；**30–5,000 nits**；光泄漏约 2%；位置偏侧不挡视线；**不常亮** | 微屏是「单目、单列、短时」：一屏一个任务、一行一个焦点；顺码手机端也应「单列、模块化」 |
| 亮度 | 30–5,000 nits + 变色镜片 + 自动亮度算法 | 强光下等效对比度靠峰值亮度 + 黑位；手机做不到 5,000 nits → 用黑白强对比、粗笔画补 |
| Neural Band | 前臂表面肌电（sEMG）腕带；**离线处理原始肌电**，只把离散事件（如「点击」）发给眼镜；42g、18h 续航、3 种尺寸；贴合度决定成败 | 隐私本地优先的样板（档案 08）；触觉/手势只传**离散命令**，不上传原始信号 |
| 手势 | 拇指滑动=滚动/导航；捏合=选择；捏合+转腕=调音量（像拧旋钮）；镜腿触控板 | 「旋钮」隐喻回归：数量增减可用旋钮式拖拽（但要有 ± 按钮等价物） |
| 词汇量 | 约 **192 电极、27 种手势**（二手评测口径）；误触与学习成本仍在 | 顺码手势词表 ≤4 个（分页、返回、撤销、确认），其余用按钮 |
| 使用姿态 | 「glanceable HUD，不是全视场 AR」；短交互、读完即走 | 「3 秒原则」：任何状态 3 秒内读完；超出的放手机详情 |
| 单目 vs 双眼 | 单目显示降低晕动与成本，但深度 cue 弱 | 手机不需要空间深度；用 tone 层级替代 |

## 5. 微屏 / 圆屏 / 强光 / 戴手套 数据总表

| 约束 | 数值 | 来源/依据 | 顺码 3.0 对应 |
| --- | --- | --- | --- |
| 眼动/空间目标 | ≥60pt（≈2.5°，1m 处 4.4cm） | WWDC25-303 | 大屏/平板 PWA 主操作 ≥60px |
| 手机触控目标 | ≥44px（AAA）/ 48px（平台） | WCAG 2.5.5 / M3 | 48px，绝对下限 44px |
| 戴手套目标 | ≥10mm 接触面；3mm 目标手套错误率 76–78%；裸指 ≥5mm | 台湾工效学研究（n=30，4 工具×3 尺寸×3 距离）；IEEE 2023 裸指 11×11mm 基线 | 手套模式 56–64px、间距 8–12px |
| 圆屏内容区 | ≥192dp；内接方形 = 直径 70.7% | WO-V16 | 圆屏/挖孔屏关键内容放内接区 |
| AOD 亮像素 | ≤15% | WO-P7 / Always-on | 暗色主题避免大面积亮块 |
| 眼镜亮度 | 30–5,000 nits；20° FOV；42 px/° | Meta 官方 | 强光模式：峰值亮度 + 高对比 |
| 工业屏亮度 | 1,000 nits 起步；对比 800:1–5,000:1；太阳下等效对比 ≥3 | Atemitech / Maple Systems | 手机强光：≥7:1 关键对比 + 2px 边 |
| 环境光适应 | 自动亮度 + 高对比 + 粗笔画 | visionOS 26、Wear、眼镜共性 | `prefers-contrast` + 应用内「强光」模式 |

## 6. 迁移到手机工业场景的五组原则

### 6.1 环境（Environment）

| 原则 | 机制 | 顺码落地 | 数值 |
| --- | --- | --- | --- |
| 环境光自适应 | visionOS paper 材质随环境变暗；眼镜 30–5,000 nits 自动亮度 | 应用内三档：标准 / 强光 / 暗场；强光档提高对比、加粗字重、实色表面 | 强光档关键对比 ≥7:1、边 2px、禁用阴影/半透明 |
| 深色不是省电而是场景 | Wear 黑底为省电；手机暗色为低照度 | 暗色只用于低照度/夜班；强光默认浅色 | 默认浅色；`data-light=glare` |
| 降调静态、升调动态 | visionOS 26 paper vs glass | 普通行降对比（但不低于 4.5:1），异常/当前行升对比 | 普通行 `--fg-muted`；异常行 `--danger` + 图标 + 字重 |
| 环境光不打断 | 眼镜不常亮；Wear 环境模式 1 次/分 | 不做自动全屏弹窗；提示用非模态条 | 中断式弹层 ≤1 次/任务 |

### 6.2 微屏（Micro-screen）

| 原则 | 机制 | 顺码落地 | 数值 |
| --- | --- | --- | --- |
| Glance-first | 眼镜「读完即走」；Wear 3 槽磁贴 | 每屏首屏必见：当前件、进度、主操作 | 3 秒可读完；首屏 ≤3 信息块 |
| 单列单焦点 | 眼镜单目 600×600；Wear 单任务 | 扫码页只有一列：料号 → 数量 → 主按钮 | 每屏 1 个 primary |
| 一屏三块 | 3-slot tile PrimaryLayout | 页头 / 任务卡 / dock 三段；弹层最多 1 层 | 视觉层级 ≤3 |
| 进度常显 | Wear ScrollIndicator 默认 | 进度条 + 等宽 `cursor/total` 常驻 | 120ms 内更新，不跳动 |
| 占位保真 | AOD 用 `--` 且位置不变 | 加载/离线态用等宽 `--` 占位；不骨架屏闪动 | 等宽数字，`font-variant-numeric: tabular-nums` |
| 描边 + 文字 | AOD 描边图标；forced-colors 系统色 | 图标永远配文字标签；不只靠填充 | 状态 = 颜色 + 形状 + 文字 |

### 6.3 戴手套（Gloved）

| 原则 | 依据 | 落地 | 数值 |
| --- | --- | --- | --- |
| 几何优先于灵敏度 | PPE 白皮书：灵敏度≠指向精度，先加大目标与间距，再谈传感器 | 手套模式：主操作 64px、列表行 56px、按钮间距 12px | 接触面 ≥10mm；3mm 目标错误率 76–78% |
| 不做精细拖拽 | 手套降低灵活性 | 数量用 ± 按钮；不用滑块微调；滚动用整行拖 | 步进按钮 ≥56px |
| 防误触 | 手套接触面变大「blooming」 | 行内只留 1 个动作；危险操作用「长按 600ms」或二次确认 | 触控 slop ≥8px；边缘 16px 死区 |
| 手套与湿手 | PCAP 需支持手套/湿手（工业屏规格） | 应用层不能改硬件 → 只能放大目标、减少精度要求 | — |

### 6.4 强光（Glare）

| 原则 | 依据 | 落地 | 数值 |
| --- | --- | --- | --- |
| 对比结构，不是亮度 | 工业屏 1,000 nits + 光学贴合 + AR 才够；手机只能改结构 | 强光档：纯白底/近黑字、实色块、2px 边、无阴影/渐变/半透明 | 关键文本 ≥7:1；边 2px；焦点 4px |
| 禁用弱灰与细线 | Stripe 发丝线、Linear 3.6:1 反例 | 强光档 `--fg-muted` 提升到 ≥7:1；1px 线改 2px 或填充差 | 次级文字 ≥4.5:1（强光档 ≥7:1） |
| 禁用阴影/玻璃 | visionOS 玻璃靠模糊，强光反射吞掉 | 深度用 tone + 边线；弹层用实色 + 3px 边 | 无 `backdrop-filter` |
| 粗笔画 | 眼镜 42 px/°、可变字重 | 关键数字 600–700 字重；等宽数字；避免 300 细体 | 正文 ≥500（强光档） |
| 状态冗余 | 颜色在强光下会漂 | 颜色 + 形状 + 文字 + 位置四重编码 | 单色打印/灰度测试通过 |

### 6.5 单手（One-hand）

| 原则 | 依据 | 落地 | 数值 |
| --- | --- | --- | --- |
| 主操作在下 60% | Hoober：49% 单手、36% 托持；拇指热区在下方 | 主按钮固定在底 dock 上方；顶部只放标题/状态 | 底 60% 内；顶部 20% 仅状态 |
| 拇指弧 | 单手右拇指主导（67%） | 主操作偏右；危险操作远离拇指热区 | 右下 1/3 为主动作区 |
| 边缘手势必有按钮等价 | iOS 边缘返回 + 可见等价 | 分页器手势 + dock 点击等价；面板下拉 + 关闭按钮 | 手势阈值 24–32px |
| 不要求精确瞄准 | 眼镜 60pt；手套 10mm | 目标 ≥48px，间距 ≥8px；取消小叉号 | 最小 44px |
| 顶部不做破坏性动作 | 单手够不到顶角 | 「清空/重置」放次级页或长按菜单 | 顶角只放只读状态 |

## 7. 反模式

| 反模式 | 出处 | 顺码规避 |
| --- | --- | --- |
| 常亮全屏 HUD / 信息轰炸 | Meta 刻意不做 always-on；visionOS 靠 hover 节制 | 不做常驻弹窗/自动 toast 连发 |
| 给高频控件加大动效 | visionOS：避免大视图/工具栏自定义 hover | 列表行、dock、扫码按钮零位移动画 |
| 深度/阴影语言混用 | visionOS：深度线索必须一致 | 顺码全部用 tone + 边，不用阴影 |
| 3mm 小目标 + 手套 | 手套研究 76–78% 错误 | 手套模式 ≥56–64px |
| 圆屏角落放关键信息 | 圆屏 22% 面积损失 | 圆屏/挖孔屏关键内容放内接方形 |
| AOD 大面积亮块 | WO-P7 ≤15% | 暗色主题不大面积亮底 |
| 只靠颜色表状态（强光/色弱） | 多处 | 四重编码 |
| 假设有 hover | 触屏无 hover | 行内动作常驻 |

## 8. 对顺码可借鉴 Top 8

| # | 机制 | 顺码用法 | 风险 |
| --- | --- | --- | --- |
| 1 | visionOS「60pt / 2.5° / 1m 处 4.4cm」+ 无不可见热区 | 平板/桌面 PWA 主操作 ≥60px；所有可交互元素可见、有焦点环；不做「隐形长按区」 | 手机 60px 会降低密度 → 仅主操作与手套模式用；隐形热区是触屏坏习惯 |
| 2 | visionOS「深度是层级」+ 3 层模型 | 底/任务卡/弹层三层 tone；同一层不混阴影与描边；文字永不「浮起」 | 3 层以上信息放到次级页；tone 差在强光下不足 3:1 时加边线 |
| 3 | Wear「3 槽磁贴 + 黑底 ≤15% 亮像素 + 描边」 | 每屏 ≤3 信息块；暗色主题避免大面积亮块；AOD 式摘要（只给进度与异常）用描边图标 + 等宽数字 | 暗色下描边太细会看不清 → 2px；`prefers-contrast` 加粗 |
| 4 | Wear「占位保真 + 位置一致」 | 加载/离线用等宽 `--` 占位，位置与数值态一致；错误恢复后布局不跳 | 占位与真实值宽度差 → 用等宽固定宽 |
| 5 | Meta「glanceable、不常亮、单目单列」 | 3 秒原则：状态首屏 3 秒读完；不做全屏打断；提示用非模态条（`role="status"`） | 把「3 秒」做成硬指标需要可用性测试，不能只凭自评 |
| 6 | Meta Neural Band「只传离散事件、原始信号不出设备」 | 未来若接入蓝牙扫码枪/指环：只接收离散键值，不接原始流；权限最小化；本机处理 | 蓝牙外设延迟/断连；权限与隐私声明；不能假设外设可用 |
| 7 | 手套研究「几何优先于灵敏度 + 10mm」 | 手套模式：行 56px、主按钮 64px、间距 12px、± 步进；取消精细拖拽；行内至多 1 动作 | 56/64px 降低同屏条数 → 用分页/滚动；手套模式需手动开关（自动检测不可靠） |
| 8 | 强光三档（标准/强光/暗场）+ 高对比 delta | 「强光」档：关键对比 ≥7:1、边 2px、焦点 4px、字重 500+、去阴影/半透明；`prefers-contrast: more` 自动进档，应用内可手动锁定 | 强光档信息密度下降、滚动变长；档位切换时滚动位置与状态保持 |

## 9. Sources

- Apple · WWDC25 Session 303: Design hover interactions for visionOS — https://developer.apple.com/videos/play/wwdc2025/303/
- Apple · WWDC25 Session 255: Design widgets for visionOS — https://developer.apple.com/videos/play/wwdc2025/255/
- Apple · WWDC25 Session 317: What's new in visionOS 26 — https://developer.apple.com/videos/play/wwdc2025/317/
- IT之家 · 苹果详解 visionOS 26 新增 3D 小组件设计规范：纸质/玻璃双材质、距离感知（2025-06）— https://it.ithome.com/archiver/862/681.htm
- visionOS spatial design 规则整理（二手）— https://github.com/rshankras/claude-code-apple-skills/blob/main/skills/visionos/spatial-design/SKILL.md
- Android Developers Blog · Bringing Androidify to XR with the Jetpack XR SDK（2025-10-22）— https://android-developers.googleblog.com/2025/10/bringing-androidify-to-xr-with-jetpack.html
- Samsung Design · One UI XR Design Story（2025-10-22）— https://www.design.samsung.com/global/contents/oneui-xr/
- adesso · Android XR: App design and development in a new dimension（2025-11-24）— https://www.adesso.de/en/news/blog/android-xr-app-design-and-development-in-a-new-dimension.jsp
- Android Developers Blog · Designing with personality: Introducing Material 3 Expressive for Wear OS（2025-08-25）— https://android-developers.googleblog.com/2025/08/introducing-material-3-expressive-for-wear-os.html
- Android Developers Blog · What's new in Wear OS 6（2025-05）— https://android-developers.googleblog.com/2025/05/whats-new-in-wear-os-6.html
- Android Developers · Always-on apps & system ambient mode — https://developer.android.com/training/wearables/always-on
- Android Developers · Wear OS app quality guidelines（WO-P7/V13/V15/V16/G4）— https://developer.android.com/docs/quality-guidelines/wear-app-quality
- Meta · Meta Ray-Ban Display: AI Glasses With an EMG Wristband（2025-09）— https://about.fb.com/news/2025/09/meta-ray-ban-display-ai-glasses-emg-wristband/
- Meta · Meta Ray-Ban Display 产品页 — https://www.meta.com/ai-glasses/meta-ray-ban-display-glasses-and-neural-band/
- EPJ Special Topics · Promises and performance in brain-machine interfaces（2026，二手：Neural Band 电极/手势词汇）— https://doi.org/10.1140/epjs/s11734-026-02169-2
- Crystal Display Systems · Designing Touch Interfaces for Operators Wearing PPE — https://crystal-display.com/download/105463/
- 台湾人因工程研究（手套/指套/裸指 × 3/5/10mm 目标，n=30）— https://www.etop.org.tw/index.php?c=adm11252&m=getReportFile&d=adm&i=309758
- Atemitech · How to Choose a Sunlight-Readable Touch Display Module — https://www.atemitech.com/en/news-detail/Technology_Insight_How_to_Choose_a_Sunlight_Readable_Touch_Display_Module_EN__1
- Maple Systems · 10.1" 1000nit 工业触屏（亮度/对比参考）— https://maplesystems.com/product/modelname/mon6010apheb/
- 说明：Meta 眼镜的「27 种手势、192 电极」为二手评测口径；Wear 圆屏「少 22% 面积」为旧版 Wear 设计文档转引；手套 3/5/10mm 研究年份早于 2024，引用时以「文献值」对待。
