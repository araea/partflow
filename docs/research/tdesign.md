# TDesign 调研档案（腾讯 · 企业级设计体系）

> 调研日期：2026-12-29。样本：`Tencent/tdesign-common`（`develop` 分支，当日克隆）中的 `_light.less`、`_dark.less`、`_font.less`、`_size.less`、`_radius.less`、`style/mobile/theme/*`、组件 `_var.less`、`style/web/_variables.less`，以及 `Tencent/tdesign` 的 `packages/theme-generator`、官网文档数据块（`design-basic-*.js`）。
> 证据标记：**A**＝源码/官方文档原文；**B**＝官方站点数据或权威转述；**C**＝本档案推算（对比度等）。

## 0. 速览卡

| 项 | 取值 |
| --- | --- |
| 归属 / 定位 | 腾讯开源企业级设计体系，覆盖中后台 Web（Vue2/Vue3/React）与移动端（Vue3/React/小程序/Flutter/Uniapp），均 1.0 LTS〔A〕 |
| 设计价值观 | 包容 Inclusiveness、多元 Diversity、进化 Evolution、连接 Connectivity〔B，官网 values 数据块〕 |
| 令牌载体 | CSS Variables `--td-*`（全量运行时）+ Less 变量（构建期）〔A〕 |
| 令牌分层 | 原始色板 → 全局语义 Token → 组件 Token〔B〕 |
| 默认主色 | 腾讯蓝 `#0052D9`（brand-7）；hover→brand-6 `#366EF4`，active→brand-8 `#003CAB`〔A〕 |
| 主题切换 | `html[theme-mode='dark']` 或 `html.dark`；主题生成器导出 CSS 覆盖〔A〕 |
| 默认控件高 | 32px（`--td-comp-size-m`）；小 24 / 大 40〔A〕 |
| 圆角（Web / 移动） | Web 2/3/6/9/12/999px；移动 3/6/9/12/999px〔A〕 |
| 字体 | `PingFang SC, Microsoft YaHei, Arial`；字重仅 400 与 600〔A〕 |
| 动效 | 0.2s / 0.24s / 0.28s；`cubic-bezier(0.38, 0, 0.24, 1)`；曲线分 ease-out / ease-in〔A〕 |
| 数字排版 | 表格数据用等距表格数字；官方提供 TCloud Number 数字字体〔B〕 |
| 可访问性基线 | 正文 4.5:1（WCAG 2.0 AA），深色模式另立三原则〔B〕 |

## 1. 设计哲学与定位

**一句话**：为超大规模多业务线提供一套「可被覆盖的默认」——用三层令牌把统一性锁在语义层，把差异留给主题生成器。

**三条原则**

1. **包容的默认（Inclusive default）**：默认值必须直接可用且对所有人可读；色彩不使用纯黑纯白叠加，而是用透明度阶梯适配深浅模式〔B〕。
2. **进化的秩序**：先定语义角色（`--td-brand-color`、`--td-bg-color-container`），再让色板换血；组件代码只允许引用语义变量，禁止直接写色板变量或 hex〔A，issue #1192〕。
3. **连接的工作美学**：同一套 `--td-*` 命名横跨 Web、移动端、小程序、Flutter；字体原则是「好用、好记、美观」〔B〕。

## 2. 度量体系

### 2.1 间距与尺寸阶梯〔A〕

| 类别 | 梯度（px） |
| --- | --- |
| 基础尺寸 `--td-size-1…16` | 2, 4, 6, 8, 12, 16, 20, 24, 28, 32, 36, 40, 48, 56, 64, 72 |
| 组件高度 `--td-comp-size-*` | xxxs 16 · xxs 20 · xs 24 · s 28 · m 32 · l 36 · xl 40 · xxl 48 · xxxl 56 · xxxxl 64 · xxxxxl 72 |
| 组件内边距 paddingTB / LR | 2, 4, 8, 12, 16, 24, 32（xxs…xxl；LR 另有 xxl=32） |
| 元素间距 margin | 2, 4, 8, 12, 16, 20, 24, 32, 40（xxs…xxxxl） |
| 弹层整体边距 pop | 4, 6, 8, 12, 16（s…xxl） |
| 移动端间距 spacer | 8（基准）, 12, 16, 24, 32, 48, 80 |
| 栅格断点 | xs 320 · sm 768 · md 992 · lg 1200 · xl 1400 · xxl 1880 |

- 节律：4px 为原子，但基础尺寸表是「2→4→6→8」后以 4 递增的混合序列，并非纯 8 倍数；`size-1=2px` 用来做 0.5 档微调。
- 触控目标：Web 端没有触控目标令牌（默认 32px 高，低于 44px 触屏底线）；移动端另有完整主题（`style/mobile/theme`），本次未从源码核到显式热区令牌。

### 2.2 圆角与阴影〔A〕

| 令牌 | Web | 移动端 |
| --- | --- | --- |
| `--td-radius-small` | 2px | 3px |
| `--td-radius-default` | 3px | 6px |
| `--td-radius-medium` | 6px | 9px |
| `--td-radius-large` | 9px | 9px |
| `--td-radius-extraLarge` | 12px | 12px |
| `--td-radius-round` / `circle` | 999px / 50% | 999px / 50% |

阴影只有三档，全部是多层低透明度叠加，外加 0.5px 内描边四向（`--td-shadow-inset-top/right/bottom/left: inset 0 .5px 0 #dcdcdc`）〔A〕：

- `--td-shadow-1`（表格/悬浮）：`0 1px 10px rgba(0,0,0,5%), 0 4px 5px rgba(0,0,0,8%), 0 2px 4px -1px rgba(0,0,0,12%)`
- `--td-shadow-2`（下拉/选择器）：`0 3px 14px 2px 5%, 0 8px 10px 1px 6%, 0 5px 5px -3px 10%`
- `--td-shadow-3`（全局提示/通知）：`0 6px 30px 5px 5%, 0 16px 24px 2px 4%, 0 8px 10px -5px 8%`

### 2.3 字阶（Web，字号/行高 px）〔A〕

| 角色 | 档位 |
| --- | --- |
| link | 12/20 · 14/22 · 16/24 |
| mark（600） | 12/20 · 14/22（移动端另有 10/16、16/24） |
| body | 12/20 · 14/22 · 16/24 |
| title（600） | 14/22 · 16/24 · 18/26 · 20/28 |
| headline（600） | 24/32 · 28/36 · 36/44 |
| display（600） | 48/56 · 64/72 |

- **行高公式**：`line-height = font-size + 8`，官方认为固定 1.5 倍在大号字上会「信息割裂」，+8 使 12/14/16 恰好等于 1.5 倍附近（20/22/24），大字号更紧凑〔B，官网字体文档数据块〕。
- **字阶**：一级字阶步差 2px（基础组件用），二级字阶用于标题；桌面 Body 14、Base 12、最小 12；移动端 Base 10〔B〕。
- **字重**：只有 400 与 600 两档；`--td-font-family-medium` 用字体族名区分粗细〔A〕。

### 2.4 层叠与组件令牌样本〔A〕

- 未发现全局 z-index 令牌数组；层叠由各组件内部处理（弹层类组件自带 z-index 规则），这是与 Arco/Semi 显式 z 令牌的差异。
- 组件样本：Button 高 24/32/40（s/default/l），圆角胶囊时 `radius = height / 2`，图标 14/16/18，水平内边距 8/16/24；Input 高 24/32/40，圆角 3px；Dialog 宽 480px、圆角 6px、内边距 32px（`paddingTB-xxl 32 / paddingLR-xxl 32` = size-10）、标题 16/24、正文 14/22、图标 24、关闭图标 20；Switch 高 20（xxs），最小宽 = `height / 0.618`（黄金比例）；Table 行内边距 normal 12/16、small 8/8、large 16/24，单元格 13px 上 / 11px 下、行高 22px。

## 3. 令牌架构

```
第 1 层 原始色板（15 个色族 × 10 档 + 中性灰 14 档）
   brand-1…10  #F2F3FF … #001A57        gray-1…14  #F3F3F3 … #181818
   warning / error / success 各 10 档
        │  同文件内用 var() 映射，暗色文件整体换档
        ▼
第 2 层 全局语义（--td-*）
   基础色: brand-color := brand-7（暗色 := brand-8）
           扩展: brand-color-hover:=6 / focus:=2 / active:=8 / disabled:=3 / light:=1
   表面:   bg-color-page / container / secondarycontainer / component / secondarycomponent（均带 hover/active/disabled）
   文本:   text-color-primary / secondary / placeholder / disabled / anti / brand / link / watermark
   线:     border-level-1-color（stroke）、border-level-2-color（border）
   遮罩:   mask-active 60% 黑 / mask-disabled 60% 白 / mask-background 96% 白（二维码遮罩）/ mask-gradient
   阴影:   shadow-1/2/3 + inset-top/right/bottom/left
        │
        ▼
第 3 层 组件 Token（--td-button-primary-color、--td-dialog-width …）
   组件 _var.less 里写成 var(--td-button-xxx, @语义变量) 的三级回退
```

- **色板生成**：官方提供「主题配置生成器」组件 `<td-theme-generator>`（`@tdesign/theme-generator`），支持 `device="mobile" | "mini-program"`，面板覆盖品牌色阶、功能色、中性色、圆角、阴影、字号/行高、间距（size-1…16），配置后导出完整 CSS 文件；同一份 `--td-*` 变量驱动 Vue/React/移动端/小程序〔A，theme-generator README + theme.md〕。
- **深色模式**：`document.documentElement.setAttribute('theme-mode','dark')` 或 `.dark` 类。暗色并非简单反色：`brand-color` 从 7 档换到 8 档；`bg-color-page` = gray-14 `#181818`、`bg-color-container` = gray-13 `#242424`、`border-level-1` = gray-11 `#393939`；文本 primary = 白 90%、secondary = 白 55%、placeholder = 白 35%、disabled = 白 22%〔A，`_dark.less`〕。官方说明暗色色板由亮色算法经 CIELab + HSL 插值计算，保证多色亮度均等，并对透明度做 AIM 曲线平衡微调〔B〕。
- **文本色走透明度而非实色**：浅色 `rgba(0,0,0, .9/.6/.4/.26)`，反色 `rgba(255,255,255, 1/.55/.35/.22)`；这样任何表面都能用同一阶梯。

## 4. 组件语法

### 4.1 状态

- 每个语义色固定派生 6 个状态：`hover`（色板 −1 档，更亮）、`focus`（2 档浅色底）、`active`（+1 档，更深）、`disabled`（3 档）、`light`（1 档，选中浅底）、`light-hover`（2 档）。
- 容器表面同样按 `page → container → secondarycontainer → component → secondarycomponent` 分层，各自带 hover/active；禁用表面 = gray-2。
- 焦点态是「浅色底（focus = 色板 2 档）」，不是描边环；键盘可见焦点环需业务自行补足（源码未见 `:focus-visible` 全局令牌）。

### 4.2 变体与尺寸

- 尺寸三档：small / medium / large，对应高度 24 / 32 / 40；另有 `shape="round"`（`radius = height/2`）与 `variant`（base / outline / dashed / text）+ `theme`（default / primary / danger / warning / success）。
- 移动端独立主题：圆角 3/6/9/12、间距 8/12/16/24/32/48/80、字号增加 10px 档，说明「同一品牌、两套刻度」是 TDesign 的既定做法。

### 4.3 表单 / 列表 / 弹层 / 导航〔A〕

| 类别 | 机制 |
| --- | --- |
| 表单 | Input 高 24/32/40；默认无边框/浅底，focus 用 `--td-brand-color-focus`（2 档浅色）+ 边框；错误文案 12/20；必填星号用 error 色 |
| 列表 | Table 三档尺寸靠 padding 变化（12/16、8/8、16/24），行高 22px；表头、工具栏、分页各自独立内边距令牌；表格数字用等宽数字 |
| 弹层 | Dialog 480px / 圆角 6px / 内边距 32px；正文上下 16、footer 上 16；遮罩 `mask-active` 60% 黑；Drawer 默认 0.2s、slow 0.28s；Popup 以 placement + 展开动画实现 |
| 导航 | Tabs / Menu 的选中态用 `brand-color-light`（1 档浅底）+ 品牌文字双层表达；未发现 z-index 令牌，导航层叠由组件内部决定 |
| 反馈 | 文本/图标色的四档透明度（90/60/40/26）承担「主 → 次 → 提示 → 禁用」四级层级 |

## 5. 动效规律

| 令牌 | 值 | 来源 |
| --- | --- | --- |
| `@anim-duration-base` | 0.2s | `style/web/_variables.less`〔A〕 |
| `@anim-duration-moderate` | 0.24s | 同上 |
| `@anim-duration-slow` | 0.28s | 同上 |
| `@anim-time-fn-easing` | `cubic-bezier(0.38, 0, 0.24, 1)` | 同上（标准） |
| `@anim-time-fn-ease-out` | `cubic-bezier(0, 0, 0.15, 1)` | 同上（进场） |
| `@anim-time-fn-ease-in` | `cubic-bezier(0.82, 0, 1, 0.9)` | 同上（退场） |
| Dialog 入/出 | 0.2s，入场 ease-out、退场 ease-in（zoom 缩放 + 遮罩淡入） | `dialog/_var.less`、`dialog/_animate.less` |
| Drawer | 默认 0.2s，慢速 0.28s；内容淡入淡出 0.2s | `drawer/_var.less` |

- 无弹簧曲线，无速度继承；全部是「短、中等、慢」三档 + 三根贝塞尔。
- **reduced-motion**：在 `style/` 与 `docs/` 中检索 `prefers-reduced-motion` 命中 0 处〔A，2026-12-29 克隆〕——TDesign Web 没有系统级降动效方案，需要业务层补齐。这是与顺码现行「归零」策略的硬差距。

## 6. 信息密度与排版策略

- **中后台密度**：默认控件 32px、按钮高 24/32/40、表格单元格 12/16 内边距、行高 22px；整个体系偏「桌面鼠标密度」，用 size 三档和 padding 调节，而没有 `density` 维度令牌。
- **中文行高**：采用「字号 + 8」的呼吸空间公式而非倍数（见 §2.3）；14px 正文 → 22px，比 1.5 倍（21px）略松，16px → 24px。
- **字重**：仅 400 / 600，不提供 500/700；层级靠字号与透明度而非字重堆叠。
- **CJK 与数字混排**：字体栈把 PingFang SC / Microsoft YaHei 放在 Arial 前，西文与数字回退到系统拉丁字形；表格数字要求使用等距表格数字（tabular figures），官方推荐 TCloud Number 数字字体〔B〕。
- **行宽/段落**：文档未给出行宽上限令牌；属 TDesign 相对薄弱的维度。
- **移动端排版**：行高仍按「字号 + 8」延续（12→20、14→22、16→24、18→26…），并增加 10/16 的极小号用于角标。

## 7. 可访问性

- 官方明确：正文与背景 ≥ 4.5:1（WCAG 2.0 AA）；深色模式三原则「内容优先 / 阅读舒适 / 层级一致」，避免深色面上使用高饱和色（会视觉抖动）〔B〕。
- 透明度文本阶梯的实测对比（白底）〔C〕：
  - 90% 黑 `#1A1A1A` ≈ 17.4:1（通过）；
  - 60% 黑 ≈ `#666666` = 5.74:1（通过，可作次级正文）；
  - 40% 黑 ≈ `#999999` = 2.85:1（**不通过 4.5:1**，只能用于 placeholder/说明）；
  - 26% 黑 ≈ `#BDBDBD` = 1.88:1（仅装饰/禁用）。
- 缺口：无焦点环令牌（focus 仅是浅色底）、无 reduced-motion、无触控目标令牌、未在源码中发现 ARIA/键盘规范文档；可访问性主要依赖「对比度 + 语义化组件属性」两项。

## 8. 反模式

- 在组件样式里直接写 `--td-brand-color-7` 这类色板变量或 hex——换肤/暗色会失效；必须走语义变量〔A，issue #1192〕。
- 用固定 1.5 倍行高处理大字号（官方点名的问题：大号文字信息连贯性割裂）。
- 暗色模式使用高饱和色作大面积表面；深浅模式层级不一致。
- 把 32px 默认控件高度照搬到触屏；把 40% 透明度的「说明文字」用于正文。
- 把主题生成器导出的 CSS 当一次性产物而不入版本控制（令牌漂移）。

## 9. 工程代价（零依赖原生可借鉴性）

- **可直接借**：纯 CSS 变量架构、三层映射表、深浅两套值、6 档状态派生公式；`theme-generator` 的「一份面板 → 一个 CSS 文件」输出形态与顺码 `tokens/spec.json → make-tokens.mjs → tokens.css` 同构，迁移成本低。
- **不可直接借**：Less 变量 + `modifyVars` 构建链（顺码零构建）、多框架包结构、React/Vue 组件实现；Web 端 32px 控件与宽松的 14 灰阶体系不符合车间强光/单手场景。
- **数值成本**：`_light.less` 171 行、`_variables.less` 358 行、字体 69 行、尺寸 68 行——一个完整语义层约 400 行 CSS 变量，压缩后很小，适合作为顺码「令牌规模上限」的参考（顺码当前 `tokens.css` 约 6.5KB）。
- **命名启发**：`--td-{类别}-color-{角色}-{状态}`（如 `brand-color-hover`、`bg-color-secondarycontainer-active`）的状态后缀体系比顺码现行 `--primary/--tonal` 更易扩展。

## 10. 审美取向与辨识度

- **基调**：克制的企业蓝（#0052D9 明度偏低，非高饱和），大面积白/浅灰容器 + 细线（1px `border-level-1` gray-3）+ 多层柔影；几乎没有装饰性图形。
- **辨识度来源**：① 透明度文本阶梯形成的「灰阶呼吸」；② 2px 步差字阶与 +8 行高带来的密集但均匀的排版；③ 2/3/6/9/12 的克制圆角（Web 默认 3px，明显比 Material 系更「方」）；④ 3 档多层阴影 + 0.5px 内描边形成的「轻浮起」质感；⑤ 二维码遮罩 token（96% 白）暗示其对扫码/支付场景的原生考虑。
- **一句话审美**：工程师的秩序感——不靠品牌色面积，而靠层级、留白与灰阶的精度。

## 11. 对顺码的可借鉴清单 Top 6

| # | 机制 / 取值（出处） | 顺码用法设想 | 风险 / 约束 |
| --- | --- | --- | --- |
| 1 | **状态派生公式**：base 取色板 7 档，hover −1（6）、active +1（8）、disabled 3、light 1、focus 2（§3） | 在 `make-tokens.mjs` 里对 4 色板自动产出 6 个状态角色，替代手写 `--primary-hover` 等；顺码现有 `primary/tonal/hero` 可映射为 base/light/浅底 | 暗色必须整体换档（base 用 8 档），否则暗底品牌色对比不足；生成后跑 `audit-contrast.py` 复核 |
| 2 | **透明度文本阶梯** 90/60/40/26（§3、§7） | 把 `--muted` 等文字层级改成「主/次/说明/禁用」四档语义命名，并在审计脚本里规定每档最低对比度 | 40% 档白底仅 2.85:1，强光车间不可用于正文；顺码应把次要文字锁定在 ≥60%（5.74:1），40% 仅用于 placeholder |
| 3 | **行高 = 字号 + 8**：14→22、16→24、24→32、36→44（§2.3） | 用函数生成 `--type-*` 行高：正文 14/22、标题 18/26、页标题 24/32；大号扫码反馈数字用 36/44 而非 1.5 倍 | 顺码现行正文 15/1.55≈23.25px，若改 15+8=23px 需实测 CJK 可读性；数字等大字号必须保持等宽 |
| 4 | **控件高度梯度** 24/28/32/36/40/48/56/64/72 + 「小/中/大」三档语义（§2.1、§4.2） | 借命名（xxs…xxxxxl）为顺码 `spec.json` 建立「尺寸名 → px」单表，并显式标注 ≤40px 仅限桌面/只读、48 以上可作触控主操作 | 不要照搬 32px 默认；顺码 48px 触控底线不可降级；梯度里缺 44，需自补 |
| 5 | **弹层排版规格**：Dialog 480px、圆角 6px、内边距 32px、标题 16/24、正文 14/22、图标 24、正文上下 16、footer 上 16（§4.3） | 给 `dialog.sheet` 内部定义同样的排版栅格（标题 16/24、正文 14/22、块间距 16/32），sheet 外壳仍用顺码 20px 圆角与 ≤530px 宽 | 手机 sheet 需 48px 行高、safe-area 与下拉把手；480px 是桌面宽度，不可直接锁死 |
| 6 | **主题生成器形态**：一份面板 → 覆盖色阶/圆角/阴影/字号/间距 → 导出完整 CSS，且跨端共享 `--td-*` 命名（§3） | 扩展现有 `make-tokens.mjs`：把间距、圆角、阴影也纳入 spec 生成，并输出 `[data-density]` 与 `[theme-mode]` 两套覆盖；`--check` 模式保证与生成器一致 | 生成器是构建期工具，顺码离线 APK 内不要引入运行时主题编辑器；圆角/阴影若被生成器过度参数化会增加审计面 |

## 12. 2030–2040 演进预判

1. **令牌成为「机器契约」而非文档**：DTCG 格式（W3C 设计令牌社区组 2025-10 发布稳定版）会取代 Less/SCSS 变量成为交换层，设计系统同时面向设计师、编译器与 AI 编程代理。依据：TDesign 仓库已有 `docs/mcp.md`（MCP 接入文档）与主题生成器导出 CSS 的机制；Semi/Arco 已出现机器可读 DESIGN.md 与 AI Skill。
2. **色彩从「色板取档」走向「感知空间实时计算」**：OKLCH/HCT 生成 + 对比度自动抬升会成为生成器默认。依据：TDesign 暗色色板已用 CIELab + HSL 插值；社区 2025 工具（OKLCH/HCT 主题生成器）已在复刻 TDesign 色阶。
3. **透明度语义将与「材质层」合流**：玻璃/光感表面（HarmonyOS 沉浸光感、HyperOS 柔光玻璃）要求令牌新增 blur/透明度/折射维度，同时必须带对比度底线。依据：TDesign 已用透明度体系适配深浅模式；2025–2026 主流 OS 全部引入玻璃材质。
4. **动效令牌化并默认尊重 reduced-motion**：当前 TDesign 缺 `prefers-reduced-motion`，而 HarmonyOS/Apple 已把动效归零作为系统能力；到 2030 每个设计系统的动效表都会含「降级档」。
5. **密度从「组件 size」变为「容器 + 输入方式」查询**：同一页面在触屏/大屏/折叠会按容器宽度切换密度与触控盒（粗指针 ≥48px 成为默认）。依据：TDesign 已有 Web/移动两套独立刻度、断点 6 档；HarmonyOS 已用窗口断点 + 分栏规则。

## Sources

- TDesign 官网：https://tdesign.tencent.com/
- TDesign 设计资源/设计语言：https://tdesign.tencent.com/source
- TDesign 价值观（官网数据块）：https://tdesign.tencent.com/design/values
- TDesign Design Token 文档：https://tdesign.tencent.com/starter/docs/vue/design-token
- tdesign-common 浅色令牌源码：https://github.com/Tencent/tdesign-common/blob/develop/style/web/theme/_light.less
- tdesign-common 深色令牌源码：https://github.com/Tencent/tdesign-common/blob/develop/style/web/theme/_dark.less
- tdesign-common 字体令牌：https://github.com/Tencent/tdesign-common/blob/develop/style/web/theme/_font.less
- tdesign-common 尺寸令牌：https://github.com/Tencent/tdesign-common/blob/develop/style/web/theme/_size.less
- tdesign-common 圆角令牌：https://github.com/Tencent/tdesign-common/blob/develop/style/web/theme/_radius.less
- tdesign-common 移动端主题：https://github.com/Tencent/tdesign-common/tree/develop/style/mobile/theme
- 主题配置文档：https://github.com/Tencent/tdesign-common/blob/develop/docs/web/theme.md
- 深色模式文档：https://github.com/Tencent/tdesign-common/blob/develop/docs/dark-mode.md
- 全局 Token 讨论（issue #1192）：https://github.com/Tencent/tdesign-common/issues/1192
- TDesign 主题生成器：https://github.com/Tencent/tdesign/tree/main/packages/theme-generator
- 表格数字与行高公式说明（社区转述官方文档）：https://developer.aliyun.com/article/1730976
- TDesign 组件库总仓：https://github.com/Tencent/tdesign
