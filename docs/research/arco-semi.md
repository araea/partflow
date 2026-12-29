# Arco Design + Semi Design 调研档案（字节系双中后台体系对比）

> 调研日期：2026-12-29。样本：`arco-design/arco-design`（`main`，当日克隆：`components/style/theme/{global,default,css-variables}.less`、`components/style/theme/color/colors.less`、`components/{Button,Input,Table,Modal,Grid,Drawer}/style/*`、`site/docs/theme.zh-CN.md`、`site/docs/designlab/guideline.zh-CN.md`）；`DouyinFE/semi-design`（`main`，当日克隆：`DESIGN.md`、`packages/semi-theme-default/scss/{variables,global,animation,_palette,_font}.scss`、`packages/semi-foundation/{button,modal,table,input}/variables.scss`、`content/basic/{tokens,grid}/index.md`、`content/start/introduction/index.md`）。
> 证据标记：**A**＝源码/官方文档原文；**B**＝官方站点转述/权威二手；**C**＝本档案推算（对比度等）。

## 0. 速览对比

| 维度 | Arco Design | Semi Design |
| --- | --- | --- |
| 出身 / 定位 | 字节 GIP UED + 基础架构前端，面向中后台 Web（React/Vue），MIT | 抖音前端 + MED 产品设计，面向中后台「设计系统 + 50+ 组件 + DSM 主题平台」，MIT |
| 自我表述 | 清晰、一致、韵律、开放（Clear / Consistent / Rhythmic / Open）〔B〕 | 「不变与多变」：稳定优质的默认基础 + 充分开放的自定义〔A〕 |
| 默认主色 | ArcoBlue `#165DFF`（primary-6） | `#0064FA`（蓝 5 档；暗色 `#54A9FF`）〔A DESIGN.md〕 |
| 色板 | 13 色相 × 10 档 + 灰 10 档（`#f7f8fa`…`#1d2129`）+ 20 个数据色〔A〕 | 16 色相 × 10 档 = 160 色，灰 1…10 + white/black〔A〕 |
| 中性文本 | 实色四档：neutral-10/8/6/4 = `#1D2129`/`#4E5969`/`#86909C`/`#C9CDD4` | 透明度四档：text-0 = 100%，text-1 = 80%，text-2 = 62%，text-3 = 35%〔A〕 |
| 表面层级 | bg-1…5（暗色 `#17171a`→`#373739`）+ fill-1…4 + border-1…4 | bg-0…4（暗色 `#16161A`→`#4F5159`）+ fill-0…2 + border〔A〕 |
| 暗色切换 | `body[arco-theme='dark']` + CSS 变量整体替换〔A〕 | `body[theme-mode='dark']`；局部 `.semi-always-dark`〔B，官方文档〕 |
| 主题定制路径 | Less 粒子变量 `modifyVars` / Design Lab 改粒子变量→发布 npm 主题包→CSS 自定义属性 | DSM 编辑 → 发布 npm 主题包 → semi-theme-loader（webpack/vite/rspack）注入 SCSS + `--semi-*` |
| 默认控件高 | mini 24 / small 28 / default 32 / large 36〔A〕 | small 24 / default 32 / large 40〔A〕 |
| 圆角 | 0 / 2 / 4 / 8 / 50%（radius-small 2 用于按钮、输入框；medium 4 用于 Modal/Table） | 3 / 3 / 6 / 12 / 50% / 9999（控件 3、菜单 6、弹窗卡片 12） |
| 间距基数 | 4px 基（含 2px、6px、10px 半步） | 0, 2, 4, 8, 12, 16, 20, 24, 32, 40（10 档） |
| 字体 | Inter 置顶 + PingFang SC/微软雅黑；字号 56→12；行高 1.5715 | Inter + PingFang SC/微软雅黑；12/14 + 标题 16–32；字重 200/400/600 |
| 动效 | 0.1–0.5s 五档 + 标准/过冲/减速/加速/线性五曲线 | 动效是主题能力：默认 0ms，启用后 50–500ms 六档 |
| 密度机制 | 无 density 令牌；组件 size + Table 四档 padding | 无 density 令牌；控件 24/32/40 + Table 三档 padding（16/12/8） |
| z-index | 显式令牌：popup 1000 / drawer·modal 1001 / message·notification 1003 | 显式令牌：portal 1 / affix 10 / table-fixed 101 / modal 1000 / toast 1010 / popover 1030 / dropdown 1050 / tooltip 1060 / image-preview 1070 / drag 2000 |
| 特色 | 9 方向阴影、方向化 `shadow1-up/down/...`、组件 token 文件 66 个 | AI 颜色族、`color-shadow` 拟描边、20 个数据色、i18n 20+ 语言与 RTL |
| 工程栈 | Less + `@arco-design/color` 生成色板 + CSS Custom Properties（不兼容 IE） | SCSS + CSS 变量 + `@layer semi`（Semi Next）+ 主题 loader |

## 1. 设计哲学与定位

**Arco —— 一句话**：把 400 行「粒子变量」当作唯一源头，组件库只是这套变量的一种最佳实践。

1. **粒子优先**：颜色、字体、边框、阴影、尺寸先成为平台资产（Design Lab「粒子变量」），组件按 token 文件逐组件引用〔A，guideline〕。
2. **中后台密度**：默认控件 32px、表格单元格 9px 纵内边距、12–14px 字号，为「一屏看更多行」服务。
3. **开放的定制链路**：改粒子变量 → 实时预览 → 发布 npm 主题包；组件级 `token.less` 可再做细粒度覆盖。

**Semi —— 一句话**：默认给到经过抖音/剪映/飞书等业务验证的「连贯语言」，但把变量分层解开，让每个品牌都能一键换肤且自动获得深色模式。

1. **不变与多变**：默认基础（组件交互、可访问基线）不妥协；表现层（颜色/圆角/字体/阴影）全部 token 化可替换〔A，introduction〕。
2. **语义表面优于装饰**：用 bg-0…4 / fill-0…2 / border 描述「层级与填充」，而不是让业务挑灰阶；深色模式靠背景色明度区分层级〔A，tokens 文档〕。
3. **主题即产品**：DSM 配置 → npm 主题包 → 构建 loader 注入；「即使不了解 CSS 也可通过主题编辑器产出品牌主题」〔A〕。

## 2. 度量体系

### 2.1 Arco〔A〕

| 类别 | 取值（px） |
| --- | --- |
| `--size-1…50` | 4, 8, 12, …, 200（4 的倍数，共 50 档） |
| 控件高 | mini 24 · small 28 · default 32 · large 36（`size-mini…large` = size-6…9） |
| spacing 1…22 | 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 36, 40, 48, 56, 60, 64, 72, 80, 84, 96, 100, 120 |
| 圆角 | 0 / 2（small）/ 4（medium）/ 8（large）/ 50% |
| 阴影 | `shadow-special: 0 0 1px rgba(0,0,0,.3)`；1/2/3 档 × 9 方向（如 `shadow1-down: 0 2px 5px 10%`、`shadow2-down: 0 4px 10px 10%`、`shadow3-down: 0 8px 20px 10%`） |
| 透明度 | 0,10%,20%,…,100% 共 11 档 |
| 字阶 | display 56/48/36 · title 24/20/16 · body 14/13/12 · caption 12；字重 100–900 全档 |
| 行高 | `@line-height-base: 1.5715`（14px → 22px） |
| 断点 | xs <576 · sm ≥576 · md ≥768 · lg ≥992 · xl ≥1200 · xxl ≥1600 · xxxl ≥2000；24 栅格 |
| z-index | popup-base 1000 · affix 999 · popup 1000 · drawer/modal 1001 · message/notification/image-preview 1003/1003/1001 |

- 色板生成：`colors.less` 里每个色相只写 `@x-6` 基准色，`color-palette(@x-6, n)` 由 `@arco-design/color` 的 `generate(color, { index, dark })` 在构建期算出 1–10 档；品牌主色取 6 档，hover 5 档，active 7 档〔A，`palette.js` + `Button/style/token.less`〕。
- 灰阶：gray-1 `#f7f8fa`、2 `#f2f3f5`、3 `#e5e6eb`、4 `#c9cdd4`、5 `#a9aeb8`、6 `#86909c`、7 `#6b7785`、8 `#4e5969`、9 `#272e3b`、10 `#1d2129`。

### 2.2 Semi〔A〕

| 类别 | 取值（px） |
| --- | --- |
| 间距 | 0, 2, 4, 8, 12, 16, 20, 24, 32, 40（none / super-tight / extra-tight / tight / base-tight / base / base-loose / loose / extra-loose / super-loose） |
| 控件高 | small 24 · default 32 · large 40 |
| 图标 | 8 / 12 / 16（默认）/ 20 / 24 |
| 圆角 | extra-small 3（checkbox 内圆角）· small 3（按钮/输入/标签/Tab）· medium 6（下拉/树节点）· large 12（Modal/Card/Popover）· 50% · 9999 |
| 阴影 | 仅 `--semi-shadow-elevated`：亮 `0 0 1px rgba(0,0,0,.3), 0 4px 14px rgba(0,0,0,.1)`；暗 `inset 0 0 0 1px rgba(255,255,255,.1), 0 4px 14px rgba(0,0,0,.25)`；另有 `--semi-color-shadow: rgba(0,0,0,.04)` 模拟 Table 描边 |
| 字阶 | small 12 · regular 14；Header 6→1 = 16/18/20/24/28/32（行高 22/24/28/32/40/44）；正文 14/20，标签 12/16 |
| 字重 | 200 / 400 / 600 |
| 断点 | xs <576 · sm ≥576 · md ≥768 · lg ≥992 · xl ≥1200 · xxl ≥1600；24 栅格，gutter 推荐 (16+8n) px |
| z-index | portal 1 · affix/badge/backtop 10 · table-fixed 101 · modal/mask 1000 · toast/notification 1010 · popover 1030 · dropdown 1050 · tooltip 1060 · image-preview 1070 · drag 2000 |

## 3. 令牌架构

### Arco：粒子变量 → 组件 token → CSS 自定义属性

- **全局粒子变量**（`global.less`，393 行）：边框宽（0–5px）、线型、圆角、阴影距离、size-1…50、spacing-1…22、shadow 三档九向、opacity 11 档、fontSize 十档、fontWeight 全档、primary/success/warning/danger/link 五族 10 档、gray 10 档、语义 text-1…4 / fill-1…4 / border-1…4、20 个 data 色。
- **组件 token**（66 个 `components/*/style/token.less`）：每个组件把状态（`_hover`/`_active`/`_disabled`）与尺寸（mini/small/default/large）全部展开成 Less 变量，再映射到 CSS 自定义属性（`--primary-6` 等，默认前缀 `arco-`，由 `@arco-cssvars-prefix` 控制）〔A〕。
- **暗色**：`body[arco-theme='dark']` 整块替换语义变量：bg-1…5 `#17171a/#232324/#2a2a2b/#313132/#373739`、border `#333335`、text 白 90/70/50/30%、fill 白 4/8/12/16%、primary-light 20/35/50/65% alpha、mask 60%〔A，`global.less`〕。
- **主题发布**：Design Lab 配置「基础样式（颜色、字体、边框、阴影、尺寸）+ 组件样式」，发布为 npm 主题包；官方明确本质是 CSS Custom Properties，不兼容 IE（需 postcss 插件消变量）〔A，theme.zh-CN.md〕。

### Semi：基础色 → 功能色 → 语义别名 → 组件 token

- **基础色**：16 色相 × 10 档 = 160 色，可在 DSM 配置品牌色后动态生成；white/black 以 RGB 三元组存储（`--semi-white`、`--semi-black` 供 alpha 合成）〔A〕。
- **功能色**：primary / secondary / tertiary / info / success / warning / danger / **AI（general 渐变、purple、background-top/bottom）**，每个功能色带 `-hover/-active/-disabled`；AI general 是 `linear-gradient()`，只能作 `background-image`〔A，tokens 文档〕。
- **语义别名**：text-0…3（100/80/62/35%）、bg-0…4、fill-0/1/2（亮 5/9/13%，暗 12/16/20% 白）、border（`rgba(grey-9,.08)`）、disabled-{text,border,bg,fill}、static（不随主题切换）、shadow。
- **组件 token**：`packages/semi-foundation/<组件>/variables.scss` + `animation.scss` + `cssVariables.scss`（如 Button 的 209 行变量），输出 `--semi-button-*`，运行时可被业务同名牌覆盖。
- **主题链路**：DSM → npm 主题包 → `semi-theme-loader`（webpack/vite/rspack）在构建期替换 SCSS 变量并产出 CSS 变量；暗色 `[theme-mode='dark']` 一键切换；文档强调「暗色模式必须用颜色变量，禁止写死 hex」〔A〕。Semi Next（社区多框架版）用 `@layer semi` 包住组件样式，业务非分层 CSS 自动优先〔B〕。
- **令牌规模**：官方称「数千个设计变量」分层梳理，可按全局→组件级定制〔A，introduction〕。

## 4. 组件语法

### 4.1 状态

- **Arco**：每类组件 token 按 `_hover` / `_active` / `_disabled` 后缀展开；primary 按钮 hover=primary-5、active=primary-7、disabled=light-3；outline/primary 等变体共用同一状态矩阵。焦点态未在 Button token 中单列（属浏览器默认/组件内部）。
- **Semi**：交互状态用 `-hover` / `-active` / `-disabled` 功能色，或中性场景用 fill：`fill-0`（默认）→ `fill-1`（悬浮）→ `fill-2`（按压）；禁用 = `disabled-bg` + `disabled-text`（35%）。焦点态：输入类 `focus` 背景回 fill-0 + 1px `--semi-color-focus-border` 主色描边〔A，DESIGN.md〕。

### 4.2 变体与尺寸

- **Arco Button**：type = primary / secondary / dashed / outline / text；status = default / warning / danger / success；size = mini 24 / small 28 / default 32 / large 36；圆角 2px；水平内边距 11/15/15/19；字号 12/14/14/14；图标间距 4/6/8/8。
- **Arco Input**：24/28/32/36；圆角 2px；水平内边距 8/12/12/16；「灰底无边框」的面性设计，字号 14（mini 12）。
- **Semi Button**：type = primary / secondary / tertiary / warning / danger；theme = light / solid / borderless；size 24/32/40；圆角 3px；默认 padding 上下 6、左右 12；large 上下 10、左右 16；图标按钮 height=width；loading 旋转 600ms（自定义图标 1600ms）。
- **Semi Input**：height 24/32/40；圆角 3px；透明边框 + `fill-0` 填充；hover fill-1；focus 回 fill-0 + 1px 主色边。

### 4.3 表单 / 列表 / 弹层 / 导航

| 类别 | Arco | Semi |
| --- | --- | --- |
| 表单 | 控件 24/28/32/36；校验态用 danger/success 色；tips 12px | 控件 24/32/40；required 星号用 danger；校验/提示继承功能色 |
| 列表 | Table 四档：vertical padding 9（default）/7（middle）/5（small）/2（mini），horizontal 16，mini 字号 12；表头字重 500；圆角 4px | Table 三档：vertical padding 16（default）/12（middle）/8（small），horizontal 16；表头 padding 8/16；行 hover = fill-0 |
| 弹层 | Modal 520px（simple 464px），圆角 4px，水平内边距 20、内容纵向 24、footer 纵向 16；标题 16；入场 0.4s + 过冲曲线 | Modal 内容水平内边距 24；footer 外边距 24；圆角 12px；`bg-2` 作弹窗面；阴影 elevated |
| 导航 | Menu/Tabs 选中用 primary-light + 主色文字；无独立导航令牌层 | Tabs 选中 2px 主色下划线；Dropdown/Tree 用圆角 6px（medium） |
| 遮罩 | mask 60% 黑（暗色 60% 深灰） | 沿用 shadow/bg 层，无单独 mask 令牌（用组件变量） |

## 5. 动效规律

### Arco〔A，`default.less` + `style/animation/*`〕

| 令牌 | 值 |
| --- | --- |
| duration 1…5 | 0.1s / 0.2s / 0.3s / 0.4s / 0.5s；loading 1s |
| linear | `cubic-bezier(0, 0, 1, 1)` |
| standard（标准） | `cubic-bezier(0.34, 0.69, 0.1, 1)` |
| overshoot（过冲） | `cubic-bezier(0.3, 1.3, 0.3, 1)` |
| decelerate（减速） | `cubic-bezier(0.4, 0.8, 0.74, 1)` |
| accelerate（加速） | `cubic-bezier(0.26, 0, 0.6, 0.2)` |

- 用法：fade 用 `duration-3`（0.3s）+ standard；zoom 入场用 `duration-3` 或 overshoot；Modal 过渡用 `duration-4`（0.4s）+ overshoot〔A，`Modal/style/index.less`〕。带轻微回弹（overshoot 曲线 y 超过 1），但无物理弹簧、无速度继承。
- reduced-motion：抽查的 `components/` 样式目录中 `prefers-reduced-motion` 命中 0 处〔A〕。

### Semi〔A，`semi-theme-default/scss/animation.scss` + DESIGN.md〕

- **动效是主题能力**：默认主题把所有 `--semi-transition_duration-*` 设为 **0ms**，把注释中的「has animation」配置块（最快 50 / 更快 100 / 快 200 / 正常 500 / 慢 500 / 更慢 500 / 最慢 500 ms）作为可选启用项；scale 变换同理（默认 1，启用后 small 1.04 / medium 1.08 / large 1.12）〔A〕。
- 曲线令牌：linear / ease / easeIn / easeOut / easeInOut；delay 全 0ms 起步。
- 组件动画：Button loading 600ms/圈（自定义 1600ms）；按钮背景/边框过渡默认 `--semi-transition_duration-none`（即无动效）。
- 结论：Semi 把「动效」从硬编码降级为可被主题整体关停的变量族——这是面向企业内网/低端机的一种务实选择，但同样没有 `prefers-reduced-motion` 的系统级桥接。

## 6. 信息密度与排版策略

- **Arco 的密度**：默认 32px 控件 + Table 四档纵内边距（9/7/5/2px）与 mini 字号 12px，是四家里（Arco/Semi/TDesign/Naive）最敢往下压的；配合 24 栅格和 4px 步长，适合「数据表一屏 15+ 行」。但 2px 纵内边距的 mini 行高约 20px，不可触控。
- **Semi 的密度**：控件 24/32/40，Table 默认 16 纵内边距、middle 12、small 8；间距尺度只有 10 档但含义清晰（tight=8 / base-tight=12 / base=16 / loose=24）；行高 14/20 ≈ 1.43。
- **中文行高**：Arco 用全局 1.5715 倍数（14→22）；Semi 用固定行高表（正文 14/20、标签 12/16、H6 16/22…H1 32/44，H2 28/40、H3 24/32）。
- **字重**：Arco 提供 100–900 全档（组件默认 400，表头 500）；Semi 只允许 200/400/600 三档，标题 600、正文 400——比 Arco 更收敛。
- **数字与混排**：两家字体栈都把 Inter 置顶（Arco 注释里原先的 Nunito 已替换），拉丁数字用 Inter，CJK 回退 PingFang SC / Microsoft YaHei；Arco 另有 `@code-family: Consolas, Menlo`；Semi 有 20 个 data 色供图表区分。均未对表格数字给出显式 `tabular-nums` 令牌（属业务自觉）。
- **多语言**：Semi 官方强调 20+ 语言、时区与 RTL 自动适配；Arco Grid 内置 RTL（`-rtl` 类）。

## 7. 可访问性

- **Arco**：text-3 `#86909C` 对白 3.24:1（只够大号/辅助文本，不够 4.5:1 正文）〔C〕；text-4 `#C9CDD4` 1.59:1（仅禁用/占位）；text-2 `#4E5969` 7.10:1；主色 `#165DFF` 对白 5.19:1（白字按钮文字通过）〔C〕。暗色 text 用白 90/70/50/30%——30% 档只宜禁用。未见 reduced-motion 与键盘焦点令牌。
- **Semi**：DESIGN.md 把「highly accessible」写入定位，并明确：不要混用字体族、语义色只用于反馈、用 CSS 变量保证暗色可读、正文色严格走 text-0…3 层级。实测主色 `#0064FA` 对白 5.00:1、tertiary `#6B7075` 5.00:1〔C〕；但 text-3（35%）对白约 2.7:1、text-2（62%）≈ 4.9:1〔C〕，说明 35% 档只能给禁用/占位。暗色 bg-0 `#16161A` 上用 100/80/62% 白是安全的。
- 两家均提供「高对比/无障碍」讨论较少：没有触控目标令牌，没有 `prefers-reduced-motion`，键盘焦点样式在源码中不统一——中后台体系普遍把可访问性寄托在对比度与语义色上。

## 8. 反模式

- Arco：在 IE 项目里直接上 CSS 变量；改主题只改组件 CSS 不改粒子变量；把 `token.less` 里的方向阴影硬编码进业务卡片；mini 尺寸（24px）用于触屏。
- Semi：写死 hex（暗色必坏）；用 `bg-white` 代替 `bg-0/1/2` 表达层级；用 AI 渐变当 `background-color`（不生效，必须 `background-image`）；用 primary 做装饰色而非「每屏最重要的一个动作」。
- 共同：把「32px 默认控件高度」当作全端真理；用 overshoot/spring 做高频重复操作的反馈（回弹会造成状态残留感）。

## 9. 工程代价（零依赖原生可借鉴性）

- **Arco**：构建期 Less 变量 + `@arco-design/color`（Node 侧）→ 运行时 CSS 自定义属性。对顺码零依赖 WebView：**运行时部分可借**（CSS 变量 + `body[data-arco-theme]` 式切换 + 状态后缀命名）；**构建期 Less 链不可借**（顺码用 JSON → JS 生成 CSS，已等价替代）。注意 Arco 的粒子变量体量（393 行全局 + 66 个组件 token 文件）远大于顺码所需，照搬会引入大量未用令牌。
- **Semi**：依赖 SCSS + 主题 loader（webpack/vite/rspack），主题以 npm 包分发，对顺码离线单 APK 而言过重；可借的是**语义结构**（bg/fill/text/border/disabled/static + AI 族）、**`@layer` 思路**（业务样式优先于组件样式，顺码可在 CSS 里用 `@layer pf.tokens, pf.components, pf.overrides` 防止覆盖战）以及**「动效默认关闭、按主题启用」**的思路。
- **令牌文件尺寸参考**：Arco 全局 `global.less` 393 行 / Semi `global.scss` 274 行 + `_palette.scss` 477 行；顺码 `tokens.css` 6.5KB 已处于同一量级，说明「单文件令牌」可承载完整中后台语义。

## 10. 审美取向与辨识度

- **Arco**：冷蓝（#165DFF）+ 大留白 + 2px/4px 小圆角 + 轻方向阴影；「面性」输入框（灰底无边框）是它的识别符号；整体像一张干净的 Excel 升级版，理性、直接、偏「工具」。
- **Semi**：更中性、更「柔」——3px 控件圆角、12px 大容器圆角、极轻的 elevated 阴影（1px 线 + 14px 柔影）、fill 透明度交互、深邃的暗色 bg-0…4 层级；AI 渐变/紫色族是 2024 之后新增的辨识点；总体气质「克制的 SaaS」。
- **对比一句话**：Arco 用「方向感与 4px 网格」建立秩序，Semi 用「表面层级与透明度」建立秩序；两者都把圆角压在 ≤8px（除 Semi 弹窗 12px），把视觉重量留给数据本身。

## 11. 对顺码的可借鉴清单 Top 6

| # | 机制 / 取值（出处） | 顺码用法设想 | 风险 / 约束 |
| --- | --- | --- | --- |
| 1 | **Semi 九类语义角色**：bg-0…4（暗色 `#16161A`→`#4F5159`）、fill-0/1/2（亮 5/9/13%）、text-0…3、border、disabled、static、AI（§3） | 对照顺码 7 角色（paper/surface/layer/layer-2/primary/tonal/hero）补齐 `fill-1/2` 两档交互填充：触屏没有 hover，用 fill-1（9%）做按下态、fill-2（13%）做选中态；暗色层级步进 +8～+12 明度 | 透明度叠在实色纸面上需重新验算对比度；顺码 8 套色板已用 OKLCH 实色生成，不要用 alpha 文本 |
| 2 | **Semi 圆角四分法**：3（控件）/ 6（菜单/下拉）/ 12（弹窗卡片）/ 9999（胶囊）（§2.2） | 顺码现行 4/6/8/12/20：可补 `3px` 给复选框勾、状态徽标内角；确认「外半径 − 间隙 = 内半径」在卡片内嵌芯片时成立 | 顺码主按钮 48px 用 6px 圆角已比 Semi 更方，保持现状；20px 留给 sheet 不要下放给行内控件 |
| 3 | **Arco Table 四档密度**：纵内边距 9 / 7 / 5 / 2px，horizontal 16，mini 字号 12（§2.1、§4.3） | 给顺码只读数据（历史清单、导出预览）提供「紧凑 32px 行」：仅展示元信息，不可点击；与现有 56/48px 可交互行形成两级 | 不可把 <44px 行做成可点；顺码 48px 触控底线只在「只读区」豁免，并需在 `components.md` 标注 |
| 4 | **Semi 复合阴影**：`0 0 1px rgba(0,0,0,.3), 0 4px 14px rgba(0,0,0,.1)`；暗色改 `inset 0 0 0 1px rgba(255,255,255,.1)`；Arco `shadow-special: 0 0 1px rgba(0,0,0,.3)` | 顺码「1px 轮廓 + 色调分层」可升级为「1px 半透轮廓（ring）+ 单层柔影」仅用于 `dialog.sheet` 与 Toast：`0 0 1px rgba(0,0,0,.3), 0 4px 14px rgba(0,0,0,.1)`；暗色改内描边以免强光屏看不出阴影 | 强光下阴影几乎不可见，轮廓必须保留 ≥1px、对比 ≥3:1（顺码现行 focus/border 需复核）；不要用 9 方向阴影 |
| 5 | **Semi AI 令牌族**：ai-general 渐变、ai-purple（亮 rgba(166,71,255) / 暗 rgba(195,117,255)）、ai-background-top/bottom，与 primary/success/warning/danger 平级（§3） | 若 3.0 加入「智能校验/纠错建议」，用独立 `--pf-ai-*` 角色（单一紫色或双色描边）而不借 danger/success 语义，避免「建议」被误读为错误 | 强光车间渐变可读性差：必须提供纯色回退与 ≥4.5:1 的文字色；渐变只用于边条/图标，不做文字 |
| 6 | **单种子色 → 10 档 + 状态映射**：Arco `generate(color,{index})`，基准 6、hover 5、active 7、disabled light-3；Design Lab/DSM 发布主题包（§3） | 在 `make-tokens.mjs` 把 4 个色板种子各展开为 10 档（OKLCH 等步长明度），派生 base/hover/active/light/disabled；顺码只需 6 档状态角色，其余档仅作审计与未来扩展 | Arco 色阶算法基于 HSV/亮度（`@arco-design/color`），换到 OKLCH 后需重跑 8 套 × 20 组对比度；不要为未用档位增加运行时变量 |

## 12. 2030–2040 演进预判

1. **主题包成为一等 npm 制品，令牌交换走 DTCG**：Arco Design Lab 与 Semi DSM 已经「配置 → 发布 npm 主题包 → loader 注入」；到 2030 主题会以 W3C DTCG（2025-10 稳定版）JSON 为交换格式，构建器、Figma、AI 代理共读同一份令牌。依据：两家都以 npm 主题包为核心分发；Semi 仓已有机器可读 `DESIGN.md`，Arco 有社区 DESIGN.md/skill。
2. **AI 语义族常态化**：Semi 已把 `ai-general`（渐变）、`ai-purple`、`ai-background` 与功能色并列，且带 hover/active/disabled 状态；未来「人机协作」界面需要独立的 ai 角色与状态，不再借 primary/danger。依据：Semi tokens 文档把 AI 列为独立「功能色」章节。
3. **动效成为主题开关 + 系统级降级**：Semi 默认 0ms、按主题启用 50–500ms 的做法会被标准化为「动效主题 + reduced-motion 双开关」；Arco 的 overshoot 弹性只留给低频转场。依据：Semi animation.scss 默认全 0ms 且注释块可启用；两家均缺 `prefers-reduced-motion` 桥接，属于待补缺口。
4. **密度两极分化 + 触控回归**：中后台继续 32→24px 紧凑（Arco mini 24、Table 2px padding），但平板/触屏/折叠会让默认控件回到 40–48px（Semi 已有 large 40），密度由容器宽度决定而非全局开关。依据：Semi control 高度三档含 40，Arco 断点 7 档 + 24 栅格。
5. **层叠管理标准化**：Semi Next 已用 `@layer semi` 让业务样式天然覆盖组件样式；未来主题层会以 cascade layer 名称约定（tokens / base / components / overrides）代替 z-index 与 `!important` 的堆叠战争。依据：Semi Next 文档说明非分层 CSS 自动优先、无需 `!important`。

## Sources

- Arco Design 官网：https://arco.design/
- Arco Design 定制主题文档：https://arco.design/react/docs/theme
- Arco Design Lab（风格配置平台）：https://arco.design/themes
- Arco 全局令牌源码：https://github.com/arco-design/arco-design/blob/main/components/style/theme/global.less
- Arco 默认主题源码：https://github.com/arco-design/arco-design/blob/main/components/style/theme/default.less
- Arco 色板源码：https://github.com/arco-design/arco-design/blob/main/components/style/theme/color/colors.less
- Arco 色板插件：https://github.com/arco-design/arco-design/blob/main/components/style/theme/color/palette.js
- Arco Button token：https://github.com/arco-design/arco-design/blob/main/components/Button/style/token.less
- Arco Table token：https://github.com/arco-design/arco-design/blob/main/components/Table/style/token.less
- Arco Modal token：https://github.com/arco-design/arco-design/blob/main/components/Modal/style/token.less
- Arco Design Lab 使用指南：https://github.com/arco-design/arco-design/blob/main/site/docs/designlab/guideline.zh-CN.md
- Arco 定制主题文档（源码）：https://github.com/arco-design/arco-design/blob/main/site/docs/theme.zh-CN.md
- Semi Design Tokens 文档：https://semi.design/zh-CN/basic/tokens
- Semi Design 仓库 DESIGN.md：https://github.com/DouyinFE/semi-design/blob/main/DESIGN.md
- Semi 默认主题变量：https://github.com/DouyinFE/semi-design/blob/main/packages/semi-theme-default/scss/variables.scss
- Semi 全局语义令牌：https://github.com/DouyinFE/semi-design/blob/main/packages/semi-theme-default/scss/global.scss
- Semi 动效令牌：https://github.com/DouyinFE/semi-design/blob/main/packages/semi-theme-default/scss/animation.scss
- Semi Button 变量：https://github.com/DouyinFE/semi-design/blob/main/packages/semi-foundation/button/variables.scss
- Semi 介绍（不变与多变）：https://github.com/DouyinFE/semi-design/blob/main/content/start/introduction/index.md
- Semi 栅格文档：https://github.com/DouyinFE/semi-design/blob/main/content/basic/grid/index.md
- Semi DSM 主题商店：https://semi.design/dsm_store
- Semi Design 官网：https://semi.design/
