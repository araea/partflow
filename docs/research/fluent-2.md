# Fluent 2 调研档案（Microsoft）

> 调研日期：2026-12-29 ｜ 样本：Fluent 2 设计站点、`microsoft/fluentui` 的 `@fluentui/tokens` 源码、Fluent UI React v9、Windows 11 Fluent 规范、Power Apps 显示密度文档
> 版本坐标：Fluent 2 是跨平台设计系统（Web/iOS/Android/Windows）；Fluent UI React v9 在 2026-09 约为 9.74.x；Windows 11 的 Mica/Acrylic/Connected Motion 是 Fluent 在 Windows 的实现；Comfortable/Cozy/Compact 是 Power Apps 模型驱动应用的显示密度，不是 Fluent 2 的通用组件属性。

**三个常见口径必须先校正：**

1. **「Elevation/Shadow 16 级」不成立。** Fluent 2 公开的是 6 档阴影 token（2/4/8/16/28/64）加 1 个 `Shadow 1` 图层；Windows 11 另有一套 elevation 数值（1/2/8/16/32/128），每档配 1px 描边。两者都不是 16 级。
2. **83/167/250ms 是 Windows/WinUI 的动效时长**（官方 Motion 表还有 333ms）；**Fluent 2 Web 的时长 token 是 50–500ms**，`cubic-bezier(0.33,0,0.67,1)` 是 Web 的 `curveEasyEase`。不要把两套混成一套。
3. **密度只改间距。** Power Apps 的密度文档只列出 4 个会随密度变化的间距 token（`spacingVerticalS/M/L`、`spacingHorizontalL`）；字体、控件尺寸、图标、目标尺寸都不变，也没有公布 Comfortable/Cozy/Compact 的像素表。

## 1. 设计哲学与定位

**一句话：** 以 token 为单一事实源的跨平台生产力设计系统——中性底色承载高密度信息，品牌色只给主操作与选中，1px 描边和克制的双层阴影建立层级，动效服务于连续、可预测的空间关系。

| 原则 | 含义 | 设计后果 |
| --- | --- | --- |
| 功能优先 Functional | 动效与材质都服务于理解状态、方向和结果，不装饰 | 动作快、可中断；进入/退出有方向；频繁操作不加多余动效 |
| 自然连续 Natural / Connected | 元素在状态间「看起来是同一个东西」：位置、尺寸、层级连续 | Connected animation、页转场、Flyout 从触发点展开；不用夸张回弹 |
| 一致 Consistent（token 驱动） | 同一语义在所有平台取同一个别名 token，换主题只换值 | 三层 token；`FluentProvider` 换主题；Fluent 2 同一套组件跨 Web/移动/Windows |
| 高密度生产力 | 中性 chrome 让内容成为焦点，信息密度靠间距与层级，不牺牲目标尺寸 | 32px 常用控件高度；Comfortable/Cozy/Compact 只改 4 个间距 token；正文 14/20 |

- Fluent 2 把运动原则写成 **Functional / Natural / Consistent / Appealing**；Windows 11 进一步展开为五条：**Connected（连接）、Consistent（一致）、Responsive（响应输入）、Delightful（有目的的惊喜）、Resourceful（复用系统动效）**，强调动画由 WinUI 控件提供，少写自定义。
- Fluent 的视觉不是「玻璃拟态」：Windows 的 Mica 是不透明、只采样一次壁纸的底层材质；Acrylic 只用于临时 light-dismiss 表面（菜单/浮层）。这与 Apple Liquid Glass 的「实时折射功能层」路线不同。
- Fluent 2 的可访问性目标是 **WCAG 2.1 AA 起步**，并在仓库的 Button 等文档中引入 WCAG 2.2 的 24×24 最小目标、焦点外观等要求。

## 2. 度量体系

### 2.1 间距、网格与断点

| 项目 | 取值 / 规则 |
| --- | --- |
| 基础单位 | **4px**（跨平台对应 PT/DP/PX）；文档称 4x system |
| 全局 spacing ramp | sizeNone 0、size20 2、size40 4、size60 6、size80 8、size100 10、size120 12、size160 16、size200 20、size240 24、size280 28、size320 32、size360 36、size400 40、size480 48、size520 52、size560 56 |
| 别名 spacing token | `spacingHorizontal/Vertical`：None 0、XXS 2、XS 4、SNudge 6、S 8、MNudge 10、M 12、L 16、XL 20、XXL 24、XXXL 32；水平/垂直各一套 |
| 离格值 | 2/6/10 是刻意保留的 **icon optical nudge**，用于让图标在 4px 网格上视觉对齐，不用于普通布局 |
| 网格 | columns / gutters / margins / regions；12 栏是常见默认；gutter 必须是 4 的倍数；无通用固定/流式规则 |
| 断点 | small 320–479、medium 480–639、large 640–1023、x-large 1024–1365、xx-large 1366–1919、xxx-large 1920+（官方称为设备/视口尺寸子集，不是完整目标清单） |
| 水平间距取值范例 | 按钮之间 8px；控件与 flyout 8px；控件与标题 8px；控件与 label 12px；内容区之间 12px；表面与文字边缘 16px（Windows 11 内容布局） |
| 目标尺寸 | Fluent 2 Layout：iOS/Web 44×44、Android 48×48；Windows 触控目标 7.5mm 见方（约 40×40 epx）；Fluent UI React Button 文档引用 WCAG 2.5.8 的 24×24 CSS px 最低值 |
| 控件高度 | Fluent 组件常用 small 24 / medium 32 / large 40px；布局文档未把这三档写成全局规范，按组件实现校验 |

### 2.2 圆角（含与 Windows 的差异）

| Token | 值 | 官方站点映射 | 补充 |
| --- | --- | --- | --- |
| `borderRadiusNone` | 0 | 导航栏、tab bar（Windows） | 相接元素（split button 两半）不圆角；贴屏幕边不圆角 |
| `borderRadiusSmall` | 2px | 小徽标；小于 32px 的元素 | 小尺寸控件降为 2px |
| `borderRadiusMedium` | 4px | 按钮、下拉的默认值 | 默认矩形控件；WinUI `ControlCornerRadius` 默认 4px |
| `borderRadiusXLarge` | 8px | 大按钮；弹层/浮层（站点） | WinUI `OverlayCornerRadius` 默认 8px：flyout/dialog；Tooltip 例外用 4px |
| `borderRadius2XLarge` | 12px | sheet、popover | 较大的表面；代码中另有 6/16/24/32/40px 供更大容器 |
| `borderRadiusCircular` | 10000px | 头像/人员 | 50% 等效 |

- 形状语法：矩形是主要形态；circle 只给人物/头像；pill 给 slider track、toggle channel、tag、筛选 chip；beak 给 callout/popover 指向触发源；填充用于强调，描边用于未填充的容器。
- Fluent 2 没有 Apple 式「同心圆角」硬规则；它用「相接处不圆角、贴边不圆角、组件内间隙」避免视觉断裂。

### 2.3 字阶表

| Style | 字重 | 字号 / 行高 | 备注 |
| --- | --- | --- | --- |
| Caption 2 | Regular / Semibold | 10 / 14px | 最小字号，仅次要信息 |
| Caption 1 | Regular / Semibold / Bold | 12 / 16px | 标签、元信息 |
| Body 1 | Regular / Semibold / Bold | 14 / 20px | Web 默认正文 |
| Body 2 | Regular | 16 / 22px | 大正文 |
| Subtitle 2 | Semibold / Bold | 16 / 22px | 小标题；字重与 Body2 区分 |
| Subtitle 1 | Semibold | 20 / 28px | 分组标题（站点表显示 20/26，token 源码为 20/28，以实现为准） |
| Title 3 | Semibold | 24 / 32px | 页面区块标题 |
| Title 2 | Semibold | 28 / 36px | 页面标题 |
| Title 1 | Semibold | 32 / 40px | 大标题 |
| Large Title | Semibold | 40 / 52px | 展示标题 |
| Display | Semibold | 68 / 92px | 品牌/空状态大字 |

- 字体：`fontFamilyBase` = `'Segoe UI', 'Segoe UI Web (West European)', -apple-system, BlinkMacSystemFont, Roboto, 'Helvetica Neue', sans-serif`；`fontFamilyMonospace` = Consolas 等；`fontFamilyNumeric` = Bahnschrift 回退 Segoe UI（数字/表格用）；Windows 11 用 Segoe UI Variable（wght 100–700；opsz 8–36pt 自动光学尺寸）。
- Windows 11 自有 ramp：Caption 12/16；Body 14/20；Body Strong 14/20；Body Large 18/24；Subtitle 20/28；Title 28/36；Title Large 40/52；Display 68/92。**不用 Bold/Italic**，强调用 Semibold；标题句首大写。
- 字重 token：Regular 400、Medium 500、Semibold 600、Bold 700；Windows UI 主要用 Regular/Semibold。

### 2.4 阴影、elevation 与描边

- Fluent 2 阴影 token 都是「ambient（环境）+ key（方向）」两层，数值为：

| Token | 组合值（ambient + key） | 典型映射 |
| --- | --- | --- |
| `shadow2` | `0 0 2px ambient, 0 1px 2px key` | 无描边卡片、按下态按钮 |
| `shadow4` | `0 0 2px ambient, 0 2px 4px key` | 卡片/列表项（深色） |
| `shadow8` | `0 0 2px ambient, 0 4px 8px key` | 悬浮按钮、抬升卡片、命令栏下拉 |
| `shadow16` | `0 0 2px ambient, 0 8px 16px key` | callout、hover card |
| `shadow28` | `0 0 8px ambient, 0 14px 28px key` | bottom sheet、侧导航、抬升 tab bar |
| `shadow64` | `0 0 8px ambient, 0 32px 64px key` | 弹出对话框、面板 |

- 彩色表面不要用中性阴影 ramp，改用 brand shadow：按亮度 `0.2126R + 0.7152G + 0.0722B` 调 opacity（Shadow 1 = `Round(42 − 0.116×L)`，Shadow 2 = `Round(34 − 0.09×L)`）。
- 阴影方向必须一致；小而锐=近，大而软=远；Windows 11 用 **1px 描边替代 key shadow** 勾边，shadow 只补充层级。
- Windows 11 elevation：Layer 1、Control 2（hover 仍 2、pressed 降到 1）、Card 8、Tooltip 16、Flyout 32、Dialog/Window 128；每档 stroke width 1。
- 无公开 z-index token 表；层级由叠层上下文、portal 与 elevation 值共同决定。Windows 是 **base（导航/命令/Mica）+ content（连续内容或卡片）** 两层系统，最多再叠 commanding layer（Mica Alt 场景）。

## 3. 令牌架构

Fluent 2 的 token 分三层，`@fluentui/tokens` 是源头：

| 层 | 示例 | 说明 |
| --- | --- | --- |
| Global | `grey[14]`（#242424）、`brand[80]`、`fontSizeBase300`（14px）、`durationNormal`（200ms） | 上下文无关的原始值；不直接写进组件 |
| Alias | `colorNeutralBackground1`、`colorNeutralForeground1`、`colorBrandBackground`、`spacingHorizontalM`、`borderRadiusMedium`、`shadow4`、`strokeWidthThin`、`curveEasyEase` | 语义 + 主题（light/dark/high-contrast/brand）；组件只消费这一层 |
| Component | 个别组件覆盖（较少） | 组件专用变体；优先用 alias 组合，不要每组件造一套色板 |

**颜色别名分组（官方 Color Tokens 页）：**

- Neutral：`colorNeutralBackground1`–`6`、`colorNeutralForeground1`–`4`、`colorNeutralStroke1`–`3` / `StrokeAccessible` / `StrokeSubtle`、`colorNeutralShadowAmbient/Key`；另有 `colorSubtleBackground`、`colorTransparentStroke`、`colorNeutralForegroundOnBrand` 等。
- Brand：`colorBrandBackground`（含 Static/2/3Static/4Static/Inverted）、`colorBrandForeground1/2/Link`、`colorBrandStroke1/2`、`colorBrandShadowAmbient/Key`。
- Status：`colorStatusDanger/Success/Warning` × Background/Foreground/Stroke（1–3 级，Stroke 用 Border 命名）；Generic Status 用 `colorPalette{Color}...`（red、green、darkOrange、yellow、berry、lightGreen、marigold 及扩展色）——即 Shared 调色板，用于头像、日历、徽标等跨产品组件。
- 状态后缀：`Hover`、`Pressed`、`Selected`、`Disabled`；Rest 为默认名。命名规则 `{category}{Property}{Variant}{State}`，如 `colorNeutralBackground1Hover`。

**代表性取值（light / dark）：**

| 角色 | Light | Dark |
| --- | --- | --- |
| `colorNeutralBackground1` | white / #ffffff | grey[16] / #292929 |
| `colorNeutralForeground1` | grey[14] #242424 | white |
| `colorNeutralForeground2` / `3` / `4` | #424242 / #616161 / #707070 | grey[84] / grey[68] / grey[60] |
| `colorNeutralStroke1` / `Accessible` | grey[82] #d1d1d1 / grey[38] #616161 | grey[40] #666666 / hc 对应色或 grey |
| `colorNeutralBackground1` 状态 | Hover grey[96] #f5f5f5；Pressed grey[88] #e0e0e0；Selected grey[92] #ebebeb | Hover grey[24]；Pressed grey[12]；Selected grey[22] |
| `colorBrandBackground` | brand[80]（仓库默认 #0078d4；Fluent 2 站点 web 主题示例 #0f6cbd） | brand[70]（#106ebe / #115ea3） |
| `colorBrandBackground` 状态 | Hover brand[70]；Pressed brand[40]；Selected brand[60] | Hover brand[80]；Pressed brand[40] 等 |
| `colorStrokeFocus1` / `2` | white / black | black / white |

- 品牌不是固定蓝：`BrandVariants` 是 16 档 ramp（10→160），通过 `createLightTheme(brand)` / `createDarkTheme(brand)` 生成整套主题；默认 web brand ramp 从 #061724（10）到 #ebf3fc（160），常用 80 / 60 / 90。主操作、选中态只引用 `brand[...]`，不写 hex。
- 其他 token 族：spacing（见 2.1）、radius（2.2）、stroke width（Thin 1 / Thick 2 / Thicker 3 / Thickest 4；Web 与移动端略有差异）、shadow（2.4）、duration/curve（第 5 节）、font families / sizes / line heights / weights / `typographyStyles` 组合样式（body1、body1Strong、caption1、subtitle1/2、title1/2/3、largeTitle、display 等）。
- **Fluent UI React v9 的消费方式**：`FluentProvider` 注入主题（token 变 CSS 自定义属性）；`makeStyles`（Griffel）在模块顶层声明样式；`mergeClasses` 合并类名（不要用字符串拼接）；不能写 CSS shorthand，用 `shorthands.*` 或 longhand；内置 `webLightTheme` / `webDarkTheme` / `webHighContrastTheme`；禁用硬编码颜色/px。主题切换只改变量值，不改组件结构。
- **Windows 材质不在这套 token 里**：Mica（不透明、采样一次壁纸、作为 base 层、有 active/inactive 状态）、Mica Alt（更强着色，给 tabbed title bar / commanding layer）、Acrylic（半透明、临时 flyout/菜单/自动补全；社区实现常见参数为 blur≈30px、2% noise；背景/应用内两种 blend）、Smoke（模态黑色压暗）。高对比度、关闭透明效果、省电模式、低端硬件、窗口失活时全部回退实色；不要叠多层丙烯酸，不要在 acrylic 上放 accent 色文字或链接。

## 4. 组件语法

### 4.1 状态与焦点

- 状态序列：Rest → Hover → Pressed → Selected → Disabled；Focus 独立：**控件颜色不变，容器加粗描边**（Windows 部分控件交互时反向变浅，注意平台差异）。
- 焦点指示：`2px solid` + `outline-offset: 2px`（仓库 Focus indicator 文档）；颜色用 `colorStrokeFocus1` + `colorStrokeFocus2` 高对比对（light 下白/黑，dark 下黑/白；high contrast 下 Canvas/Highlight）；`@media (forced-colors: active)` 回退 `ButtonText`/`Highlight`。不要 `outline: none` 而不给替代；`overflow: hidden` 会裁掉外环，必要时用负 offset。
- 禁用：文字/图标可豁免对比，但必须在 tooltip 里说明为什么不可用、如何解锁；`disabledFocusable` 让禁用按钮仍可聚焦以稳定 Tab 顺序（桌面菜单/命令栏用）。
- 动效与按压：按钮按下时 elevation 2→1（Windows），状态过渡用 100ms / `curveEasyEase`（社区实现引用；核心是快、轻、不缩放）。

### 4.2 按钮与操作层级

- `Button` appearance：`secondary`（默认，中性底 + `colorNeutralStroke1` 边）、`primary`（品牌底白字）、`outline`（去掉背景，保留边/字）、`subtle`（静止透明，hover/focus 才出现底）、`transparent`（背景和边都去掉）。
- **每布局只允许 1 个 primary**，放最重要动作，位于其他动作之上/左侧（RTL 相反）；若并列动作超过 2 个且优先级相同，全部用中性底。
- 尺寸 small/medium/large（默认 medium）；shape `rounded` / `square` / `circular`；图标按钮必须有 `aria-label`（或用 Tooltip 关联 label）。
- 按钮用于动作，不用于导航（用链接）；向导 Back/Next 例外。文案用句首大写、动词或动词+名词（"Delete folder"、"Create account"）；对话框按钮直接回答标题（"Delete this file?" → Delete / Cancel）；错误不要用 "OK"，用 "Close"；不要同时给 X 和 Close 按钮。
- 破坏性动作不能拿默认焦点；不要默认聚焦删除类按钮，应把焦点给 Save/Cancel 等安全动作。
- Toggle button：rest=off，selected=on；必须同时表达「当前状态」与「按下后的结果」（文字 + 可见变化）；设置面板里互斥选项用 Switch 而不是 Toggle button。

### 4.3 表单

- `Field` 默认 label 在上方（垂直对齐，便于扫读）；只有空间受限且字段类型/宽度一致时才用水平 label。
- `required` 显示红色星号并让读屏播报；**所有字段都必填时在表单前写一句说明**，不要每行加星；登录/注册两个字段可省略。可选：禁用提交直到全部填写。
- `validationMessage` 在字段下方显示 error/warning/success，配图标（可换图标），消息给下一步或确认有效，简短、不加句号；helper text 在下方解释格式；placeholder 只作简短示例/补充，必须配 label 与 `aria-label`，不能承载关键信息（聚焦即消失）。
- 禁用字段时只禁用输入控件，label、helper、validation 仍保持可读。
- 提交出现多个错误：焦点移到表单顶部的 Message bar，页面滚到可见处，字段内 inline error 与摘要同文案。

### 4.4 列表、菜单与选择

- List：不需要选择时用 `list`；可选择时用 `listbox`/`option`；不要用 `grid` 硬套（部分行没有动作会产生空格子）。单个动作：点击/Enter/Space 触发；多个动作：hover 或 → 出现次动作，Enter/Space 触发焦点动作，←/Esc 返回父项。避免空项/禁用项；层级用 Tree，列用 DataGrid。
- Menu：默认项执行动作或导航；checkbox（多选过滤）与 radio（单选设置）两种选择型；常用项在上、危险项最后；用 group header 与 divider 分组；子菜单尽量少；**最大宽度 300px**，避免长标签换行；次要内容槽只放快捷键。
- Popover：只放非必需、上下文相关的结构化内容，可含交互组件；不要用 popover 承载完成任务所必需的信息；不嵌套；`trapFocus` 会把父级设为 `aria-hidden`，Esc 关闭；复杂内容或需要阻挡页面时用 Dialog。
- Card：容器承载单一概念的信息+动作；header/body/footer/preview 各槽可选；多个动作放按钮/链接，只有一个明确动作可让整卡成为按钮；可选中，但默认无选择指示器；`focusMode` 有 off / no-tab / tab-exit / tab-only，选中卡片必须给 `aria-label` / `aria-labelledby`。

### 4.5 弹层与反馈

- **Dialog**：header（必填标题 + 可选关闭 X）/ body / footer（**最多 3 个动作**）；无 footer 时底部留 24px；header/footer 固定、body 滚动；表单把 `<Form>` 放在 `DialogSurface` 与 `DialogBody` 之间。Modal 点击外部/Esc/footer 关闭；非模态不响应外部点击；Alert dialog 只能由 footer 按钮关闭，仅用于数据丢失/破坏性确认。打开时焦点进第一个可交互元素，modal/alert 焦点陷阱，关闭后回触发控件；**不要嵌套 Dialog**。
- **Drawer**：inline / overlay；位置一致（导航左、通知右）；small（默认）/ medium / large / full；header 必填，footer 可选；overlay 默认模态，不要同时开多个；长流程限 2–3 步，更复杂用专门页面；含输入时关闭前提醒丢失进度。
- **Toast**：无动作时 **7 秒**自动关闭（hover 暂停，无动作 toast 不接键盘焦点）；有动作或进度则常驻到条件满足；body ≤60 字符，按钮 ≤36 字符/1–2 个词；toaster 最多 **4 条**、间距 **16px**；新 toast 从边缘进入并推移旧项；除 info 外用 assertive live region，避免刷屏；**不要用 toast 承载必须完成的动作**，关键消息用 Message bar/Dialog/Field error。
- **Message bar**：intent = info / success / warning / error；body 1–2 句、每行约 100 字符、最多两行、换行不截断；warning/error **必须给按钮或链接**（解决路径），error 阻塞进度；多条按 Error → Warning → Success → Info 堆叠；app 级放在 command bar 之下、侧导航之上；表单提交后焦点移到 message bar；未解决的 warning/error 被关闭后下次会话还会再出现；error/warning assertive，info/success polite。

### 4.6 导航与工具栏

- **Nav**：inline drawer 默认 **260px** 宽；≤640px 用 overlay，≥641px 用 inline；仅支持一层嵌套（NavItem 或 NavCategory + NavSubItem），更深用 Tree；分类可带图标且不可同时是链接；有子项用 chevron，不要移动其位置；不支持 icon-only 布局；次动作常驻 DOM（不能只 hover 出现）；激活指示器在子项激活而分类折叠时显示在分类上。
- **Tablist**：默认水平，可垂直；不滚动、不换行，空间不够用 overflow menu（窄布局可能不如 accordion/dropdown）；首屏默认第一个 tab 激活；标签格式统一（纯文字/文字+图标/仅图标三选一），仅图标需 `aria-label` + tooltip；用 `aria-current` 标识当前项；tab 只用于紧密相关、频繁切换的类别，远距离导航用链接。
- **Toolbar**：不换行；空间不足由 overflow 工具把末尾项折进溢出菜单（菜单项要图标+文字）；用 divider/留白分组，破坏性或改状态的动作远离其他项；多个 toolbar 各自加 `aria-label`；次要 toolbar 要可隐藏。
- **Windows 两层面板**：base（Mica / Mica Alt，承载标题栏/导航/命令）+ content（`LayerFillColorDefaultBrush` 低透明度实色覆盖在 Mica 上，或卡片分段）；Mica 只应用一次，不要应用到单个元素；Mica Alt 用于 tabbed title bar 时再加 commanding layer + content layer。

## 5. 动效规律

### 5.1 Fluent 2 Web（`@fluentui/tokens`）

| Duration token | 值 | 常用映射（工程惯例，非硬性规范） |
| --- | --- | --- |
| `durationUltraFast` | 50ms | 极轻的图标/颜色闪变 |
| `durationFaster` | 100ms | hover/pressed、按钮状态 |
| `durationFast` | 150ms | 小控件展开、toggle |
| `durationNormal` | 200ms | 常规状态/面板变化 |
| `durationGentle` | 250ms | 较大表面、sheet/drawer |
| `durationSlow` | 300ms | 大容器/页面内转场 |
| `durationSlower` | 400ms | 复杂编排 |
| `durationUltraSlow` | 500ms | 最大表面/品牌动效 |

| Curve token | cubic-bezier | 语义 |
| --- | --- | --- |
| `curveAccelerateMax` | `(0.9,0.1,1,0.2)` | 强加速离场 |
| `curveAccelerateMid` | `(1,0,1,1)` | 加速（Windows gentle exit 同值） |
| `curveAccelerateMin` | `(0.8,0,0.78,1)` | 轻加速 |
| `curveDecelerateMax` | `(0.1,0.9,0.2,1)` | 强减速入场 |
| `curveDecelerateMid` | `(0,0,0,1)` | 强减速入场（Windows direct entrance 同值） |
| `curveDecelerateMin` | `(0.33,0,0.1,1)` | 轻减速 |
| `curveEasyEaseMax` | `(0.8,0,0.2,1)` | 大范围柔和进出 |
| `curveEasyEase` | `(0.33,0,0.67,1)` | 标准状态变化（题述曲线） |
| `curveLinear` | `(0,0,1,1)` | 旋转/持续进度 |

- Fluent 2 运动四原则：**Functional / Natural / Consistent / Appealing**；大元素用更长时长；不要让人等；页面级切换用快速淡入淡出而不是滑动大元素（顶部导航场景），容器变化用 container transform，层级用 elevation。
- 编排：**stagger 是默认**，但偏移要短，避免长列表总时长失控；重复内容加载可随机/程序化变化初始间隔；重要元素给更强运动与更长时长，次要元素同步；避免所有元素同时移动造成歧义。
- 可访问动效：提供「no motion」设置（对应 WCAG），时长短、运动自然；避免闪光、突兀运动；把运动限制在焦点元素；用 ARIA live region 播报动态内容，不能只靠动画传达。

### 5.2 Windows 11 / WinUI 动效（另一套口径）

| Purpose | Ease | Timing | 用途 |
| --- | --- | --- | --- |
| Direct Entrance | `cubic-bezier(0,0,0,1)` | 167 / 250 / 333ms | 位置、缩放、旋转入场 |
| Existing Elements | `cubic-bezier(0.55,0.55,0,1)` | 167 / 250 / 333ms | 点对点移动、缩放、旋转 |
| Direct Exit | `cubic-bezier(0,0,0,1)` | 167ms | 位置/缩放/旋转离场，必须同时 fade |
| Gentle Exit | `cubic-bezier(1,0,1,1)` | 167ms | 柔和离场（位置、缩放） |
| Bare Minimum | linear | 83ms | 只做透明度 fade |
| Strong Entrance | 3 段：`(0.85,0,0,1)` → `(0.85,0,0.75,1)` → `(0.85,0,0,1)` | 167 / 167 / 333ms | 有弹性的入场（位置/缩放） |

- WinUI ThemeResource 另有 `ControlFasterAnimationDuration` 83ms、`ControlFastAnimationDuration` 167ms、`ControlNormalAnimationDuration` 250ms；题述 83/167/250 即源于此。
- Windows 控件 **不用弹簧、不 overshoot**；强调 connected animation（跨页面保持元素身份）、page transition、animated icon（Lottie）；方向遵循应用层级（顶层页从底部上滑，子页左右滑）。
- 可中断性：Fluent 2 层面没有独立的 interruptible API；工程上靠短时长 + transform/opacity + 连续动画保留速度（类似 Fluent UI 的 motion 组件/React 过渡）实现。动效不得阻塞输入。

## 6. 信息密度与排版策略

- Fluent 为高频生产力设计：默认 body 14/20，caption 12/16，控件高度 32px；比 Apple 的 17pt 正文更紧凑，但仍保持 4.5:1 对比与 24px 最小命中。
- **密度契约（Power Apps 模型驱动）**：Comfortable 是默认、最宽松；Cozy 是「适度收紧」；Compact 是「最紧」。只调整 `spacingVerticalS`（8）、`spacingVerticalM`（12）、`spacingVerticalL`（16）、`spacingHorizontalL`（16）四个别名；其他 spacing、字体、控件尺寸、图标、目标尺寸都不变。不要在代码里复制某档像素值或从 token 值反推密度；三种密度都要验证。
- 行长：Windows 推荐 50–60 字符/行，避免 <20 或 >60；左对齐；标题/正文句首大写；不用全大写；Bold 不属于 Windows ramp，用 Semibold；斜体可读性差，排除。
- 中文：Windows 回退字体为 Microsoft YaHei UI（简体）、Microsoft JhengHei UI（繁体）、Yu Gothic UI（日文）、Malgun Gothic（韩文）；Fluent 2 没有单独 CJK 行高表，中文正文需要单独的 1.5–1.7 行高与更大的最小字号（14px 为底线，12px 只给非关键标签）。
- 数字：`fontFamilyNumeric`（Bahnschrift）与 `tabular-nums`；表格数字列、进度、计数必须等宽或固定列宽；编号/料号可用等宽族（Consolas）或 `font-family-numeric` + tabular。
- 层级：Windows 用 Title/Subtitle/Body 配 12px 间距；空间受限时用 Body Strong 代替 Title、用 Caption 代替更小字号；卡片最多承载一层嵌套内容；空状态/长文本要避免过度卡片化。
- 字体光学：Segoe UI Variable 的 opsz 8–36pt 自动生效；HTML 中使用需显式指定 `"Segoe UI Variable"` 才会启用光学缩放；中文字体没有同等可变轴，需按平台选字体并单独验行高。

## 7. 可访问性

| 维度 | Fluent 2 / Fluent UI 规则 | 工程含义 |
| --- | --- | --- |
| 标准 | 官方 Accessibility 页：组件的目标是 **满足或超过 WCAG 2.1 AA**；参考 WAI-ARIA 与 WCAG 2.1 Techniques | 医疗/工业场景可把 AA 当底线，关键正文加严到 7:1 |
| 对比度 | 正文 ≥4.5:1；大字（>18.5px Bold 或 >24px Regular）≥3:1；交互/非文本（图标、边框等）≥3:1；视频字幕可调对比更佳 | 按钮文字 4.5:1、图标 3:1、所有交互状态都要测；disabled 可豁免 |
| 缩放/重排 | 400% zoom 不出现横向滚动；设计下探到 320px；支持文字 200% 放大不裁切 | 不要用固定高度/绝对定位承载文字；rem/em 与断点一起测 |
| 焦点 | 键盘可达；焦点顺序为从左到右、从上到下的「Z」形；临时 UI（dialog）关闭后焦点不丢失 | dialog 关闭回触发控件；不要 `outline: none` 无替代 |
| 焦点外观 | 2px solid + 2px offset；`colorStrokeFocus1` + `colorStrokeFocus2` 高对比对；high contrast 用 Canvas/Highlight | 对白/黑/品牌/图像底都保持可见；检查 overflow 裁切 |
| 目标尺寸 | Fluent 2 Layout：iOS/Web 44×44、Android 48×48；Windows 7.5mm≈40×40；WCAG 2.5.8 最小 24×24 | 32px 控件需用透明命中区/间距补足；不要缩小图标按钮 |
| 高对比 | `webHighContrastTheme`、`forced-colors` 媒体查询、系统色 CanvasText/Highlight/GrayText | 自定义组件也要写 forced-colors 分支；别在自定义样式里覆盖系统色 |
| 读屏 | 语义角色、`aria-label`/`aria-labelledby`/`aria-describedby`、heading 层级不跳级；动态反馈用 live region；Alert dialog 有专门 role；字段 required 被播报 | error/warning 用 assertive，其余 polite，避免刷屏；无动作 toast 不进焦点 |
| 减少动态 | 提供「no motion」设置；短、自然、限制在焦点元素；避免闪烁与突兀运动；动态内容用 ARIA live 兜底 | 用 `prefers-reduced-motion` 或 app 设置，不只是 0ms |
| 材质 | 官方称 Acrylic 资源已优化文字对比；不要在 acrylic 上放 accent 文字/链接，尤其 14px；自定义 tint/opacity 要复验 | 透明效果关闭/省电/高对比时切实色；不要自造玻璃叠层 |
| 颜色以外 | 不仅靠颜色传达；Shared/Semantic 色要配文字/图形；暗色下 Shared 色会调饱和度/亮度 | 状态四重编码；色板检查色盲模拟 |
| 认知 | 简洁一致的语言、短句、稳定导航、可预测行为；不依赖自动消失的限时 UI（Message bar 不会自动消失） | 关键错误常驻；toast 仅非关键确认 |

- 仓库层面的 Button 文档还引用了 WCAG 2.2 的 2.5.8（Target Size Minimum 24×24）、2.4.7（Focus Visible）、1.4.11（Non-text Contrast）、2.4.13（Focus Appearance ≥2px）、2.4.11（Focus Not Obscured），比 Fluent 2 站点写的 2.1 AA 更新；做审计时以更严者为准。

## 8. 反模式

- 组件里硬编码 hex/px；直接消费 global token；用 `clsx` 或字符串拼接覆盖 Griffel 类名（必须 `mergeClasses`）；在 Griffel 中写 CSS shorthand 而不是 longhand/`shorthands`。
- 一屏多个 primary；超过 2 个同优先级动作还都用品牌填充；按钮当链接做导航；破坏性动作拿默认焦点；错误弹窗用 "OK"；禁用按钮无解释；同时出现 X 和 Close。
- Dialog 嵌套；footer 超过 3 个动作；同时开多个 overlay drawer；过度使用全屏 modal；popover 里放完成任务必需的信息；菜单超过 300px 或层级过深；用 toast 承载必须完成的动作；warning/error 没有解决路径；未解决的警告关闭后不再出现。
- 表单用 placeholder 当 label；禁用输入时连 helper/validation 一起藏掉；水平表单 label 滥用；错误只给红色不写原因；多个错误不把焦点放到摘要。
- Nav 嵌套超过一层（该用 Tree）；icon-only 导航；Tablist 滚动/换行（该用 overflow menu）；tab 用于远距离导航；Toolbar 换行；overflow 项只有图标没文字。
- 阴影堆叠；彩色表面用中性 shadow ramp；把 Fluent 2 Web 的 duration/curve 和 Windows 的 83/167/250、333ms 混用；在 Windows 控件里加弹簧；顶层导航滑动大块内容；所有元素都 stagger。
- 密度调整碰字体/控件尺寸/图标/目标；把密度像素值写死；把 Comfortable 误当最紧（Microsoft 语义中它最宽松）；用 token 值反推用户选了哪档。
- Acrylic 叠 Acrylic；大面积用 desktop acrylic；在 acrylic 上放 accent 文字或下划线链接；把 Mica 应用到单个元素；同一窗口应用多次 backdrop；在 Mica 场景把中间层设成不透明。

## 9. 工程代价（对 Web / 原生 JS 的可借鉴性）

| 机制 | 对顺码（零依赖原生 HTML/CSS/JS）的成本 | 判断 |
| --- | --- | --- |
| 三层 token（global → alias → component） | 低：在 `tokens/spec.json` 中维护两到三层，`make-tokens.mjs` 生成 CSS 变量 | **直接借鉴**；不要把上千克 token 原样搬来 |
| Alias 命名与状态后缀 | 低：`--color-neutral-bg-1-hover` 等 | **借鉴**；能减少散落颜色 |
| 4 个密度 token 契约 | 低：`data-density` 只覆盖 S/M/L 与 HorizontalL | **借鉴**；同时守 48/44 目标底线 |
| 焦点环 2px + 2px + 白黑对 | 低：纯 CSS；`forced-colors` 一行兜底 | **直接借鉴**；强光下可保持 3px，但双色对仍有用 |
| 动效 token（50–500ms + 9 条曲线） | 低：CSS 自定义属性 + transition | **借鉴 Web 一套**；不要混 Windows 的 83/167/250 |
| Dialog/Sheet 语法 | 中：原生 `<dialog>` 给焦点/模态，但动画、返回焦点、未保存确认要自己写 | **借规则，不借 React 组件** |
| Message bar / Toast 规则 | 低：DOM + aria-live；难度在节流与状态机 | **借鉴文案与阈值** |
| Fluent UI React v9 / Griffel | 高：引入 React、构建链、原子 CSS 运行时；与零依赖 WebView 冲突 | **不引入**；只学「token 先生成、组件只消费」 |
| Mica / Acrylic / Smoke | 高：Windows 合成器 API；WebView 无对应能力；`backdrop-filter` GPU 贵 | **不照搬**；实色 + 1px 边框是等价层级 |

- 性能：Fluent 的原子 CSS-in-JS 在构建期抽取可减小运行时；PartFlow 已有静态 `tokens.css`/`tokens.js`，比 Griffel 更轻。不要为了 token 引入运行时样式库。
- 状态复杂度：状态后缀会让 token 数按「角色 × 状态 × 主题 × 对比模式」膨胀；PartFlow 只需为交互控件建状态 token，非交互表面不要做 5 态。
- 高对比：Android WebView 对 `forced-colors`、`prefers-contrast` 的支持不如桌面 Chrome；必须有 app 内「高对比/强光」开关作为兜底。
- 动效：JS 只用 Web Animations API 或 CSS transition，不引入动画库；保持 `transform`/`opacity` 动画，避免 layout thrash；扫码反馈 90–150ms 内完成。
- 透明度：Windows 的 Acrylic 在 WebView 只能 CSS 近似；离线工业场景应直接放弃，用中性层级 + 1px 描边 + 明度差。

## 10. 审美取向与辨识度

- 关键词：**安静、克制、精确、工具感**。大片中性灰/白画布，品牌蓝只出现在主操作、选中、链接；4px 圆角、1px 描边、32px 控件、Segoe UI，整体偏冷、偏「生产力」。
- 识别性来自：4px 网格与 2/6/10 的图标光学修正；状态化的语义颜色（同一个 `colorNeutralBackground1` 派生 Hover/Pressed/Selected）；非常轻的双层阴影 + 1px contour；Windows 的 Mica 壁纸着色、8px overlay 圆角、Connected Motion、elevation 值（2/8/32/128）。
- 与 Apple 的差异：Fluent 不做「内容层之上的实时玻璃」，材质是为了 **让窗口/应用有归属感和焦点**（Mica）与 **让临时浮层轻量**（Acrylic）；信息密度更高，字号更小，品牌色更稳定，动效更直、更短、没有弹簧（Windows）。
- 对顺码的启示：借「中性底色 + 单一品牌强调 + 1px 描边 + 状态化颜色 + 密度只动间距」这套生产力的克制；不要借默认冷蓝、14px 小正文、32px 控件在强光/戴手套场景的不足；把它改成「高对比、48px、实色、少阴影」的工业版本。

## 11. 对顺码的可借鉴清单 Top 8

1. **三层 token + 状态后缀命名**：global 值 → alias 语义（`colorNeutralBackground1`、`spacingHorizontalM`、`borderRadiusMedium`）→ 组件；状态用 `Hover` / `Pressed` / `Selected` / `Disabled` 后缀，focus 独立。用法：把 `tokens/spec.json` 拆成 `global` 与 `alias` 两段，`make-tokens.mjs` 生成 `--color-*` 变量，组件 CSS 只引用 alias；风险：token 数量膨胀，小型应用无需为每个表面建 5 态；只给按钮、行、输入建状态。
2. **语义色矩阵 + 双色焦点对**：Neutral Background 1–6、Foreground 1–4、Stroke 1–3 + `StrokeAccessible`；Brand 只用于主操作/选中；Status 用 Danger/Success/Warning；焦点用 `colorStrokeFocus1/2`（light 白/黑、dark 黑/白）。用法：PartFlow 8 套色板的角色层改成 `bg-1..3 / fg-1..3 / stroke / accent / focus-1/focus-2`，审计脚本按状态组合检查；风险：状态色在强光下互相接近，必须保留图标/文字；双色焦点环在深色/彩色底要实测。
3. **4-token 密度契约**：只让 `spacingVerticalS/M/L` 与 `spacingHorizontalL` 随 `data-density` 变化（基准 8/12/16/16px）；字体、图标、控件高度、目标尺寸不变。用法：目录行、表单、卡片内边距分 Comfortable/Compact 两档，48px 行高与 44px 目标不动；风险：官方没有给出各档像素值，需自行定义并做 48px 底线验证；不要把密度做成字号缩放。
4. **焦点环 2px + 2px 偏移 + 强制色兜底**：`:focus-visible { outline: 2px solid var(--focus-1); outline-offset: 2px; box-shadow: 0 0 0 2px var(--focus-2); }`；`@media (forced-colors: active)` 用系统色；`overflow: hidden` 不裁外环。用法：在浅色/深色/彩色头图上都跑焦点可见性检查；风险：PartFlow 现用 3px 单色环在强光更稳，可保留 3px 宽度但增加内外双色对；阴影式焦点环性能不如 outline。
5. **反馈语法：Message bar + Toast 的硬阈值**：错误/警告必须有按钮或链接，error/warning 用 assertive live，表单提交把焦点移到摘要，未解决警告关闭后下次仍出现；toast 无动作 7s 自动关、最多 4 条、间距 16px、正文 ≤60 字符、动作 ≤36 字符、绝不承载必须完成的动作。用法：扫码校验失败用顶部 Message bar（带「重新扫描/查看原因」），普通成功用短 toast 或状态条；风险：逐件扫码高频报错会让 assertive 刷屏，必须节流/合并；toast 限时不符合认知无障碍，关键错误常驻。
6. **Dialog 语法 + 按钮优先级**：必填标题、header/footer 固定、footer ≤3 个动作、modal 焦点进第一个可交互元素并在关闭后回触发控件、不嵌套；每布局 1 个 primary，>2 个等优先级全用中性，按钮文案直接回答标题（"删除本件？"→ 删除/取消），破坏性动作不拿默认焦点。用法：底部面板确认用原生 `<dialog>`；扫码确认页只保留一个 primary；风险：原生 `<dialog>` 的返回焦点/未保存确认要手写；`showModal()` 的焦点行为在旧 WebView 需测试。
7. **Fluent 2 Web 动效 token**：时长 50/100/150/200/250/300/400/500ms；`curveEasyEase (0.33,0,0.67,1)` 标准状态、`curveDecelerateMid (0,0,0,1)` 入场、`curveAccelerateMid (1,0,1,1)` 离场、`curveEasyEaseMax (0.8,0,0.2,1)` 大表面、`curveLinear` 进度。用法：按下 100ms、开关/分段 150ms、sheet 250ms、页面 300ms；`prefers-reduced-motion` 下改为 fade/直接落位；风险：不要把 Windows 的 83/167/250/333 和这套混用，也不要引入 Windows 的 no-spring 规则与 Web 曲线叠加；高频扫码不播超过 150ms 的动画。
8. **两层面板 + 1px 轮廓 + elevation 阶梯**：base（导航/命令）与 content 两层；1px 描边负责边界，阴影只补充层级；Windows elevation：layer 1、control 2（pressed 1）、card 8、tooltip 16、flyout 32、dialog 128；阴影 token 只用 2/4/8/16/28/64 六档；彩色表面用 brand shadow 的亮度公式，不套中性 ramp。用法：强光下用 1px 高对比描边 + 明度差替代大阴影，只有 `<dialog>` 用一层 `shadow16/28`；风险：强光/低端屏阴影几乎不可见，必须保证描边本身 ≥3:1；elevation 数值不是 z-index，不要拿它当 CSS `z-index` 用。

## 2030–2040 演进预判

1. **Token 从「主题 + 状态」扩展到「上下文层」**。依据：Power Apps 已经用运行时 token 解析显示密度（只调 4 个间距 token），`FluentProvider` 用 CSS 自定义属性注入主题，Windows Mica/Acrylic 会因省电、低端硬件、失活自动回退。预判到 2030 年代前半，主流系统会形成四层 token：global → alias → component → context（密度、输入方式、环境光、对比度/透明度偏好、性能档），组件不再自己判断设备。
2. **动效收敛为「物理连续 + 无动效分支」的统一模型**。依据：Windows 用 Connected Animation 保持元素身份、禁止 overshoot；Fluent 2 用「Natural/Consistent」与 stagger/choreography；WCAG 要求 no-motion。预判固定 duration token 会退为兼容层，新 API 以距离/速度/层级为参数，并默认生成 reduced-motion 版本；跨平台差异（弹簧 vs 无弹簧）会由用户「运动强度」偏好统一。
3. **材质成为运行时能力预算，而不是视觉风格**。依据：Mica/Acrylic 在关闭透明效果、电池节能、低端硬件、高对比模式下全部回退实色；Acrylic 有 GPU 耗电警告；Apple 也在 iOS 27 把透明度做成可调并受 Reduce Transparency 覆盖。预判 2030 年代设计系统会定义「material budget」：同一语义表面按 GPU/电量/环境光/无障碍自动降级为实色、半透明或模糊，设计师只声明层级意图。
4. **密度与可访问性组合成为可验证的产品配置**。依据：Fluent 2 要求 320px、400% zoom、200% 文字不裁切；Power Apps 把密度做成用户/应用级偏好；WCAG 2.2 已把目标尺寸、焦点外观写成定量标准，WCAG 3.0 草案转向更感知化的对比度模型（APCA）。预判 2030 年代审计会从「单页截图」转为「模式 × 密度 × 缩放 × 输入方式」的组合矩阵，设计系统自带验证器。
5. **代理式 AI 界面被标准化为「意图层 + 确定性控制层」**。依据：微软已发布面向 Copilot 的 Fluent 组件与 MCP 应用 UX 指南（如内联小组件/展开视图的密度选择），但多数仍在 preview；Windows 的 Connected/Resourceful 原则强调复用系统控件而不是自定义动画。预判 2030 年代设计系统会增加 AI 组件的通用状态：来源/引用、置信度、可编辑计划、确认、撤销与审计轨迹；在高风险工业流程里，AI 只能作为建议层，最终确认仍由确定性的按钮/扫码完成。

## Sources

- Fluent 2 基础规范：https://fluent2.microsoft.design/ · https://fluent2.microsoft.design/layout · https://fluent2.microsoft.design/typography · https://fluent2.microsoft.design/color · https://fluent2.microsoft.design/color-tokens/ · https://fluent2.microsoft.design/design-tokens
- Fluent 2 动效/材质/无障碍：https://fluent2.microsoft.design/motion · https://fluent2.microsoft.design/accessibility · https://fluent2.microsoft.design/elevation · https://fluent2.microsoft.design/shapes · https://fluent2.microsoft.design/get-started/whatisnew/
- Fluent 2 组件用法（一）：https://fluent2.microsoft.design/components/web/react/core/button/usage · https://fluent2.microsoft.design/components/web/react/core/dialog/usage · https://fluent2.microsoft.design/components/web/react/core/field/usage · https://fluent2.microsoft.design/components/web/react/core/input/usage · https://fluent2.microsoft.design/components/web/react/core/menu/usage · https://fluent2.microsoft.design/components/web/react/core/messagebar/usage · https://fluent2.microsoft.design/components/web/react/core/toast/usage · https://fluent2.microsoft.design/components/web/react/core/searchbox/usage
- Fluent 2 组件用法（二）：https://fluent2.microsoft.design/components/web/react/core/nav/usage · https://fluent2.microsoft.design/components/web/react/core/tablist/usage · https://fluent2.microsoft.design/components/web/react/core/list/usage · https://fluent2.microsoft.design/components/web/react/core/drawer/usage · https://fluent2.microsoft.design/components/web/react/core/popover/usage · https://fluent2.microsoft.design/components/web/react/core/toolbar/usage · https://fluent2.microsoft.design/components/web/react/core/card/usage · https://fluent2.microsoft.design/components/web/react/
- Fluent UI React v9 文档与 Storybook：https://react.fluentui.dev/ · https://storybooks.fluentui.dev/react/llms/components-button-button.txt · https://storybooks.fluentui.dev/react/llms/concepts-developer-accessibility-components-button.txt
- `@fluentui/tokens` 源码：https://github.com/microsoft/fluentui/tree/master/packages/tokens/src · https://github.com/microsoft/fluentui/blob/master/packages/tokens/src/global/spacings.ts · https://github.com/microsoft/fluentui/blob/master/packages/tokens/src/global/fonts.ts · https://github.com/microsoft/fluentui/blob/master/packages/tokens/src/global/typographyStyles.ts · https://github.com/microsoft/fluentui/blob/master/packages/tokens/src/global/borderRadius.ts · https://github.com/microsoft/fluentui/blob/master/packages/tokens/src/global/durations.ts · https://github.com/microsoft/fluentui/blob/master/packages/tokens/src/global/curves.ts · https://github.com/microsoft/fluentui/blob/master/packages/tokens/src/global/strokeWidths.ts
- Token 实现细节：https://github.com/microsoft/fluentui/blob/master/packages/tokens/src/utils/shadows.ts · https://github.com/microsoft/fluentui/blob/master/packages/tokens/src/alias/lightColor.ts · https://github.com/microsoft/fluentui/blob/master/packages/tokens/src/alias/darkColor.ts · https://github.com/microsoft/fluentui/blob/master/packages/tokens/src/alias/highContrastColor.ts · https://github.com/microsoft/fluentui/blob/61586e49e60119a80ab34ea3613997683fbe1384/apps/public-docsite-v9-headless/src/Accessibility/FocusIndicator.mdx
- Microsoft Learn — Windows 11 Fluent：https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/motion · https://learn.microsoft.com/en-us/windows/apps/design/style/mica · https://learn.microsoft.com/en-us/windows/apps/design/style/acrylic · https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/typography · https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/layering · https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/geometry
- Microsoft Learn — 布局/目标/密度：https://learn.microsoft.com/en-us/windows/apps/design/basics/content-basics · https://learn.microsoft.com/en-us/windows/apps/develop/input/guidelines-for-targeting · https://learn.microsoft.com/en-us/power-apps/developer/component-framework/fluent-modern-theming · https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/materials · https://learn.microsoft.com/en-us/plugins/plugin-mcp-apps-ui-guidelines
- W3C：WCAG 2.1 https://www.w3.org/TR/WCAG21/ · WCAG 2.2 Target Size (Minimum) https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html · WCAG 3.0 Working Draft https://www.w3.org/TR/wcag-3.0/
