# Ant Design 工程档案（v5 → v6，2025–2027）

> 调研日期：2026-12-29。基线：`antd@6.7.5`（2026-12-24）、`antd@6.0.0`（2025-11-22，SEE Conf，与 Ant Design X 2.0 同日）；v5 已切入 `v5.x-stable`，维护 1 年。
> 证据分级：**源码常量**（GitHub `ant-design/ant-design@master`、npm 6.7.5 包）> **规范文档**（ant.design/docs/spec）> **实测推算**（由 token 公式手算/脚本复算，文中标「推算」）。
> 本文面向顺码 3.0 的「机制取证」，不复制其视觉皮相。

## 1. 设计哲学与定位

**一句话**：Ant Design 是「企业级中后台的确定性生产系统」——把色彩、字阶、间距、状态与反馈写成可计算、可组合、可覆盖的令牌与组件语法；v6 没有改视觉语言，而是把底盘换成「纯 CSS 变量 + 语义化 DOM + 可选零运行时」。

| 原则 | 含义 | 落到工程上 |
| --- | --- | --- |
| 确定性 | 设计者确定、用户确定：降低协作熵，跨产品/终端一致 | Seed 令牌是唯一事实源；组件令牌默认只覆盖不派生；8px 网格、固定字阶、固定层级公式 |
| 自然 | 感知自然（布局/色彩取法自然规律）+ 行为自然（场景化、主动服务） | HSB 色板、自然对数(e)字阶、动效遵循自然运动；表单与反馈紧贴发生位置 |
| 克制而有意义 | 色彩、动效、装饰只服务信息传递与结果反馈 | 一个按钮区最多一个主按钮；出场比入场快、不排队；动效三原则「自然/高效/克制」 |

官方四价值观是「自然、确定性、意义感、生长性」；工程上真正被令牌化的是前两条 + 克制，后两条靠模式文档约束（`docs/spec/*`）。

**版本坐标**：
- v4（2019）：Less 变量、32px 控件；主题是编译期常量，无算法层。
- v5（2022）：Seed/Map/Alias + CSS-in-JS；动态主题、嵌套主题、compact 算法。
- v6.0.0（2025-11-22）：CSS 变量默认、全组件语义化 DOM、`zeroRuntime`、React 18+、移除 IE；视觉基线不变。
- 6.7.0（2026-11-04）：集中补无障碍（ARIA、键盘、本地化名称、播报）。
- 6.7.5（2026-12-24）：当前最新；v5 分支进入 `v5.x-stable`，1 年维护窗口（自 2025-11 起）。

## 2. 度量体系

| 维度 | 取值 / 机制（源码与规范） |
| --- | --- |
| 网格 | 基数为 **8**（规范）；实现为 `sizeUnit=4`、`sizeStep=4`，即 **4px 原子 / 8px 主节律**；24 栅格，设计画板 1440；`Row` 的 gutter 默认 0，模板惯用 16/24；响应式 gutter 可按断点对象配置 |
| 间距 | `sizeXXS→XXL` = **4 / 8 / 12 / 16 / 20 / 24 / 32 / 48**；语义别名 `padding`=16、`paddingXS`=8、`paddingSM`=12、`paddingLG`=24、`paddingXL`=32；内容区间距 `paddingContentHorizontal`=16、`Vertical`=12（SM 16/8，LG 24/16）；`controlPaddingHorizontal`=12（SM 8） |
| 圆角 | Seed `borderRadius=6`；派生（分支公式）：`XS`=2、`SM`=4、`LG`=8、`Outer`=4；`headerBorderRadius`=8（Table 头） |
| 字阶 | 主字号 14、行高 22；公式 `size_i = base·e^(i/5)`（i=-1…8），向上/向下取整后再取偶数，`lineHeight=(size+8)/size`；默认 10 档 **12/14/16/20/24/30/38/46/56/68**，行高 **20/22/24/28/32/38/46/54/64/76**（推算）；标题 H1→H5 = 38/30/24/20/16；字重 400/500/600，`fontWeightStrong`=600 |
| 阴影 | 三层柔和阴影：`boxShadow`/`boxShadowSecondary` = `0 6px 16px rgba(0,0,0,.08), 0 3px 6px -4px rgba(0,0,0,.12), 0 9px 28px 8px rgba(0,0,0,.05)`；`Tertiary` = `0 1px 2px rgba(0,0,0,.05), 0 1px 6px -1px rgba(0,0,0,.03), 0 2px 4px rgba(0,0,0,.03)`；Card = `0 1px 2px -2px .16, 0 3px 6px 0 .12, 0 5px 12px 4px .09`（透明度均相对 `colorShadow`） |
| z 层叠 | `zIndexBase=0`、`zIndexPopupBase=1000`；Modal/Drawer 1000；Popover 1030；Dropdown/Select/DatePicker/Mentions 1050；Tooltip/Tour 1070；Image 1080；Message 2010；Notification 2050；Affix 10；**嵌套容器每层 +100（最多 10 层），浮层消费者 +50**；静态 confirm 固定在 2000 |
| 目标尺寸 | 控件高 `controlHeight=32`，`SM=24`（×0.75）、`XS=16`（×0.5）、`LG=40`（×1.25）；`controlInteractiveSize = controlHeight/2`（勾选类 16）；**桌面优先，没有 44/48 触控基线**；粗指针只有「textarea 禁 resize」等两处微调 |
| 断点 | xs 480 / sm 576 / md 768 / lg 992 / xl 1200 / xxl 1600 / xxxl 1920（v6 新增 xxxl）；每档 max = 下一档 min − 1；另有 `screenXXXLMin` 等完整派生 |
| 布局尺寸 | Sider 宽 200 / 折叠 80；Header 高 64（=controlHeight×2）；`paddingInline`=50（=controlHeightLG×1.25）；Footer 内边距 24×50 |

## 3. 令牌架构

**三层 + 组件令牌**：`Seed`（设计意图输入）→ `Map`（`theme.algorithm` 从 Seed 派生）→ `Alias`（面向开发者的语义别名，Map 的再加工）→ `Component Token`（组件级覆盖）。依赖单向；`ConfigProvider theme` 可传 `token`（Seed/Map 覆盖）、`algorithm`、`components`、`cssVar`、`zeroRuntime`；嵌套 `ConfigProvider` 是继承式局部主题。

- **Seed 默认值**（源码 `themes/seed.ts`）：`colorPrimary #1677ff`、`colorSuccess #52c41a`、`colorWarning #faad14`、`colorError #ff4d4f`、`colorInfo #1677ff`、`colorTextBase #000`、`colorBgBase #fff`、`fontSize 14`、`borderRadius 6`、`controlHeight 32`、`lineWidth 1`、`sizeUnit 4`、`sizeStep 4`、`motionUnit 0.1`、`motionBase 0`、`zIndexPopupBase 1000`、`focusOutline true`、`motion true`；13 个预设色（blue/purple/cyan/green/magenta/red/orange/yellow/volcano/geekblue/gold/lime + 已弃用 pink）。
- **色板算法**（`@ant-design/colors`）：HSB 生成 10 阶 = 5 浅 + 主色 + 4 深。`hueStep=2°`（色相 60–240 之间浅色减、深色加，其余相反）、浅色 `saturationStep=0.16`、深色 `0.05`、明度 `brightnessStep1=0.05 / Step2=0.15`；最浅一档饱和度钳在 0.06–0.10。暗色主题按索引 `[7,6,5,5,5,5,4,3,2,1]` 与 `#141414` 混合，比例 `[15,25,30,45,65,85,90,95,97,98]`。
- **中性色（透明度阶梯）**：浅色 `text` 88% / `secondary` 65% / `tertiary` 45% / `quaternary` 25%；`fill` 15/6/4/2%；`border` 在底色上压暗 15、`borderSecondary` 6、`bgLayout` 4。暗色：文字 85/65/45/25%，填色 18/12/8/4%，`bgContainer` 在底色上提亮 8、`bgElevated` 12、`bgSpotlight` 26，边框 26/19（底色 `#000`、文字 `#fff`）。
- **功能色映射**：`colorPrimaryBg=palette[1]`、`BgHover=[2]`、`Border=[3]`、`BorderHover=[4]`、`Hover=[5]`、`colorPrimary=[6]`、`Active=[7]`、`TextHover=[8]`、`Text=[9]`、`TextActive=[10]`；`colorBgMask=rgba(0,0,0,.45)`。暗色把 `colorPrimaryBg` 改为 `colorPrimaryBorder`、hover 改为 `BorderHover`。
- **派生链**：字号 → `fontSizeSM/ LG/ XL`、`fontSizeHeading1..5`、`lineHeight`、`fontHeight=round(lineHeight×fontSize)`；尺寸 → `sizeXXS..XXL`；高度 → `controlHeightSM/XS/LG`；`lineWidthBold=lineWidth+1`；动效 → `motionDurationFast 0.1s / Mid 0.2s / Slow 0.3s`（`motionBase+motionUnit×1/2/3`）；圆角 → 上表分支。
- **Alias 关键值**（`theme/util/alias.ts`）：`colorTextPlaceholder/Disabled=colorTextQuaternary`、`colorTextHeading=colorText`、`colorTextDescription=colorTextTertiary`、`colorIcon=colorTextTertiary`；`lineWidthFocus=lineWidth×3=3px`、`controlOutlineWidth=lineWidth×2=2px`；`opacityLoading=0.65`；`linkDecoration:none`；`padding/margin` 直接映射 size；`fontHeight` 再按新字号重算；`motion:false` 时三个时长全部写 `0s`。
- **运行时主题**：v6 默认所有 token 以 CSS 变量输出，命名规则 `--<prefix>-<kebab-token>`（如 `--ant-color-primary`），组件级为 `--ant-button-color-primary`（`getCompVarPrefix` + `token2CSSVar`）；根作用域类 `css-var-root`，嵌套主题用 `css-var-<useId>` 独立作用域。`theme.useToken()` 返回 `cssVar` 完整变量名；切换主题只改变量不再生成样式。`hashed` 默认仍为 `true`（`:where(.css-xxx)` 隔离）；可选 `zeroRuntime: true` + `@ant-design/static-style-extract` 输出 `antd/dist/antd.css` 类似静态样式。
- **v5→v6 变化**：v5（2022）确立 Seed/Map/Alias + CSS-in-JS 动态主题；v6（2025-11-22）CSS 变量默认、全组件语义化 DOM（`classNames`/`styles` 区域插槽、`start/end` 逻辑方位、`size` 统一 `large/medium/small`）、移除 IE 与 v4 遗留 Less 组件令牌、组件令牌大多改为计算生成、`@container style(--var)` 只作兼容兜底（Firefox 未支持）、`@scope` 推迟到下个大版本。v5→v6 无需 codemod。

```text
Seed   colorPrimary #1677ff · fontSize 14 · borderRadius 6 · controlHeight 32 · sizeStep 4 · motionUnit 0.1
  │  defaultAlgorithm: HSV 10 阶 + 中性 alpha 阶梯 + e 字阶 + size/height/radius/motion
  ▼
Map    colorPrimaryBg #e6f4ff · colorPrimaryHover #4096ff · fontSizeLG 16 · lineHeight 22
       controlHeightLG 40 · borderRadiusLG 8 · motionDurationMid 0.2s · sizeLG 24
  │  formatToken(): 语义别名 + 阴影 + 断点 + 焦点 + 内容内边距
  ▼
Alias  colorText rgba(0,0,0,.88) · colorTextSecondary .65 · lineWidthFocus 3px
       controlOutlineWidth 2px · padding 16 · boxShadow … · screenMD 768
  │  cssinjs: token2CSSVar() 把 camelCase 转为 kebab
  ▼
CSS    --ant-color-primary · --ant-font-size-lg · --ant-button-color-primary（作用域 .css-var-root / .css-var-<id>）
组件   Button / Table / Form 只消费 var(--ant-*)，组件级覆盖写 --ant-button-*
```

## 4. 组件语法

**状态模型**：`hover → active → focus-visible → disabled → loading → error/warning → selected/checked/indeterminate`。焦点环统一 `:focus-visible { outline: 3px solid colorPrimaryBorder; outline-offset: 1px; transition: outline 0s }`。`disabled` 用 `colorTextQuaternary` + `colorFillTertiary` 底。`loading` 用 `opacityLoading 0.65` 或替换图标。错误/警告由 `status="error|warning"` 驱动颜色、图标与 `aria-invalid`。

| 状态 | 来源 | 视觉信号 | 语义 / 属性 |
| --- | --- | --- | --- |
| hover | 指针 | 主色 hover 阶或 `colorFillSecondary` 底 | 不能是唯一入口 |
| active | 按下 | 主色 active 阶 / 更深填充 | 与 hover 分档 |
| focus-visible | 键盘 | 3px `colorPrimaryBorder` 环 + 1px 偏移 | 仅键盘显示 |
| disabled | 业务 | 文字 quaternary + `colorFillTertiary` 底 | 需说明原因（规范） |
| loading | 异步 | `opacityLoading 0.65` / 图标替换 / 禁用 | 超过 2s 必须加载 |
| error / warning | 校验 | `status` 驱动边框/图标/文案 | `aria-invalid=true` + describedby |
| selected / checked | 选择 | `controlItemBgActive` / 主色勾 | 配合 `aria-selected/checked` |

- **Button**：`variant ∈ solid / outlined / dashed / filled / text / link` × `color ∈ default / primary / danger / …`；`shape ∈ default / round / circle`；`size ∈ large / medium / small`（40/32/24）；`block`、`loading`、`ghost` 组合；一个按钮区最多 1 个主按钮；纯图标按钮必须有 Tooltip；按钮内不放两个图标；点击有 Wave（box-shadow 0.4s + opacity 2s）。
- **Input / Select**：`variant ∈ outlined(默认) / borderless / filled / underlined`；`status`、`allowClear`、`showCount`、`maxLength`；Select 多选支持 `maxTagCount`；尺寸随 controlHeight 24/32/40。
- **Form**：默认 `layout="horizontal"`、`colon=true`、`requiredMark=true`（必填星号前置于 label；`requiredMark="optional"` 则改为标「可选」）；`Form.Item` 下边距 `itemMarginBottom=marginLG=24`，垂直布局 label 下内边距 `0 0 8px`，`labelColor=colorTextHeading`，`labelHeight=controlHeight`；规则 `required/type/min/max/len/pattern/validator`，`validateTrigger` 默认 `onChange`（rc-field-form 源码），`validateFirst` 默认 false，支持 `dependencies`、异步校验、`hasFeedback`（校验中 spinner / 成功 ✓ / 失败 ✗ / 警告 !）；错误文案进 `ErrorList`，未通过时给控件写 `aria-invalid="true"` 并把 `${fieldId}_help`（以及 extra）**追加**到原有 `aria-describedby` 之后，`aria-required` 同步；`Form` 级 `scrollToFirstError` 滚动到首个错误字段，`scrollToField` 可命令式定位；`onFinishFailed` 可接错误摘要。
- **Table / List**：`size ∈ large / medium / small`（v6 把 `middle` 更名 `medium`）；单元格内边距 **16/16、12/8、8/8**（`cellPaddingBlock/Inline` 的 `MD/SM` 派生）；虚拟滚动行高公式 `padding×2 + fontHeight(22) + lineWidth(1)` = **55 / 47 / 39px**；三种尺寸的 `cellFontSize` 都是 14（只改留白不改字号）；表头 `colorFillAlter`、悬停行 `colorFillAlterSolid`、选中行 `controlItemBgActive`、1px `colorBorderSecondary`、表头圆角 8；默认 10 条/页、`pageSizeOptions` 10/20/50/100；排序三态（升→降→空）；固定头/列、筛选下拉、`sticky`、`virtual`（需数值 scroll）。规范：时间/状态/操作列不换行，空值用 `–`，卡片一行 ≤4 个，设置项 <7 不分组、7–15 分组、>15 用页签。
- **弹层**：Modal 默认宽 **520**、Confirm 416、遮罩 `rgba(0,0,0,.45)`；Drawer 默认 **378**、`size="large"` 736；Tooltip 进入/离开延迟各 **0.1s**；Popover 可放链接/按钮，Tooltip 只做纯文本说明，Popconfirm 做就近二次确认；浮层层级按第 2 节 z 公式。
- **结果反馈时长**：Message 默认 **3s** 自动消失（顶部居中、距顶 8px）；Notification **4.5s**；Alert 静态常驻、非阻断、默认置顶、不自动消失；规范要求「预计超过 **2s**」的操作立即给加载/进度；**重要失败用对话框，不用轻量 Message**；校验文案紧贴字段、不自动消失。
- **导航**：Layout/Menu/Tabs/Breadcrumb/Steps/Dropdown 为主；选中态用 `controlItemBgActive` + 文本主色；折叠/展开与方向遵循 `start/end`；`ConfigProvider` 可全局注入 `componentSize`。

## 5. 动效规律

| 令牌 | 值 | 典型使用 |
| --- | --- | --- |
| `motionDurationFast` | **0.1s** | `zoom-big-fast`、message 进出、细小状态 |
| `motionDurationMid` | **0.2s** | fade/zoom/slide/move、collapse(height+opacity)、dropdown/select、抽屉遮罩 |
| `motionDurationSlow` | **0.3s** | Modal 内容、Drawer 面板、Tabs 指示条、链接颜色；Notification 高度折叠用 `slow×2=0.6s` 再延迟 `mid=0.2s` |
| 其他 | Wave：`box-shadow 0.4s / opacity 2s`；loading 旋转 1s；Tooltip 延迟 0.1s | — |

曲线（Seed）：`motionEaseOutCirc(0.08,0.82,0.17,1)`、`motionEaseInOutCirc(0.78,0.14,0.15,0.86)`、`motionEaseOut(0.215,0.61,0.355,1)`、`motionEaseInOut(0.645,0.045,0.355,1)`、`motionEaseOutBack(0.12,0.4,0.29,1.46)`、`motionEaseInBack(0.71,-0.46,0.88,0.6)`、`motionEaseInQuint(0.755,0.05,0.855,0.06)`、`motionEaseOutQuint(0.23,1,0.32,1)`。

- **编排**：入场用 `easeOutCirc`（zoom/move）、离场用 `easeInOutCirc`；slide 入场 `easeOutQuint`；fade 默认 `mid`；Modal/Drawer 遮罩与面板同时长；规范明确「**出场更快、整块消失、不排队依次出场**」；动效只用于解释层级、反馈动作、维持上下文（新增行高亮数秒后消退）；不做无意义装饰。

| 场景族 | 入场 | 离场 |
| --- | --- | --- |
| fade（Tooltip / Dropdown / 遮罩） | `fadeIn` 0.2s（Message 用 0.1s） | `fadeOut` 0.2s |
| zoom（Modal / Popover / Select / 图片预览） | 0.2s + `easeOutCirc` | 0.2s + `easeInOutCirc`；`zoom-big-fast` 0.1s |
| slide / move（Drawer / 通知 / 行移动） | 0.2s + `easeOutQuint`（move 用 `easeOutCirc`） | 0.2s + `easeInOutCirc` |
| collapse（Collapse / 高度变化） | height+opacity 0.2s + `easeInOut` | 同时长 |
| 特殊 | Wave 0.4s/2s；Notification 高度 0.6s + 0.2s 延迟 | Tabs 指示条 0.3s |

- **reduced-motion**：`token.motion=false` 把三档时长归零；v6 起 `genNoMotionStyle()` 在 `@media (prefers-reduced-motion: reduce)` 下把 `transition/animation: none` 注入 Button、Checkbox、Switch、Splitter 与全部 fade/zoom/slide/move 工具（**覆盖不完整**，以组件接入为准）；Table/BackTop/Anchor 用 `useReducedMotion()` 跳过滚动动画。它不是全局一刀切，顺码应比它做得更彻底（全局 media 归零 + JS 侧跳过平滑滚动）。

## 6. 信息密度与排版策略

**Compact 算法是一个可组合的纯函数**：`[darkAlgorithm, compactAlgorithm]` 依次生效。它具体改了：

| 项 | 默认 | Compact | 机制 |
| --- | --- | --- | --- |
| `sizeStep` | 4 | **2** | `compactSizeStep = sizeStep − 2`；`sizeUnit` 仍为 4 |
| 间距 XXL/XL/LG/MD/MS/基线/SM/XS/XXS | 48/32/24/20/16/16/12/8/4 | **48/32/16/16/12/8/8/4/4** | 用 compact sizeStep 重算，≤24 档几乎减半 |
| 字号基准 | `fontSize=14` | **`fontSizeSM=12` 当基准** | 重新跑字阶公式 → 10/12/14/16/20/26/32/38/48/58；标题 H1→H5 = 32/26/20/16/14；行高 18/20/22/24/28/34/40/46（推算） |
| `controlHeight` | 32（SM 24 / XS 16 / LG 40） | **28**（SM 21 / XS 14 / LG 35） | `controlHeight − 4` 后再按比例派生 |

```text
默认    space  XXS 4  XS 8   SM 12  base 16  MD 20  LG 24  XL 32  XXL 48
compact space  XXS 4  XS 4   SM 8   base 8   MD 16  LG 16  XL 32  XXL 48
默认    font   SM 12  base 14  LG 16  H5 16  H4 20  H3 24  H2 30  H1 38
compact font   SM 10  base 12  LG 14  H5 14  H4 16  H3 20  H2 26  H1 32
默认    controlHeight 32（SM 24 / XS 16 / LG 40）· 行高 22
compact controlHeight 28（SM 21 / XS 14 / LG 35）· 行高 20
```

Compact **不改**：圆角、线宽、动效、层级、断点、色板。要点：它是「把间距、字号、控件一起缩小」的真紧凑，不是只调容器留白；因此 **顺码不能照搬它的数值**（28px 控件、12px 正文在手套/强光下不可用），但它「密度是算法、可与主题正交组合」的架构值得借鉴。

- **表格密度**：尺寸只改 cell padding（16→12→8），字号恒 14；行高由 `2×padding + 22 + 1` 得出 55/47/39，可按公式反推任意目标行高（如 48 = 2×12 + 22 + 2 或 2×13+22）。
- **数字等宽**：规范（`docs/spec/font`）明确推荐 `font-variant-numeric: tabular-nums`；但 v6 的全局 `resetComponent` 已把该声明注释掉，**不默认强制**，只在具体组件/样式按需使用。顺码应在料号、数量、进度 `cursor/total` 上显式强制。
- **排版克制**：一个系统 3–5 档字阶；只出现 400/500/600；正文/标题对背景 ≥7:1（官方说法，见下节实测）；中文界面没有官方的行宽上限，Ant 自身靠栅格与容器宽度控制。
- **列表与长内容**：表格/列表规范要求状态、时间、操作列不折行；卡片最多一行 4 个；长内容用折叠/省略 + Tooltip；描述型辅助文字用 secondary/tertiary。

## 7. 可访问性

- **键盘与焦点**：所有交互控件 `:focus-visible` 3px `colorPrimaryBorder` + 1px 偏移，仅键盘显示；`lineWidthFocus` 由 Seed 的 `lineWidth×3` 派生；`focusOutline=false` 可关闭（不建议）。Modal/Drawer 基于 rc-dialog 做焦点陷阱、Esc 关闭、关闭后焦点归还；v6.2 起 dialog 面板 `tabIndex=-1`、`focusable.trap`。
- **表单 ARIA**：`Form.Item` 自动 `htmlFor` 关联 label；错误时 `aria-invalid="true"`、`aria-required="true"`；`aria-describedby` 按「控件自有 → `${fieldId}_help` → `${fieldId}_extra`」顺序合并（源码明确先保留组件原有值）；Alert `role="alert"`。
- **对比度实测**（按 Seed/Map 值在 sRGB 下复算）：正文 88% 黑 ≈ **16.5:1**、次级 65% ≈ **7.0:1**（达 AAA）；三级 45% ≈ **3.36:1**、四级 25% ≈ **1.84:1**（不达 4.5，只应做占位/禁用/装饰）；主色 `#1677ff` 上白字 ≈ **4.1:1**（14px 主按钮不达 AA 4.5）；焦点环 `colorPrimaryBorder #91caff` 对白 ≈ **1.74:1**（不达 3:1）；`colorSuccess #52c41a` 对白仅 2.3:1，必须配深色文字或底色而非直接做正文。规范称正文/标题 ≥7:1，上述是默认令牌的真实边界。
- **2026 进展**：6.7.0（2026-11-04）集中修复无障碍——清除按钮 `allowClear.label/tabIndex`、DatePicker/TimePicker 方向键与读屏、装饰性图标 `aria-hidden`、Select 清除按钮焦点环与本地化名称、虚拟滚动选项播报、Table 行选中名称本地化、Pagination 列表语义、Collapse `aria-controls` 与空格键、Slider `ariaDescribedByForHandle`、Splitter 标签；6.7.x 继续补多语言无障碍文案。
- **已知缺口**：Dropdown 焦点不进入菜单、无 `aria-activedescendant`/`aria-haspopup`（#58980）；`variant="borderless"` 输入焦点不可见（#58232，待修）；Tooltip/Popover 默认仅 hover 触发，需配 `trigger={['hover','focus']}`；桌面路线导致 24–32px 目标远低于触控基线；`prefers-reduced-motion` 仅部分组件接入。

## 8. 反模式

1. **一区多主**：一个按钮区放两个以上主按钮；纯图标按钮无 Tooltip；按钮里塞两个图标；危险操作不用 danger/二次确认。
2. **反馈错配**：重要失败用 3s Message（规范明文反对）；琐碎操作用弹窗；Alert 自动消失；错误文案离字段很远、随输入自动消失；超过 2s 仍无加载反馈；滥用全局 loading。
3. **表单说教**：占位符写正确的废话（「请输入姓名」）；标签用生僻词/过长；同一区域用多列误导阅读顺序；禁用控件无原因说明；校验时机在每次按键就报红（默认 `onChange`，对扫码流尤其有害）。
4. **表格/内容堆砌**：时间、状态、操作列折行；空值留白而非 `–`；一行超过 4 张卡片；少于 7 项还硬分组；把所有列都塞进首屏。
5. **令牌通胀**：为每个区域新增组件 token/API 而不先用语义 DOM 插槽；v6 已回撤大量 v4 遗留 Less 组件令牌并改为计算生成——说明「能算出来的不要再配」。
6. **视觉依赖**：只用颜色表达状态；重阴影/卡片套卡片；把 hover 当唯一入口；忽视 `:focus-visible`；用 alpha 文本色叠在不确定的底色上。
7. **动效表演**：离场逐项 stagger、夸张弹跳、装饰性循环动画；动效时长超过用户操作节拍；不响应 reduced-motion。

## 9. 工程代价（零依赖原生可借鉴性）

- **体量**：`antd@6.7.5` npm 解包 **52.26 MB**（含 es/lib/dist/类型），运行时依赖 **47** 个（React、30+ `@rc-component/*`、`@ant-design/cssinjs`、`dayjs`、`@ant-design/colors` 等）；X 另行依赖 antd 6。CSS-in-JS 运行时默认生成 CSS 变量，`zeroRuntime` 可切静态抽取，但需要构建期工具 `@ant-design/static-style-extract`。
- **版本迁移成本**：v5→v6 DOM 结构大改（语义化），依赖内部节点选择器的自定义样式会碎；`size: 'middle'` → `'medium'`；`popupClassName` → `classNames.popup.root`；移除 IE。v6 的语义化插槽（`root/content/...`、`start/end`）本身是降低长期选择器耦合的机制。
- **零依赖可移植（纯函数/常量）**：色板 HSV 步进、字阶 `e^(i/5)` + 偶取整 + 行高 `(size+8)/size`、圆角分支、`controlHeight×0.75/0.5/1.25`、尺寸表、Alias 透明度阶梯、z 偏移公式、focus `3px/1px`、动效 0.1/0.2/0.3 与 8 条曲线、表格行高公式、compact 差值表——全部可以 1:1 写进 `scripts/make-tokens.mjs` 的纯函数，构建期生成静态 CSS 变量，零运行时。
- **不可移植（建议只借思想）**：CSS-in-JS 的运行时注入、rc-* 状态机与虚拟列表、Wave 点击光波（低端 WebView 上 box-shadow 动画成本高）、47 个依赖与 dayjs、`@container style()` 兜底（Firefox 缺口）。

| Ant 机制 | 顺码零依赖落点 |
| --- | --- |
| Seed/Map/Alias 三层 | `tokens/spec.json`（Seed）→ `scripts/make-tokens.mjs` 纯函数（Map/Alias）→ `src/assets/tokens.css` 静态变量 |
| HSV 10 阶 / 暗色混色表 | 可保留现有 OKLCH 生成器，只借「1–10 语义位置」与暗色映射思路 |
| e 字阶 + 行高 `(size+8)/size` | 生成器里的 `font.scale`；行高取整后写入 `--font-*` |
| compact 差值表 | `data-density` 派生（顺码只改容器 padding，不改字号/控件） |
| z 偏移公式 | `--z-pager 5 … --z-dialog 110` 的生成规则 |
| 表格行高公式 | 目录虚拟窗口 `virtual-spacer` 的固定行高与 48px 触控行 |
| 3px 焦点环 + 1px 偏移 | 顺码 `--focus` 3px、offset 2px（已有，偏移更稳妥） |
| 表单 ARIA 契约 / 错误 id | `app.js` 错误摘要与行内错误共享 `id`，`aria-describedby` 追加 |

- **对顺码的结论**：顺码已有 `tokens/spec.json → tokens.css/js` 的构建期管线，比 Ant 的运行时方案更适合离线 WebView；可借鉴的是「算法即纯函数、语义别名、语义化插槽命名、CSS 变量三层」（`--pf-color-*`、`--pf-on-color-*`），不要引入任何 JS 运行时。

## 10. 审美取向与辨识度

- **辨识组合**：`#1677ff` 蚂蚁蓝 + 6px 圆角 + 14/22 字阶 + 32px 控件 + 8px 节律 + 极低透明度的三层柔影 + 1px `#f0f0f0` 细线 + 白底 `#f5f5f5` 布局灰 + 3px 蓝焦点环 + 饱和度克制的绿/红/橙功能色。它被大量中后台沿用，形成极高识别度的「Ant 后台默认皮肤」。
- **审美来源**：柯布西耶模度的「秩序之美」、8 倍双数组；5 音阶与自然律启发的字阶；HSB 自然光变化启发的色板；「克制的色彩」。v5 的 Design Token 与 v6 的 CSS 变量/DOM 语义化都是**工程底盘升级，视觉语言基本不动**——设计语言以「稳定」为美德。
- **两面性**：优点是熟悉、完备、可预期、组件齐全；缺点是**同质化重**（「一眼 Ant」= 一眼通用后台）、柔影与 1px 细线在强光/低质屏上易消失、蓝白对比在车间光照下偏弱、32px 控件与 14px 正文偏小。
- **对顺码的取法**：借它的「数学秩序 + 语义分层 + 状态完备」，不借它的蓝白后台皮、柔影依赖、低对比焦点、小目标。顺码的「准线」应是有仪器感的工业工作台：更强轮廓、更大目标、硬边状态标记、OKLCH 实色，而不是 Ant 的轻投影白卡片。

## 11. 对顺码的可借鉴清单 Top 8

**1. Seed→Map→Alias + 可组合算法**
- 取值：`algorithm: [dark, compact]` 顺序生效；组件令牌默认只覆盖、不派生；「能算出来的不要再配」。
- 用法：把 `tokens/spec.json` 拆成 Seed（8 套色板、密度档、品牌）→ 生成函数 → 语义别名；`comfortable/compact` 两套派生在构建期静态产出，运行时不计算。
- 风险：令牌数量膨胀、别名互相覆盖；需限制 Seed 数量，并保留 `--check` 漂移校验（已有）。

**2. 字阶公式**
- 取值：`base·e^(i/5)` 后取偶；`lineHeight=(size+8)/size`；14→22；H1..H5 = 38/30/24/20/16。
- 用法：以 15px 正文为基准跑同一公式，可得 12/15/18/22/26 档（取偶后），实际只取 12/15/18/22 四档；行高用「字号 + 固定值」换整屏节奏一致（15→23px，1.53，贴近顺码 15/1.55）；标题只用 3 档。
- 风险：CJK 在 1.25–1.33 行高会挤；基准 14 在强光下偏小；需保证行高 ≥1.45（顺码正文 1.55 方向正确）。

**3. 4px 原子 / 8px 主节律**
- 取值：sizeXXS..XXL = 4/8/12/16/20/24/32/48；内容区 16/12、SM 16/8、LG 24/16；compact 的 `sizeStep−2` 差值表。
- 用法：保持 4/8 节拍；为列表/表单/面板定义 `paddingContent*` 三档语义别名，密度只切换这些别名。
- 风险：20px 中间档在 48px 触控行里浪费空间；紧凑档不能动控件高与字号（与 Ant compact 不同）。

**4. 控件高度派生链**
- 取值：`SM=×0.75 / XS=×0.5 / LG=×1.25`；`controlInteractiveSize=controlHeight/2`；`lineWidthFocus=lineWidth×3`、`controlOutlineWidth=×2`。
- 用法：Seed 设 `controlHeight=48` → LG 60；勾选/单选尺寸、焦点环、描边宽度全部由其派生；SM 若等比得 36 不合底线则改为分支取值 44。
- 风险：等比派生会产出 36px 这种不合触控底线的档位；顺码需把「44px 底线」写成生成器的硬断言。

**5. 表单错误契约**
- 取值：`status` 驱动颜色/图标；`aria-invalid=true`；`aria-describedby` 追加 `${id}_help`；`ErrorList`；`validateTrigger=onChange`；`scrollToFirstError`；`hasFeedback` 四态图标。
- 用法：把「错误摘要置顶 + 行内同文案 + 移焦点」升级为统一契约：每字段一个 error id，摘要与行内共用；提交失败先滚到首错再聚焦；`aria-describedby` 合并而非覆盖。
- 风险：扫码流不能每键校验，应改为「扫描提交/失焦」触发，错误在结果区给出稳定错误码；虚拟列表里的 `scrollToFirstError` 需自定义定位。

**6. 表格密度模型**
- 取值：只改 padding（16/12/8）不改字号；行高 = `2×padding + 22 + 1`（55/47/39）；默认 10 条/页；空值 `–`；表头 / hover / 选中各有语义色。
- 用法：用公式定 48px 行（`2×12 + 22 + 2`）；密度档只切 padding 16/12，48px 不变；进度列 `cursor/total` 用等宽数字；表头与工具栏等高（已有）。
- 风险：39px 行不可用于触控；`–` 需配 `aria-label="无数据"`；虚拟列表行高必须与 CSS 严格一致。

**7. 浮层层级公式**
- 取值：基 1000；容器 +100/层（最多 10）；消费者 +50；Tooltip +70；Message/Notification 基 +1000；弹层默认宽 520/416/378（Drawer 736）。
- 用法：把顺码 5/10/20/100/110 扩展为公式化 `sheet-depth × 100` 自动递增，保证「弹层里的弹层」永不打架；底部 sheet 关闭后焦点归还。
- 风险：层级无限叠加会失控；限制同时 ≤2 层弹层；z 值写入令牌并在视觉测试中断言。

**8. 反馈时长与动效令牌**
- 取值：Message 3s、Notification 4.5s、Tooltip 0.1s、>2s 必须给加载、重要失败用对话框；动效 0.1/0.2/0.3s + easeOutCirc/easeInOutCirc；`motion:false` 归零。
- 用法：采纳「>300ms 显示进行态、>2s 显示进度与可取消」；错误永不自动消失；按压缩短 90ms、进入 150–240ms；卡片/弹层进出用 easeOutCirc/easeInOutCirc，其余保持 productive 曲线。
- 风险：Ant 的 3s/4.5s 偏长，顺码已有 90/150/240/280 更合节拍；其 reduced-motion 仅部分覆盖，顺码须全局归零。

## 2030–2040 演进预判

1. **设计系统从「组件库」变为「令牌编译器 + 语义 DOM 协议」**。依据：v6 默认 CSS 变量、`zeroRuntime` + 静态抽取、全组件语义化插槽、React 18 即可运行而视觉不变；2026 年补丁持续把继承值（size/disabled）传入 `classNames/styles` 回调。到 2030，令牌将编译成平台原语（CSS 变量、原生控件属性、跨端 token 文件），React 只是宿主之一，运行时 JS 趋近于零。顺码的「spec.json → 静态 CSS/JS」方向与之同构，应坚持构建期生成。
2. **环境自适应令牌**：密度、目标尺寸、对比、动效将按「指针类型 × 观看距离 × 环境光 × 运动偏好」自动切换。依据：v6 仅有静态 compact 算法、断点与零散的 `prefers-reduced-motion`/`coarse pointer` 规则；WCAG 2.2 把目标尺寸、焦点可见性纳入 AA；Ant 6.7.0 集中补无障碍语义。顺码可在离线设备上用「光感/手套模式/强光模式」直接切换 Seed 的 `contrast` 与 `targetSize` 档，而非仅浅/深色。
3. **设计令牌成为 Agent 生成 UI 的「权限与约束表」**：AI 只能从受限组件目录和令牌允许值里拼界面。依据：Ant Design X 2.0 已把 AI 界面拆成 `x-markdown`/`x-card`（A2UI 声明式目录）/`x-sdk`/`x-skill`；A2UI 以「预定义组件目录 + 数据绑定 + 流式 JSON」替代生成 HTML。到 2030，令牌不再只服务人读样式，还要供模型读取可用值域（字号、行高、对比下限、44px 目标）并拒绝越界输出。
4. **CSS 平台能力吃掉运行时**：`:has`、`@container style()`、`@scope`、CSS Custom Highlight API、锚点定位将逐步被设计系统直接依赖。依据：v6 博客明确把 `@container style()` 当兜底、把 `@scope` 推到下个大版本（Firefox 未支持）；x-markdown 2.11 已用 CSS Custom Highlight API 做无 DOM 变更的流式淡入。到 2030–2040，设计系统的 JS 运行时将薄到只剩状态机，样式与动效回归 CSS；对离线 WebView 而言，这意味着「按设备 WebView 版本分级降级」是长期能力。
5. **「可审计的确定性」进入令牌层**：对比度、触控目标、焦点可见、时延预算、reduced-motion 覆盖会被写成令牌并可 CI 断言。依据：Ant 规范自称正文 ≥7:1，但默认主按钮 4.1:1、焦点环 1.74:1（本次按 token 复算）；6.7.0 大规模补 ARIA；顺码已在 `scripts/audit-contrast.py`、`a11y.cjs` 中实践。到 2030–2040，随无障碍法规与 AI 自动生成界面普及，「设计系统的合规证明」会和令牌一起交付，未通过的 token 组合无法进入构建。

## Sources

- 设计价值观与规范：<https://ant.design/docs/spec/values-cn>、<https://ant.design/docs/spec/introduce-cn>、<https://ant.design/docs/spec/colors-cn>、<https://ant.design/docs/spec/layout-cn>、<https://ant.design/docs/spec/font-cn>、<https://ant.design/docs/spec/motion-cn>、<https://ant.design/docs/spec/dark-cn>
- 模式规范：<https://ant.design/docs/spec/buttons-cn>、<https://ant.design/docs/spec/feedback-cn>、<https://ant.design/docs/spec/data-display-cn>、<https://ant.design/docs/spec/research-form-cn>、<https://ant.design/docs/spec/research-message-and-feedback-cn>
- 主题定制 / 迁移 / v6 CSS：<https://ant.design/docs/react/customize-theme-cn>、<https://ant.design/docs/react/migration-v6-cn>、<https://ant.design/docs/blog/css-tricks-cn>、<https://github.com/ant-design/ant-design/issues/55805>
- 源码（master）：<https://github.com/ant-design/ant-design/blob/master/components/theme/themes/seed.ts>、<https://github.com/ant-design/ant-design/blob/master/components/theme/themes/shared/genFontSizes.ts>、<https://github.com/ant-design/ant-design/blob/master/components/theme/themes/shared/genFontMapToken.ts>、<https://github.com/ant-design/ant-design/blob/master/components/theme/themes/shared/genRadius.ts>、<https://github.com/ant-design/ant-design/blob/master/components/theme/themes/shared/genSizeMapToken.ts>、<https://github.com/ant-design/ant-design/blob/master/components/theme/themes/shared/genControlHeight.ts>、<https://github.com/ant-design/ant-design/blob/master/components/theme/themes/shared/genCommonMapToken.ts>、<https://github.com/ant-design/ant-design/blob/master/components/theme/themes/shared/genColorMapToken.ts>、<https://github.com/ant-design/ant-design/blob/master/components/theme/themes/default/colors.ts>、<https://github.com/ant-design/ant-design/blob/master/components/theme/themes/dark/colors.ts>、<https://github.com/ant-design/ant-design/blob/master/components/theme/themes/compact/index.ts>、<https://github.com/ant-design/ant-design/blob/master/components/theme/themes/compact/genCompactSizeMapToken.ts>、<https://github.com/ant-design/ant-design/blob/master/components/theme/util/alias.ts>、<https://github.com/ant-design/ant-design/blob/master/components/style/index.tsx>、<https://github.com/ant-design/ant-design/blob/master/components/style/motion/util.ts>、<https://github.com/ant-design/ant-design/blob/master/components/table/style/index.ts>、<https://github.com/ant-design/ant-design/blob/master/components/table/InternalTable.tsx>、<https://github.com/ant-design/ant-design/blob/master/components/form/style/index.ts>、<https://github.com/ant-design/ant-design/blob/master/components/form/FormItem/index.tsx>、<https://github.com/ant-design/ant-design/blob/master/components/modal/Modal.tsx>、<https://github.com/ant-design/ant-design/blob/master/components/message/useMessage.tsx>、<https://github.com/ant-design/ant-design/blob/master/components/notification/useNotification.tsx>、<https://github.com/ant-design/ant-design/blob/master/components/tooltip/index.tsx>、<https://github.com/ant-design/ant-design/blob/master/components/drawer/Drawer.tsx>、<https://github.com/ant-design/ant-design/blob/master/components/_util/hooks/useZIndex.ts>
- 色板生成算法：<https://github.com/ant-design/ant-design-colors/blob/master/src/generate.ts>
- 更新日志与无障碍进展：<https://github.com/ant-design/ant-design/blob/master/CHANGELOG.zh-CN.md>（6.0.0 = 2025-11-22，6.7.0 = 2026-11-04，6.7.5 = 2026-12-24）
- 已知无障碍缺口：<https://github.com/ant-design/ant-design/issues/58980>、<https://github.com/ant-design/ant-design/issues/58232>
- 组件文档：<https://ant.design/components/form-cn>、<https://ant.design/components/table-cn>、<https://ant.design/components/pagination-cn>
- npm 包（体量/依赖）：<https://www.npmjs.com/package/antd>（6.7.5：解包 52.26 MB，47 个运行时依赖）
