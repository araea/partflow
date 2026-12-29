# 标定 · DATUM 3.0 — 跨体系统一设计纲领

顺码 3.0 的设计系统。「标定」是计量学里对基准的校准动作，也是本系统的视觉母题：
**数据基准板（QR 数据牌）+ 刻度轨 + 基准三角**。它把 35 份跨体系研究档案（见
[research/README.md](research/README.md)）综合成一套面向 **离线、强光、单手、强防错、
毫秒级** 工业扫码工作台的统一语言，而不是拼贴。

- 取值源：`tokens/spec.json` → `scripts/make-tokens.mjs` → `src/assets/tokens.css` + `tokens.js`
- 对比度：`python3 scripts/audit-contrast.py`（8 套色板 × 35 组角色全部通过，见 `docs/evidence/contrast.json`）
- 布局/排版/像素：`node test/visual.cjs`（见 `docs/evidence/visual.json`、`docs/evidence/shots/`、`docs/evidence/compare/`）
- 可访问性：`node test/a11y.cjs`（见 `docs/evidence/a11y.json`）
- 性能：`node test/bench.cjs --compare`（见 `docs/evidence/speedup.json`）

---

## 1. 定位与气质

**仪器级读数 · 零装饰噪声 · 基准可验证。**

| 维度 | 取向 | 来源裁决 |
| --- | --- | --- |
| 场景 | 离线工业扫码台：手机单手、车间强光、48 件一单、逐件确认 | 领域公理 |
| 气质 | 工程图纸（浅色）与仪器面板（深色）；exactly-once 的精度感 | Braun/TE（typographic-heritage）、Geist（vercel-ui） |
| 注意力 | 主操作唯一、正常态灰阶、颜色只给动作与异常 | ISA-101（industrial-hmi）、Linear（linear-primer-atlassian） |
| 表达 | 克制的表达性：只有成功完成（扫码完毕）与当前件（大号读数）是 hero moment | M3 Expressive 的「1–2 个 hero」思想，节选其结构而非表情 |
| 未来 | glance-first、零延迟乐观反馈、受控代理只预备不代行 | future-2030-2040 |

相对 2.0「准线」的变化：去掉大面积彩色底与重卡片装饰，改为中性纸面/石墨 + 单一信号色；
页头从 42px 巨型标题收敛为 24px 标题 + 编号 overline；引入三声部字体（Barlow Condensed /
Geist / IBM Plex Mono）与真实生效的字号 112.5%/密度 48px；表格从 56px 起可切 48px；新增
进度刻度轨、错误摘要、撤销提示条、触觉反馈；二维码改为本地 JS 引擎同步绘制（详见
[design.md](design.md)）。

---

## 2. 设计公理（不可协商的约束）

1. **48/44 触控不变式**：主操作与列表行 ≥48px，绝对底线 44px；密度与字号只改间距与比例，
   不缩小命中盒（Fluent 2 / WCAG 2.2 / 手套研究）。
2. **颜色即预算**：常态用中性灰阶；饱和色只用于主操作、当前件、异常（待配码/失败）与焦点。
   任何状态四重编码：文字 + 填充 + 形状/标记 + 颜色（ISA-101 / GOV.UK）。
3. **对比度写成生成器约束**：正文 ≥7:1（AAA），次级/提示/状态 ≥4.5:1，焦点与交互边线 ≥3:1；
   由 `make-tokens.mjs` 自动抬升 OKLCH 明度直到达标，`audit-contrast.py` 全量回归。
4. **每屏一个主操作**：清单页=校验清单，料号库=新增料号，扫码页=已扫/下一件；其余用 tonal/outline/text。
5. **防错 > 警告 > 提示**：跳序、换单、清空、重置、删除必须确认并说明后果；可撤回的破坏操作
   另给 6 秒撤销条；扫码确认按钮不缩放、防误触 400ms 去抖。
6. **同一件事处处一致**：料号/数量/日期/序号一律等宽 `tabular-nums`；面包屑 `NN / 页面名`
   与页内 overline `NN 页面` 同步；按钮动词+宾语；状态文案固定词表。
7. **动效只服务于状态连续**：≤280ms、productive 曲线为主，弹簧只用于弹层/指示器；
   扫码确认零位移；`prefers-reduced-motion` 在 CSS 令牌与 JS 两侧归零。

---

## 3. 令牌体系（三层 + 状态协议）

```
tokens/spec.json (锚点/度量/字阶/动效/高度)
        │ make-tokens.mjs（OKLCH→sRGB、对比度钳制、弹簧采样 linear()）
        ▼
tokens.css  ── 基础层（色板 8 套 × 26 角色、space、radius、type、motion、height、z、touch）
            ── 语义层（paper/surface/layer/layer-2、ink/muted/subtle、primary/tonal/hero、
                        success/warn/error/info ±soft、focus、border/line）
            ── 上下文覆盖层（data-theme、data-palette、data-density、data-textsize、
                             prefers-reduced-motion、prefers-contrast、forced-colors）
style.css   ── 组件层（所有组件值引用 var(--*)；无裸色值）
app.js      ── 状态协议：data-current-page、aria-pressed、aria-current、:has()、disabled
```

### 3.1 色彩（OKLCH 计算，8 套）

4 套主题色 × 浅/深：**橄榄**（hue 124）、**雾青**（192）、**靛蓝**（268）、**陶土**（38）。
中性面只带极低彩度同色相（C×0.02–0.16）以形成同族氛围；主色浅色 L≈0.45、深色 L≈0.80；
`on-primary`、`on-tonal`、`on-hero` 与 `error/success/info` 在画布与各自 soft 底上均 ≥4.5:1。
状态色独立于主题色（success 152 / warn 70 / danger 26 / info 248），因此任何色板下「成功/警告/
错误」语义恒定。二维码区域永远 `#FFFFFF` 底 `#000000` 码，不随主题反转。

对比度审计覆盖 35 组：`ink` 在 paper/surface/layer/layer-2 ≥7；`muted`/`subtle`/`primary`
在 paper/surface/layer ≥4.5；`on-*` 对相应底 ≥4.5；`error/success/info` 对画布与各自 soft ≥4.5；
`focus`/`line` 对 paper/surface/layer ≥3。`prefers-contrast: more` 时 `--border` 提升为 `--line`；
`forced-colors: active` 下按钮/卡片/芯片获得 `1px CanvasText` 边框，伪装饰隐藏。

**状态信号表**（颜色之外的形状/文案编码）：

| 状态 | 文案 | 填充 | 形状/标记 |
| --- | --- | --- | --- |
| 已配码 | 已配码 | `success-soft` | 方形徽标（4px 圆角） |
| 模板码 | 模板码 | `tonal` | 方形徽标 |
| 待配码 | 待配码 / `!` | `warm` | 徽标 + 序号格右上 `!` |
| 当前件 | 当前件 | `primary` | 序号格 2 重外圈 + 刻度轨高亮 |
| 已扫 | 已扫 | `success-soft` | 序号格浅绿填充 |
| 已过期 ≥30 天 | `生产 … · N 天前` | 无 | `warm-ink` 加粗 |
| 离线 | 离线 | 细线框 + 绿点 | 等宽微标签 |

### 3.2 空间、形状、层级、触控

- 间距 12 步：`0,2,4,8,12,16,20,24,32,40,48,64px`（4px 原子 / 8px 主节律）；例外仅 2/6px 微调。
- 圆角：`none 0 / xs 4 / sm 6 / md 8 / lg 12 / xl 18 / pill 999`；嵌套满足外−间隙=内（Spectrum）。
- 描边：`1px` `--border`（结构细线）或 `--line`（≥3:1 交互边界）；不用重阴影分层，
  仅 `dialog` 与 `notice` 使用 `--shadow-sheet`/`--shadow-pop`。
- z：`pager 5 / dock 10 / notice 20 / backdrop 100 / dialog 110`。
- 高度令牌（rem，随字号等比）：`topbar 3.25rem(52) / dock 3.75rem(60) / control 3rem(48) /
  controlLg 3.5rem(56) / section 2.625rem(42) / variant 1.75rem(28) / row 3.5rem(56) /
  pair 8.25rem(132) / empty 12rem`；紧凑档：`section 38 / variant 26 / row 48 / pair 120 / empty 176`。
- 字号档 `data-textsize="large"`：根字号 112.5%（16→18px），所有 rem 字号、行高、触控盒等比
  放大（行高 56→63px，主按钮 56→63px），JS 以根字号换算虚拟列表高度，保证零重叠。

### 3.3 字阶（rem / 行高 / 字重 / 字距）

| 令牌 | 字号 | 行高 | 字重 | 用途 |
| --- | --- | --- | --- | --- |
| `micro` | 11px | 1.3 | 600 | 等宽微标签、overline、密度标签（+0.08em） |
| `caption` | 12px | 1.4 | 600 | 徽标、日期元信息、辅助说明 |
| `secondary` | 13px | 1.5 | 500 | 提示、按钮 small、列表说明 |
| `body` | 15px | 1.55 | 450 | 正文（AAA 7:1） |
| `strong` | 16px | 1.4 | 680 | 卡片标题、扫码页小标题 |
| `heading` | 18px | 1.35 | 720 | 分组标题 |
| `title` | 24px | 1.2 | 780 | 页面标题（-0.02em） |
| `display` | 44px | 1.0 | 800 | 品牌/空态展示 |
| `gauge` | 68px | 1.0 | 700 | 料车地址读数（Barlow Condensed，clamp 3.6–5.75rem） |
| `code` | 14px | 1.4 | 600 | 料号、原文（IBM Plex Mono） |
| `codeLg` | 18px | 1.25 | 600 | 扫码页料号 |
| `metric` | 22px | 1.15 | 700 | 指标数字 |

---

## 4. 字体系统（实测三选一，见 `compare/type-A/B/C.png`）

| 声部 | 字体 | 角色 | 理由 |
| --- | --- | --- | --- |
| 读数 Display | **Barlow Condensed 700** | 料车地址大号数字 | DIN 式窄体仪器读数，单位宽度小，两位地址与三位地址都不跳版 |
| 界面 UI | **Geist 400–700**（拉丁）+ 系统 CJK（Noto Sans CJK SC / PingFang SC） | 拉丁标签、徽标、数字 | 中性紧缩、接近系统字重的现代 grotesque；CJK 兜底保证中文粗体层级 |
| 数据 Mono | **IBM Plex Mono 400/500/600** | 料号、原文、序号、日期、计数、微标签 | 点阵零（0≠O）、带尾 1 与 l（I/l/1 可辨）、工程感强于 Roboto Mono |

- 字体全部本地打包且经 `pyftsubset` 裁剪为拉丁子集，共 6 个 woff2 约 45KB（OFL 1.1，见
  `src/assets/licenses/fonts.txt`），离线零网络；`font-display: swap`，首帧不闪空白。
- 中文不加负字距；负字距只用于拉丁展示字号与大号数字。数字/料号一律 `tabular-nums`。
- 对比方案实测（`docs/evidence/visual.json → comparisons.typography`）：A = DATUM 三声部；
  B = 标题退回 Geist 粗体（失去仪器读数气质）；C = 系统 system-ui + ui-monospace（回到 2.0 通用脸）。
  选 A。

---

## 5. 密度与排版网格

- 内容宽：手机全宽 − 14px 边距；桌面最大 920px；扫码页最大 640px（横屏 860px）；正文行宽 ≤40 汉字。
- 页面结构：`topbar 52px（品牌 + NN/页面 + 离线）→ page-head（overline NN + 24px 标题 + 动作）→ 内容 → dock 60px`。
  去掉 2.0 的空间巨标题、满屏彩色 hero 与厚重嵌套卡片：首屏有效内容区提升约 30%。
- 密度两档实测（`compare/density-A/B/C.png`）：舒适行高 56px（同屏 8 行）/ 紧凑 48px（同屏 9 行，
  触控 45px ≥44）/ 大字号 63px（同屏 6 行，根字号 18px）。密度只作用列表容器 padding 与行高，
  不缩按钮、chip、输入框。
- 目录虚拟列表精确对齐：section 42 / variant 28 / row 56 / pair 132 / empty 192px（紧凑
  38/26/48/120/176），与引擎 offset 逐像素一致（`visual.cjs` 的 `catalog slot drift` 审计为 0）。
- 右对齐数字列：指标三等分等宽数字；浮点/计数不抖动。
- 图标：24 网格、1.8–1.9 描边、圆角端点，共 22 枚内联 symbol（含 undo/target/shield）；品牌图标
  由 `scripts/make-icons.py` 从 108 单位同一几何生成（11 PNG + 4 SVG + Android adaptive 三层 + 单色），
  `--check` 校验内容与尺寸。

---

## 6. 组件语法（状态协议）

| 组件 | 语法 / 状态 | 关键规则 |
| --- | --- | --- |
| 按钮 | `.btn.primary/.tonal/.outline/.text/.danger`；`.sm` 44px；默认 48px；`:disabled`；`:active` filter | 每屏一个 primary；`inset 0 -2px` 压边 + active 内凹；不缩放 |
| 分段控件 | `.segmented > .seg-btn[aria-pressed]` | 选中=tonal 底 + primary 描边；48→44px 高；换档立即重算虚拟列表 |
| 筛选芯片 | `.filter-chip[aria-pressed]` + `.chip-count` | 勾选图标 + 填充 + 圆角三重编码；计数等宽微标签 |
| 字段 | `label + input/textarea`、`aria-invalid`、`aria-describedby` | 16px 输入字号（防缩放）；48px 高；错误同文案摘要+行内 |
| 错误摘要 | `.error-panel`（`error-soft` 底，4px 左边） | 置顶、移焦点、`返回修改`；同文案进 `aria-describedby`（GOV.UK） |
| 卡片 | `.card`（surface + 1px border + 12px 圆角） | 最多一层嵌套；composer 顶边 56px 信号条 |
| 目录行 | `.catalog-row`（button / label 双形态），`.catalog-pair` | 同槽位原地更新；缩略图 canvas 按帧预算异步绘制；批量模式内联 checkbox |
| 指标与刻度轨 | `.metrics > .metric`；`canvas.slot-rail` | 三段读数 + 48 段轨道（已确认 primary / 当前 ink 高点 / 待配码 error / 未扫 layer-2），增量重绘 |
| 进度 | `<progress class="scan-progress">` + 刻度轨 | 语义保留给读屏，视觉由刻度轨承担；`aria-label` 实时值 |
| 扫码读数 | `.scan-top`（Barlow `gauge` + `.scan-id`）+ `.scan-frame`（四角定位标） | 二维码同步 canvas 720×720、像素级最近邻；槽号翻转用双 keyframe 类，无强制重排 |
| 底部面板 | `dialog.sheet`（原生 dialog 焦点陷阱）+ `.sheet-grip` 下拉关闭 | 手机底部全宽圆角顶；`sheet-actions` 粘底；`cancel` 在繁忙时被拦截 |
| 跳转网格 | `.jump-grid > .jump-cell.is-done/.is-current/.is-next/.has-issue` | ≥46px 单元；方向键/Home/End/PageUp/PageDown；`aria-current="step"` |
| 通知条 | `#notice`（ink 反色）+ `.notice-action`（44px） | 4.2s 自动消失；带撤销动作时 6s；不打断操作 |
| 底栏 | `.dock > .nav-btn[aria-current]` + `.nav-indicator` | 4 等分；指示器几何预缓存，跟手零布局读取；弹簧 `linear()` 220→345ms |
| 顶栏 | `.topbar`（brand + `NN / 页面` + 离线） | 52px；面包屑 `aria-label="当前位置"` |

状态协议统一使用原生语义：`aria-pressed`、`aria-current`、`aria-expanded`、`aria-invalid`、
`:disabled`、`:focus-visible`、`:has()`；不发明私有 data-* 词表，保证读屏与样式同源。

---

## 7. 动效语言

- 时长：`press 80ms / state 140ms / enter 180ms / geometry 220ms / sheet 280ms / odometer 220ms`。
- 曲线：productive `cubic-bezier(0.2,0,0,1)`；decelerate `cubic-bezier(0.05,0.7,0.1,1)`；
  弹簧由 `make-tokens.mjs` 对阻尼振子采样成 CSS `linear()`（WebView 159 无原生 `spring()`）：
  `spring`（k=520, c=34）345ms 与 `spring-soft`（k=320, c=28）455ms，用于底栏指示器与弹层入场。
- 编排：
  - 页面切换：1:1 跟手 `translate3d`，12% 页宽阈值即时落位（无弹簧/惯性，尊重 2.0 用户裁决）；
    点击切换用纯 CSS `page-enter` 170ms 淡入上移 6px，不在 JS 中强制重排。
  - 扫码推进：二维码同步替换零过渡（保证扫码枪即扫即读）；槽号 180ms 上滑淡入（双 keyframe 类）；
    刻度轨增量重绘；触觉 `haptic('light')` 12ms。放弃一切可能延迟扫码的位移动画。
  - 弹层：`sheet-in` 280ms spring-soft（手机 `sheet-up` 24px 上移）；底栏指示器 spring 345ms。
  - 按压：按钮 80ms 明度/内凹反馈，chip 140ms 换填充；不缩放（避免扫码误触与重排）。
- `prefers-reduced-motion: reduce`：所有 `--motion-*` 归 0ms，所有 transition/animation 关闭，
  JS 侧不创建任何动画类（`a11y.cjs` 校验按钮 transitionDuration=0）。

---

## 8. 可访问性

- WCAG 2.2 AA 全量 + 正文 AAA 7:1；对比度 35 对自动审计（`contrast.json`）。
- 目标：默认控件/导航 48px，紧凑最小 44px；跳转格 ≥46px；通知动作 44px；无小目标（`a11y.cjs`）。
- 焦点：3px 实线 `--focus` + 2px 偏移（深浅均 ≥3:1）；页切换后标题在下一帧获得焦点；
  弹层原生焦点陷阱与归还；`Esc` 逐层关闭（全局 `partFlowBack` 顺序：弹层 → 批量模式 → 上一页）。
- 键盘等价：`Alt+←/→`、`Ctrl+PageUp/Down`、横向滚轮/Shift+滚轮翻页；跳转网格方向键 +
  Home/End/PageUp/PageDown；所有交互均有可见按钮等价路径。
- 读屏：单一 `h1`/页，`main`/`nav`/`header` 地标，`#nav-announcer` 与 `#scan-announcement`
  实时区；二维码 canvas `role="img"` + 地址/料号/序号标签；错误 `role="alert"`；进度 `aria-label`。
- 缩放与对比：`data-textsize="large"` 112.5% 全局放大且零横向溢出；320px 窄屏审计通过；
  `prefers-contrast: more` 提升描边；`forced-colors` 保留实线边框、隐藏装饰伪元素。

---

## 9. 认知与工效规则

- 每屏一个主操作，选项 ≤4（分段：明暗 3、密度 2、字号 2；筛选 4 芯片）；主操作置于底部拇指热区
  （扫码确认 56px 高，底栏可及）。
- 结果留在原位：校验错误置顶+行内，不跳页；料号编辑保存后滚动回原行并聚焦。
- 变化盲视：已扫/当前/未扫/待配码四态颜色+形状+文字+位置；推进时槽号与刻度轨同时变化。
- 状态可见性：删除/清空/重置/日期更新后提示条给 6 秒撤销；跳序与换单不可自动撤销，先确认。
- 强光与手套：浅色纸面 + 墨黑正文 7:1+；2px 信号条与高对比主按钮；48px 目标与 8px 间距；
  文本不依赖细字重（正文 450+，微标签 600）。
- 警报预算：同一时间仅一个模态；普通提示用非阻塞 Toast（4.2s），阻断级错误留在页面直至解决。

---

## 10. 2030–2040 设计语言：「环境仪器 · Ambient Instrument」

由 future-2030-2040.md 的十项判断收敛为十条原则，每条在 3.0 已有可验证落点：

| # | 原则 | 含义 | 3.0 落点（已验证） |
| --- | --- | --- | --- |
| 1 | Glance-first 读数 | 1 秒内读懂状态，不读长文 | 190px 内大号地址 + 刻度轨 + 四态网格；`visual.cjs` 扫码页审计 |
| 2 | Zero-latency optimistic | 反馈先于 I/O，持久化不阻塞观感 | 同步快照启动（`localStorage` + IDB 校验）；缩放/搜索/翻页 < 1.5ms；QR 同步出码 |
| 3 | Prepare-ahead 代理预备 | 系统预计算下一步，但不代行确认 | 缓存视图/目录令牌；空闲预热索引；二维码引擎离屏模块位图 |
| 4 | Adaptive density & context | 密度/字号/对比随环境与无障碍切换 | `data-density`、`data-textsize`、`prefers-contrast`、`forced-colors` 四轴覆盖 |
| 5 | Local-first trust | 数据只在本机、可导出、可审计 | 零网络请求；IndexedDB 原子快照 + 一致性校验；备份含发号记录；撤销账本 |
| 6 | Haptic grammar | 触觉作为确认语言 | `haptic('light'|'warn'|'select')`：扫码确认 12ms、错误波形、跳转轻触 |
| 7 | Ambient status | 状态在外周可见而不打断 | 刻度轨、离线点、底栏指示器、Toast 无动作自动消退 |
| 8 | Intent-aware defaults | 用常识代用户做决定 | 校验自动保留同序进度、自动关联模板前缀、自动生成同类连续单、更新日期只向前 |
| 9 | Multimodal redundancy | 屏幕、触觉、语音/AI 转录互为冗余 | 相机照片识别（ZXing）+ 手动原文 + 剪贴板 + AI 提示词；读屏实时区 |
| 10 | Forward-compatible identity | 身份与协议可延伸到手表/HUD/眼镜 | 语义令牌与数据模型分离；`data-*` 上下文轴；大号读数可映射到 60pt 微屏/AR HUD |

未来路线：Wear OS/HUD 伴屏（只读刻度 + 确认）、GS1 Digital Link/DPP 原始码解析层、
强光/手套自动场景档、离线端侧 OCR。设计系统为它们预留的是**协议与层级**，不是新皮相。

---

## 11. 反模式（明确禁止）

- 用颜色单独表达状态；用阴影堆叠替代 1px 细线；在扫码主路径加入位移/过场动画。
- 一屏多个实心主按钮；把 destructive 设为默认焦点；用可消失的 Toast 承载不可丢失的信息。
- 密度档缩小按钮或触控盒；大字号只改字号不改行高/容器（导致溢出）；16px 以下输入框字号。
- 料号/序号用比例数字或会混淆 0/O、1/I/l 的字体；中文套负字距；中英混排不对齐。
- 在点击/键盘处理器内同步读取布局（`scrollY/clientWidth/getBoundingClientRect`）造成强制重排。
- 把 35 套体系平均混合；复制消费级 24px 圆角、全圆角按钮、弹性过冲与玻璃模糊。

---

## 12. 纲领 → 可验证产出映射

| 纲领条目 | 产出 | 验证命令 / 证据 |
| --- | --- | --- |
| 35 份跨体系调研 + 索引 | `docs/research/*.md`、`docs/research/README.md` | 文件计数 35 份、每份 11 维 + 2030–2040 + Sources |
| 令牌与色板（OKLCH/8 套/弹簧采样） | `tokens/spec.json`、`scripts/make-tokens.mjs`、`src/assets/tokens.css`、`tokens.js` | `node scripts/make-tokens.mjs --check` |
| 对比度约束（35 对 × 8 套） | `scripts/audit-contrast.py`、`docs/evidence/contrast.json` | 全部 PASS，正文 ≥7:1 |
| 字体三声部与子集 | `src/assets/fonts/*.woff2`、`licenses/fonts.txt` | `visual.cjs` 字体加载 + `compare/type-A/B/C.png` |
| 密度/字号轴 | `tokens.css` 高度令牌、`app.js` `readHeights()` | `visual.cjs` density-A/B/C 实测；`a11y.cjs` largeTextScale |
| 组件矩阵 + 状态四重编码 | `src/assets/style.css`、`index.html`、[components.md](components.md) | `visual.cjs` 像素取色 + 布局/文本碰撞审计 0 问题 |
| 排版零容忍 | `test/visual.cjs` `layoutAudit()` | 0 重叠 / 0 裁切 / 0 溢出 / 0 槽位漂移（含 320px、大字号、紧凑） |
| 动效与 reduced-motion | `tokens.css` 动效令牌、`style.css` keyframes、`nav.js` | `nav.test.cjs` + `a11y.cjs`（令牌 0ms、transition 0s） |
| 可访问性（AA + 正文 AAA） | 语义 HTML、ARIA、焦点/目标/强制色 | `a11y.cjs` 21 项全过 |
| 认知/工效（确认·撤销·触觉） | `app.js` 确认边界、撤销 Toast、`MainActivity.haptic` | `smoke.cjs` 领域流程 + 代码审阅 |
| 2030–2040 伏笔 | 第 10 节映射表 | 每条对应已验证落点 |
| 性能代差 | 同步快照启动、倒排索引、视图缓存、原地虚拟窗口、同步 QR | `test/bench.cjs --compare` → `docs/evidence/speedup.json` |
