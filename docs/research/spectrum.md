# Adobe Spectrum 2 调研档案

> 调研日期：2026-12-29。对象：Spectrum 2（S2）设计语言、React Spectrum S2 v1.0（2025-12 稳定）、`@adobe/spectrum-tokens` 15.9.1、Spectrum Hub 1.0（2026-09-30）。
> 取证口径：只把官方文档、令牌包和组件文档中的值当作硬事实；社区实测只用于说明实现现象，并已标注。

## 一句话定位

Spectrum 2 是 Adobe 面向 100+ 应用、Web/桌面/移动/XR 多端的“可适配企业设计系统”：以 4px 几何网格、Major Second 字阶、三档密度和语义色角色，把无障碍与跨平台一致性做成可计算的令牌约束。

## 1. 设计哲学与定位

**一句话**：理性、人性、聚焦、协作——但落到界面，是“用几何与语义令牌把复杂专业工具变得可预期”。

**三个可执行原则**

1. **理性（Rational）**：来自真实工作场景，不做脱离上下文的规则手册；间距、字号、密度都由可解释的阶梯推导。
2. **人本（Human）**：无障碍是底线而非附加项；包容性、诚实、尊重，兼顾实用与愉悦。
3. **聚焦（Focused）**：每个视觉元素都要有目的；注意力有层级，一屏只允许一个高注意力变化。

官方另有第四条 **Collaborative**（系统属于所有产品团队，持续迭代）。对顺码的翻译：不要拼贴组件，先固定“可计算的约束”，再允许容器级差异。

**S2 更新要点**

- 2023-12-12 发布 S2：重建品牌色、更圆的角度与图标、更亮的颜色、几何形状工具箱、分层颜色 + 轻阴影；以 WCAG 为基线，加入动态对比度/亮度、适应性色板、密度与对比度选项。
- 2025-12 React Spectrum S2 v1.0 稳定：style macro、改进的 TableView/TreeView、更好的无障碍与性能；移除大量 S1 的 `isQuiet`、`validationState`、`isEmphasized` 等旧 API。
- 2026-09-30 Spectrum Hub 1.0 上线： foundations、组件资源、playground 统一入口；移动端文档与统一体验指南仍在路线图上。
- 方向：从“组件库”转为“跨平台令牌 + 可适配组件 + 文档/工具链”的完整系统。

## 2. 度量体系

### 间距与网格

- **基网格**：4px；允许 1px、2px、6px 光学半档，不追求所有值都是 4 的倍数。
- **全局几何梯**：`spacing-25` 到 `spacing-1000`，共 15 档；组件内部另有一套语义间距，故意不全是整数。
- S2 style macro 的 `baseSpacing` 还允许 `0,2,4,8,12,16,20,24,28,32,36,40,44,48,56,64,80,96`，即全局梯之外有 28/36/44/56 的半档。

| 令牌 | 25 | 50 | 75 | 85 | 100 | 200 | 300 | 350 | 400 | 500 | 600 | 700 | 800 | 900 | 1000 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| px | 1 | 2 | 4 | 6 | 8 | 12 | 16 | 20 | 24 | 32 | 40 | 48 | 64 | 80 | 96 |

- 语义间距名：`text-to-control`、`text-to-visual`、`edge-to-text`、`pill`；组件间距按结构模板分 list / container / base 三层。
- 典型组件：`spacing-100` 8px、`spacing-200` 12px、`spacing-300` 16px；表格单元垂直内边距 compact/regular/spacious 正是 8/12/16px。

### 字阶

- **比例**：Major Second，1.125；基准 `font-size-100` = 14px，按比例上下取整。
- Adobe Clean 视觉上比 SF Pro / Segoe UI / Roboto 小约一档，所以 14px 在 Adobe 语境里相当于系统字体的 15px 体感。

| 档位 | 25 | 50 | 75 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 1000 | 1100 | 1200 | 1300 | 1400 | 1500 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| px | 10 | 11 | 12 | 14 | 16 | 18 | 20 | 22 | 25 | 28 | 32 | 36 | 40 | 45 | 51 | 58 | 65 | 73 |

- **行高**：Heading/Title/Detail/Component 为 115–130%，随字号增大收紧；Body/Code 为 150%。CJK 覆盖值：默认样式 150%，Body/Code 170%。
- **字重**：Regular 400、Medium 500、Bold 700、ExtraBold 800、Black 900（仅品牌/大标题）；Light/SemiLight 不在 Spectrum 中使用。
- **七种文字样式**：Heading、Title、Body、Detail、Component、Code、Monospace numbers。
- **代码**：Source Code Pro；CJK 使用 Adobe Clean Han（简中/繁中/日/韩）。
- **字距**：Web 端各样式默认无额外字距；Android 用 em 微调（如 Body M 0.015em），iOS 用数值字距。

### 控件尺寸

| component-height | 50 | 75 | 100 | 200 | 300 | 400 | 500 |
|---|---:|---:|---:|---:|---:|---:|---:|
| 桌面 px | 20 | 24 | 32 | 40 | 48 | 56 | 64 |
| 触控 px | 26 | 30 | 40 | 50 | 60 | 70 | 80 |

- 按钮尺寸 `S/M/L/XL`，默认 `M`；按钮没有 XS，ActionButton/ToggleButton 才有 XS。
- S2 用 `@media not ((hover: hover) and (pointer: fine))` 判定触控；`size(px)` 在触控刻度下换算，令牌的 mobile 档正好是桌面的 1.25 倍（32→40、40→50、48→60）。
- 目标尺寸按 WCAG 2.2：AA 24×24px，AAA 44×44px；S2 不公开唯一命中尺寸，而是通过尺寸档与触控刻度保证下限。

### 圆角、描边、阴影

- **圆角梯**：0/3/4/5/6/7/8/9/10/16px + full（50%）。
- **语义圆角**：small 4px、medium 8px、large 10px、extra-large 16px；按钮另有 S 12px、L 20px、XL 24px 的近全圆角。
- **描边**：border width 0/1/2/4px；stroke 0/1/2px；outline 0/1/2/4px。2px 用于焦点环与强调。
- **阴影是三层结构**：ambient（环境）+ transition（过渡）+ key（主投影），不是单层大模糊。浅色 alpha 为 0.08/0.04/0.12，深色为 0.24/0.12/0.36。

| 阴影档 | ambient | transition | key |
|---|---|---|---|
| emphasized | 0 2px 8px | 0 1px 4px | 0 0 1px |
| elevated | 0 4px 12px | 0 2px 6px | 0 0 2px |
| dragged | 0 12px 16px | 0 6px 8px | 0 0 6px |

- 拖拽态另用 `drop-shadow-dragged`，主投影 alpha 提到 0.16；模糊档为 6/8/16px。

### 层级与断点

- **没有公开的数值 z-index 阶梯**。S2 用背景层 `base / layer-1 / layer-2 / pasteboard / elevated`，弹层用 `isolation: isolate` 与 React Aria top-layer/原生 top-layer 管理，而不是堆 z-index。
- **断点**：sm 640、md 768、lg 1024、xl 1280、2xl 1536px；另有 `forcedColors` 与 `touch` 条件。
- 布局上：页面背景层、内容层、浮层、模态层是结构角色；数值留给实现，避免跨团队 z-index 战争。

## 3. 令牌架构

Spectrum 的令牌是**三层 + 多集合**：

1. **全局/基础**：`blue-900`、`spacing-300`、`font-size-100`、`corner-radius-500`。只描述值与色阶，不描述用途。
2. **别名/语义**：`accent-background-color-default`（浅色指向 `accent-color-900`，深色指向 800）、`neutral-background-color-selected-default`（`gray-800`）、`table-item-padding-compact`（`spacing-100`）。把“用途 + 状态 + 主题”编码进名字。
3. **组件语义**：`base-gap-large`、`list-gap-medium`、`banner-padding-horizontal-compact`、`button-minimum-width-multiplier`。保留组件内部关系，而不是裸 8px。

**集合维度**

- 主题：light、dark、wireframe；另有 Windows 高对比系统色（ButtonFace、ButtonText、Highlight、GrayText 等）。
- 平台：desktop / mobile 两套尺寸值。
- 状态：default / hover / down / key-focus / selected，通过 `baseColor(token)` 一次返回四态引用；`color(token/opacity)` 支持透明度，`lightDark()` 支持明暗对，`colorMix()` 做 sRGB 混合。
- 颜色：15 个色相 × 16 级（100–1600）+ 灰阶 25–1000；语义色由 Leonardo 以目标对比度生成，`accent` 与 `informative` 映射蓝、`negative` 红、`notice` 橙、`positive` 绿。

**工程含义**：令牌包（15.9.1）体量很大，完整移植不现实；顺码应只保留“全局 3 层 + 5 语义色 + 7 文字角色 + 3 圆角 + 2 阴影”的子集，但保留三层命名法与状态映射。

## 4. 组件语法

### 状态模型

- 顺序：default → hover → down → keyboard focus；另有 disabled、selected、error、pending、dragged。
- Hover 与 down 以颜色变化为主；少数组件用尺寸变化表达按压。键盘焦点只对 `isFocusVisible` 显示。
- **选中默认是 `gray-800` 填充**；`accent` 选中是可选强调，只用于一个明确目标或单一 CTA。多个等权分组用非强调版。
- Disabled 沿用 S1 语义并做组件级修整；TextField 禁用时仍保留轮廓，避免“消失”。
- Pending：按钮保持可聚焦但视觉禁用；延迟 1 秒后用不定 spinner 替换 label/icon，并向读屏播报 pending。

### 变体与组合

- Button：`accent`、`primary`、`secondary`、`negative`、`genai`、`premium`；`fillStyle` = fill/outline；`staticColor` = auto/black/white；尺寸 S/M/L/XL。
- 集合组件：ListView、TableView、TreeView、CardView；每项必须有 `id`，非字符串内容要有 `textValue`；集合自身滚动，不要再包 overflow 容器；带交互控件的行要设 `keyboardNavigationBehavior="tab"`。
- 弹层家族：`Dialog` 只做模态，另有 `FullscreenDialog`、`CustomDialog`、`Popover`；Popover 在移动端可降级为 `modal`、`fullscreen`、`fullscreenTakeover`。Toast 在模态之上仍可交互，是 top-layer 成员。
- 导航/操作：ActionBar 通过 `renderActionBar` 挂在集合上；ActionButtonGroup 与 ToggleButtonGroup 分开；href 按钮用 LinkButton，不再复用 Button。
- 表单：`isInvalid` 取代 `validationState`；移除 `showErrorIcon`、`showValueLabel` 等造成无障碍歧义的 API；Dialog 支持 `role="dialog" | "alertdialog"`。

### 密度规则

- **只有 collections 与 containers 支持密度**；按钮、输入框等基础组件没有密度变体。密度与尺寸档相互独立。
- **一步规则**：regular `spacing-200` → compact `spacing-100` → spacious `spacing-300`。
- collections 只改项间距（列表项间隙、按钮组间隙、表格行垂直 padding）；containers 同时改横纵 padding（卡片、工具栏、横幅）。
- 这避免“紧凑模式把 44px 触控目标也压小”的常见事故。

## 5. 动效规律

### 时长分档

| 注意力档 | 范围 | 典型场景 |
|---|---|---|
| Low | 0–160ms | hover、press、toggle、selection 等本地反馈 |
| Medium | 160–220ms | tooltip、menu、popover、accordion 等近输入出现 |
| High | 220–500ms | dialog、panel、布局/工作区变化 |
| Extra | 500ms+ | 品牌/插画/启动画面；不用于常规 UI |

- 高频交互更短；退出用区间短端；越大、越远、越罕见越接近长端。常规 UI 不超过 500ms。

### 曲线与编排

| 角色 | 曲线 | 建议时长 |
|---|---|---:|
| 进入/响应/默认 | `cubic-bezier(0, 0, 0.4, 1)` ease-out | 220ms |
| 完全退出屏幕 | `cubic-bezier(0.5, 0, 1, 1)` ease-in | 190ms |
| 屏内移动/缩放 | `cubic-bezier(0.45, 0, 0.4, 1)` ease-in-out | 300ms |
| 不定进度/加载 | linear | — |

- 进入缩放约 95%→100%，严禁从 0% 开始；透明度变化应与小幅缩放/位移同现，让元素“有锚点”。
- 菜单从触发点生长，面板从所附边缘出现；同时移动的元素共用一条曲线。
- 一屏只允许一个高注意力变化；宽度和高度可独立动画以适应内容。
- 减少动态：优先用**纯透明度淡入**替代位移/缩放/旋转；保留状态与反馈，不把“减少动态”做成“没有反馈”。
- 安全：闪烁不超过 3 次/秒；自动播放超过 5 秒必须提供暂停/停止/隐藏；循环必须有时长或次数上限；中断、断网、崩溃时回落到静态状态。
- 减少动态偏好要在会话中途切换时立即生效。

## 6. 信息密度与排版策略

- **密度档**：regular / compact / spacious；只对集合和容器开放；只调内边距/间隙，不改字号、图标和控件尺寸。
- **行高**：正文 1.5×；CJK Body 1.7×；标题类 1.15–1.3×，CJK 1.5×。这是 Spectrum 最值得直接借用的排版规则。
- **行宽**：单栏不超过 80 个拉丁字符或 40 个 CJK 字符；正文行长建议 50–75 字符。禁止两端对齐、禁止同一视图内切换对齐方式。
- **字距**：Web 标题默认不加字距，通过字重和字号制造层级；Android 才按 em 微调。顺码不必引入额外 tracking 表。
- **等宽数字**：Spectrum 有 Monospace numbers 样式；料号、数量、日期、时间戳、计数器应使用等宽数字，避免逐件确认时数字跳动。
- **中英混排**：CJK 使用 Adobe Clean Han 或系统 Han；拉丁与汉字不要各自缩放；CJK 行高 1.7 只用于段落，不用于表格和按钮。
- **字号策略**：很多产品不需要 18 档全用；推荐从 Heading/Title/Body 的同一 t-shirt 尺码起步（如 M 对 M），再按角色裁剪。
- **可读性层级**：大、重、深色承载“必须知道”；小、轻、浅色承载“需要时查看”的细节。可见 Spectrum 把“注意力层级”当成排版第一原则。

## 7. 可访问性

- **基线**：WCAG 2.1/2.2 AA。正文对比 ≥4.5:1，大文本 ≥3:1，非文本 UI（边框、图标、焦点）≥3:1；令牌保证在支持的背景层上达到最低值。
- **焦点**：2px 焦点轮廓（border-width-200/outline），只对键盘显示，offset 通常 2px；焦点不能被 sticky 或浮层遮挡。
- **目标**：WCAG 2.2 AA 24×24px、AAA 44×44px；触控刻度 ×1.25；component-height-100/200/300 = 32/40/48（桌面）对应 40/50/60（触控）。
- **颜色独立**：不得只用颜色传达意义；选中/错误/状态必须同时有文字、图标或形状。双色配对（100 背景 + 900 图标）对色觉缺陷并不安全，必须配标签。
- **高对比**：支持 `forced-colors: active` 与 Windows 高对比系统色；提供系统预设与用户自定义主题。
- **缩放/回流**：最小支持 320px 宽；文本缩放后不裁切、不横向滚动；长内容用局部滚动。
- **动效无障碍**：尊重系统减少动态；闪烁 ≤3 次/秒；自动运动 >5 秒可停；不在焦点附近做宽区域运动。
- **语义**：原生控件优先、清晰标题层级、可见 label、错误关联字段、读屏播报 pending/validation 状态。

## 8. 反模式

- 把密度做成全局模式，连按钮、输入框、触控目标一起缩小。
- 在所有选中态都用 accent 蓝；多个等权分组会失去注意力层级。
- 用 500ms+ 动效做常规 UI；一个视图里同时出现多个高注意力变化。
- 进入动画从 `scale(0)` 开始；给 UI 加弹跳/overshoot；用宽度、高度、位置做每帧布局动画。
- 用颜色单一表达错误/成功/选中；用双色高饱和配对却不加文字标签。
- 红绿相邻且明度/饱和度接近，产生 chromostereopsis；或在彩色背景上直接放透明/半透明组件。
- 自己创建 Spectrum 之外的颜色，或对 Spectrum 颜色做随意 `filter`/混色；破坏令牌的对比度保证。
- 把 18 档字阶全部搬进产品，出现 25px、45px、51px 这类没有角色归属的字号。
- 用 `overflow: hidden` 包住集合组件，导致集合自身滚动和虚拟化失效。
- 在基础控件上提供 `density` prop，制造无穷变体组合。
- 正文两端对齐、一屏多栏导致 40 个 CJK 字以上的长行。
- 忽略 `prefers-reduced-motion`，或把 reduced motion 简化为“全局动画 0ms 且没有任何状态反馈”。

## 9. 工程代价

- **完整移植成本高**：15 色相 × 16 级 + 灰阶 + 多主题 + 多平台 + 组件语义令牌，完整包不适合零依赖 WebView；首屏也不该加载 15 个色相的 CSS 变量。
- **可借的是架构，不是体量**：
  - 三层变量：`--pf-global-*` → `--pf-semantic-*` → `--pf-component-*`；组件只读第三层。
  - 状态映射：用 `[data-state]` / `:hover` / `:active` / `:focus-visible` 改变同一组变量，而不是给每个状态写一套 class。
  - 容器密度：`[data-density="compact"]` 只作用于列表/卡片/工具栏，内部用 `calc()` 或 `--pf-space` 的局部重映射，不改 `--pf-control-height`。
  - 触控刻度：用 `@media (pointer: coarse)` 将间距/控件高度乘以 1.25，并对 48px 底线做 `max()`。
- **零依赖落地**：不需要 React Spectrum；用 CSS 自定义属性 + 原生 `<dialog>`/`popover` + `:focus-visible` 即可复现 80% 的机制。集合密度用容器 class 或 `data-density`，动效用 CSS transition，虚拟列表继续沿用现有 DOM 池。
- **字体回退**：Adobe Clean 不可随包分发；建议栈：
  `"Adobe Clean", "Source Sans 3", -apple-system, "Segoe UI", Roboto, "Noto Sans SC", "Source Han Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif`
  CJK 单独回退到系统 Han；等宽用 `ui-monospace, "SF Mono", "Cascadia Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace`。
- **字号补偿**：Adobe Clean 比系统字体小一档，切回系统字体时 14px 会显得更大；顺码正文直接用 15px/1.55，不要机械照搬 14px。
- **性能**：S2 的 `size()` 生成 `calc()`、容器查询和 style macro 会带来额外 CSS；顺码应编译期生成静态变量，避免运行时 JS 计算布局。频谱的 1.25 触控缩放也要在构建期落成常量，防止首屏布局抖动。
- **兼容**：`forced-colors`、`light-dark()`、容器查询在 Android WebView 上要按目标系统版本降级；降级时保留 1px 边框与 3:1 对比，不依赖颜色。

## 10. 审美取向与辨识度

- **S2 的方向**：更轻、更大胆、更圆。Adobe Express 是试点：圆角面板、圆润图标、更粗描边、更亮的品牌色、彩色分层 + 轻阴影。
- **辨识度来源**：
  - 4px 几何梯 + 8/10/16px 圆角形成的“柔性企业感”，不同于 Material 的大圆角/大色块，也不同于 Fluent 的亚克力/深阴影。
  - Adobe Clean 的人文几何字形 + 1.5 行高 + 宽松的标题字重对比。
  - 蓝色不是装饰，而是可操作/可聚焦的语义；橙、红、绿各司其职。
  - 三层低透明阴影、彩色分层背景，而不是单层灰投影。
- **代价**：S2 的“圆 + 轻阴影 + 亮色”在强光车间会丢失层次；顺码要保留其几何秩序与语义色纪律，但把“轻阴影”换成“1px 线 + 色面明度差”，把“亮色”限制在状态和主操作。
- **一句话记忆**：Spectrum 2 = 圆润的工业秩序：4px 骨架、Major Second 字阶、蓝色只做交互，密度只在容器里发生。
- **与 Geist 的分工**：Spectrum 提供“可计算的密度/字阶/无障碍数值”，Geist 提供“单色纪律/细线/等宽字段/静止优先”；3.0 的统一纲领应是“Spectrum 的骨架 + Geist 的皮肉”，不是二选一。冲突处按强光可读与 48px 触控优先裁决。

## 11. 对顺码的可借鉴清单 Top 8

1. **几何间距梯 + 语义间距**
   - 机制/取值：1/2/4/6/8/12/16/20/24/32/40/48/64/80/96px；组件内部用 `text-to-control`、`edge-to-text` 等语义名。
   - 用法设想：顺码全局只保留 0/2/4/8/12/16/20/24/32/40/48/64px 12 档；布局用几何档，控件内边距用 `--pf-gap-control`、`--pf-pad-edge` 等语义变量，密度切换只改语义变量。
   - 风险：档位过多会让实现随手选值；必须在 `tokens/spec.json` 里锁定禁用档，审计脚本拒绝裸 px。
2. **Major Second 字阶 + 角色化排版**
   - 机制/取值：1.125 比例，14px 基准，10–73px；七种文字样式；正文 1.5×、CJK 1.7×。
   - 用法设想：顺码不搬 18 档，只取 7 个角色：页标题 24/1.2、区块 18/1.35、正文 15/1.55、紧凑 13/1.45、说明 12/1.4、等宽 13/1.4、按钮 15/1.2。CJK 段落用 1.65–1.7，表格/按钮不放大行高。
   - 风险：Adobe Clean 与系统 Han 的 x-height 不同，直接套 14px 会偏小；需在 WebView 实机测量后定 15px 正文。
3. **三档密度只作用于集合/容器**
   - 机制/取值：regular `spacing-200`(12px) → compact `spacing-100`(8px) → spacious `spacing-300`(16px)；集合只改项间隙，容器改横纵 padding；基础控件不变。
   - 用法设想：顺码目录行提供 `comfortable`(12px 上下 padding + 48px 高) / `compact`(8px padding + 48px 高)；只改行内 padding 和组间距，触控盒恒 ≥48px。卡片/工具栏用同一容器密度属性。
   - 风险：compact 若把行高压到 40px 以下会破坏单手扫码；必须把“密度只改 padding、不改 min-height”写成测试断言。
4. **语义色五角色 + 选中默认中性灰**
   - 机制/取值：`accent`/`informative`→蓝，`negative`→红，`notice`→橙，`positive`→绿；选中默认 `gray-800`，accent 只给单一 CTA；状态必须配文字/图标。
   - 用法设想：顺码把“当前选中/已扫”用中性填充 + 对勾 + 文字；红色只给错误/破坏性操作；橙色只给待配码/警告；蓝色只给主操作与焦点。成功态用绿色 + “已确认”文案，不单靠绿。
   - 风险：强光下橙色与黄色对比不稳，且红绿色觉缺陷普遍；所有状态做 4.5:1/3:1 审计并加非色彩标记。
5. **状态映射令牌（baseColor 思路）**
   - 机制/取值：`baseColor(token)` 返回 default/hover/focus-visible/pressed 四态；颜色用 token 名，不出现 hex。
   - 用法设想：在 `tokens.css` 为每个语义角色定义 `--pf-X`, `--pf-X-hover`, `--pf-X-active`, `--pf-X-focus`；组件只写 `background: var(--pf-primary)`，状态切换由属性驱动。JS 不拼颜色。
   - 风险：状态数膨胀、变量命名失控；限制每个角色 4 态，其余状态通过填充/描边组合，不新增色值。
6. **三段式阴影 + 1px 描边**
   - 机制/取值：ambient/transition/key 三层；emphasized 0 2px 8px / 0 1px 4px / 0 0 1px；alpha 浅色 0.08/0.04/0.12。
   - 用法设想：顺码只在原生 `<dialog>` 与底部面板用一层简化阴影（0 8px 24px rgba(0,0,0,.16) + 1px 边框）；列表、卡片、工具栏一律 1px 细线 + 表面明度差，不用阴影。
   - 风险：强光下阴影几乎不可见，且低端 WebView 的模糊阴影耗 GPU；因此阴影只能作为“有边框”的补充，不能独立承担层级。
7. **注意力时长分档 + 三条曲线**
   - 机制/取值：Low 0–160ms、Medium 160–220ms、High 220–500ms、Extra 500ms+；ease-out `(0,0,0.4,1)` 220ms、ease-in `(0.5,0,1,1)` 190ms、ease-in-out `(0.45,0,0.4,1)` 300ms；进入 95%→100%。
   - 用法设想：顺码按下反馈 90ms、状态切换 150ms、弹层进入 220ms、退出 190ms、面板几何 240ms；一屏只让扫码结果确认做一次 220ms 高注意力变化。
   - 风险：与当前 productive 曲线 `(0.2,0,0.38,0.9)` 并存会产生“两套动效语言”；3.0 应统一成一套，并保留 reduced-motion 归零。
8. **无障碍数值包：对比度、焦点、触控**
   - 机制/取值：正文 4.5:1、非文本 3:1；焦点 2px；触控高度 32/40/48 桌面，×1.25 后 40/50/60；WCAG 2.2 AA 24px、AAA 44px。
   - 用法设想：顺码把 48px 作为主操作/列表行底线，44px 为绝对下限；焦点用 3px 实线 + 2px offset（比 Spectrum 更醒目，适配强光）；所有图标按钮命中区 ≥48px；颜色审计脚本同时跑 4.5/3.0 门槛。
   - 风险：Spectrum 的 2px 焦点在强光下不够；顺码加粗到 3px 会改变组件外框尺寸，需用 `outline` 而非 `border` 避免布局位移。

## 12. 2030–2040 演进预判

1. **环境自适应成为一等令牌模式，而非“深色主题”**
   - 依据：S2 已加入动态对比度/亮度、适应色板、平台特定变体、触控 1.25× 刻度；密度/对比度成为可选项。
   - 预判：2030–2040 会出现“强光/手套/潮湿/低电/夜间”环境配置文件，系统按传感器或任务上下文切换对比度、控件尺寸和行高，但保留 WCAG 下限与确定性降级。顺码现在就把“环境档”做成显式属性（而非自动推断），未来可直接接传感器。
2. **设计系统交付“可执行契约”，组件退居其次**
   - 依据：React Spectrum S2 提供 style macro、Markdown 文档、MCP server；Spectrum Hub 1.0 把 foundation/playground/support 集中；Geist 文档也支持 `.md` 与 `Accept: text/markdown`。
   - 预判：设计系统的主角将是“机器可读的规则 + 令牌 + 审计器”：AI 编码代理读契约生成/修改界面，CI 验证对比度、间距、动效预算。顺码的 `tokens/spec.json` 应继续作为单一事实源，并生成 `design-tokens.md` 与机器校验规则。
3. **密度与无障碍合并为“认知负荷预算”**
   - 依据：Spectrum 限制“一屏一个高注意力变化”；密度仅作用于集合/容器；动效分档且要求 reduced-motion 保留反馈；正文行宽 40 个 CJK 字。
   - 预判：设计系统会公开“每屏注意力预算、最大同时动效数、可扫视密度上限”等指标，类似性能预算。顺码应把“每屏一个 primary、最多一个高注意力过渡、正文 ≤40 汉字”变成可测规则，而非设计建议。
4. **排版从固定字阶转为“角色 + 语言度量 + 可变轴”**
   - 依据：Spectrum 已有 Adobe Clean VF、Adobe Clean Han、CJK 独立行高；Geist 四家族共享 x-height（530）并有 ELSH 可变轴。
   - 预判：2030–2040 的字体会按语言/脚本选择光学度量，字阶由角色而不是像素定义；可变字重/字宽用于强光与低视力模式。顺码应把“角色令牌”写进 CSS，像素值只是 fallback。
5. **跨端组件库让位于“无样式原语 + 平台外壳”**
   - 依据：React Spectrum S2 已同时覆盖 React 与 Web Components，并在推进 iOS/Android；React Aria 把行为层独立出来；Spectrum 文档开始给移动端指南。
   - 预判：更多系统会以行为/状态机/ARIA 原语为核心，视觉层由各平台重皮肤；零依赖 WebView 可直接复用原语语义而不引入框架。顺码的导航状态机、焦点回收、press 语义应继续独立于 DOM 框架，成为可测试的“无样式内核”。

## Sources

- https://spectrum.adobe.com/
- https://spectrum.adobe.com/getting-started/principles
- https://spectrum.adobe.com/getting-started/whats-new
- https://spectrum.adobe.com/foundations/typography/typography-system
- https://spectrum.adobe.com/foundations/layout-and-structure/spacing/overview
- https://spectrum.adobe.com/foundations/layout-and-structure/spacing/layout-spacing
- https://spectrum.adobe.com/foundations/layout-and-structure/spacing/component-spacing
- https://spectrum.adobe.com/foundations/behavior/states
- https://spectrum.adobe.com/foundations/behavior/motion
- https://spectrum.adobe.com/foundations/motion/motion-fundamentals
- https://spectrum.adobe.com/foundations/motion/motion-accessibility
- https://spectrum.adobe.com/foundations/color/colors
- https://spectrum.adobe.com/foundations/color/color
- https://spectrum.adobe.com/foundations/inclusivity/inclusive-design
- https://spectrum.adobe.com/foundations/composition/density-and-rhythm
- https://react-spectrum.adobe.com/style-macro.md
- https://react-spectrum.adobe.com/migrating.md
- https://react-spectrum.adobe.com/releases/v1-0-0.md
- https://react-spectrum.adobe.com/Button.md
- https://blog.adobe.com/en/publish/2023/12/12/adobe-unveils-spectrum-2-design-system-reimagining-user-experience-over-100-adobe-applications
- https://github.com/adobe/spectrum-design-data
- https://www.npmjs.com/package/@adobe/spectrum-tokens
- https://github.com/adobe/react-spectrum
- https://adobe.design/ideas/behind-the-design-adobe-s-new-splash-screens
