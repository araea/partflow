# daisyUI 5.8.3 调研档案

> 调研日期：2026-12-29 · 样本版本：daisyUI 5.8.3（官网与 npm 一致；解包 `daisyui-5.8.3.tgz` 逐条核对 `theme/light.css`、`components/*.css`）
> 一句话定位：**给 Tailwind CSS 加一层「语义类名 + OKLCH 主题变量」的纯 CSS 组件层**，无 JS 依赖。
> 说明：本档案只取机制与数值，不照搬皮相；「对顺码」的判断基于 PartFlow 3.0 的离线、单手、强光、高密度、逐件确认前提。

## 1. 设计哲学与定位

一句话：daisyUI 把「可换主题的语义组件」做成纯 CSS 类——HTML 只写 `btn btn-primary`，颜色全部走 CSS 变量，换肤只改 `data-theme`，不写一条 `dark:` 分支。

三条原则：

1. **语义类优先，工具类做微调**：`btn`、`card`、`table`、`modal` 等 68 个组件类负责结构与默认样式；颜色用语义角色（`primary`、`base-100`…）；需要变化时再用 Tailwind 工具类覆盖（官网："modify them using Tailwind CSS utilities"）。
2. **主题 = CSS 变量集合，切换 = 属性**：20 个颜色变量 + 8 个非颜色变量构成一个主题；`[data-theme="name"]` 放在任意元素上即可换肤，可嵌套；默认 `light --default, dark --prefersdark`。
3. **纯 CSS 交付，行为交给 HTML**：无 JS 依赖、无运行时；交互直接用原生 `<dialog>`、`popover`、`<details>`、checkbox/radio、`<form method="dialog">`。

关键数字：68 个组件、600+ 工具类、35 个内置主题、0 JS 依赖；npm 包解包 2,901,882 B（约 2.9 MB，实际产出经 Tailwind 扫描按需生成）；浏览器门槛继承 Tailwind v4（Chrome 111+ / Safari 16.4+ / Firefox 128+）。

对顺码的意义：它是「主题属性切换」「语义色对」「尺寸乘数」「原生 dialog 语法」四项机制最干净的样本；但构建链、默认 40px 尺寸与罐头主题不能照搬。

## 2. 度量体系

daisyUI 不自带 spacing 刻度，间距沿用 Tailwind 的 `--spacing: 0.25rem`；组件尺寸由主题变量乘整数倍生成。

| 项目 | 取值（默认主题） | 说明 |
| --- | --- | --- |
| 表单尺寸基数 | `--size-field: 0.25rem`（4px） | 按钮、输入框共用 |
| 选择器基数 | `--size-selector: 0.25rem`（4px） | checkbox / radio / toggle |
| 按钮与输入高度 | `calc(size-field × 6/8/10/12/14)` = 24/32/40/48/56px | xs / sm / md / lg / xl；md 默认 40px |
| 按钮字号 | 11 / 12 / 14 / 18 / 22px | `.6875/.75/.875/1.125/1.375rem` |
| 按钮内边距 | 8 / 12 / 16 / 20 / 24px；md gap 6px | font-weight 600 |
| checkbox 尺寸 | 16 / 20 / 24 / 28 / 32px（4–8×） | 默认 24px（6×） |
| 圆角 | `--radius-box` 8px / `--radius-field` 4px / `--radius-selector` 8px | 5.8.3 light 主题实测；文档示例给 1rem/0.25rem/0.5rem，均为主题级可调 |
| 线宽 | `--border: 1px` | 边框与分隔 |
| 立体度 | `--depth: 1` | 0 为纯扁平 |
| 噪点 | `--noise: 0` | 0 关闭，1 为满强度纹理 |
| 断点 | 40 / 48 / 64 / 80 / 96rem = 640 / 768 / 1024 / 1280 / 1536px | Tailwind 默认 sm–2xl |
| 模态框 | `.modal-box` 宽 91.6667%、`max-width: 32rem`、padding 1.5rem、`max-height: 100vh` | `modal.css` 实测 |

要点：改 `--size-field` 一个值，按钮与输入框五档同比例缩放——这是 daisyUI 最值得借鉴的「一个基数 × 整数倍」度量法。默认 md=40px 小于 48px 触控目标；顺码若借用，应把主档定为 12×（48px）、紧凑档 11×（44px）。

## 3. 令牌架构

每个主题 = 一个 CSS 变量块。5.8.3 的 light 主题实测（`theme/light.css`，节选）：

```css
:root,:root:has(input.theme-controller[value=light]:checked),[data-theme="light"] {
  color-scheme: light;
  --color-base-100: oklch(100% 0 0);
  --color-base-200: oklch(98% 0 0);
  --color-base-300: oklch(95% 0 0);
  --color-base-content: oklch(21% 0.006 285.885);
  --color-primary: oklch(45% 0.24 277.023);
  --color-primary-content: oklch(93% 0.034 272.788);
  --color-error: oklch(71% 0.194 13.428);
  /* secondary / accent / neutral / info / success / warning 及各自 -content */
  --radius-selector: 0.5rem; --radius-field: 0.25rem; --radius-box: 0.5rem;
  --size-selector: 0.25rem; --size-field: 0.25rem;
  --border: 1px; --depth: 1; --noise: 0;
}
```

令牌清单共 28 个变量：

| 组 | 变量 | 数量 |
| --- | --- | --- |
| 表面 | `--color-base-100` / `base-200` / `base-300` / `base-content` | 4 |
| 品牌与中性 | `--color-primary/secondary/accent/neutral` + 各自 `-content` | 8 |
| 状态 | `--color-info/success/warning/error` + 各自 `-content` | 8 |
| 形状与密度 | `--radius-box` `--radius-field` `--radius-selector` `--size-field` `--size-selector` `--border` | 6 |
| 质感 | `--depth` `--noise` | 2 |

机制细节：

- 自定义主题用第二个插件块：`@plugin "daisyui/theme" { name: "mytheme"; default: true; prefersdark: false; color-scheme: light; themecontroller: true; --color-primary: oklch(55% 0.3 240); … }`。覆盖内置主题沿用同名（`name: "light"`）只写要改的变量，其余继承；全新主题必须写全 28 个变量。
- `color-scheme` 是主题的一部分，保证滚动条、原生控件与自动填充色跟随明暗。
- 主题选择器成对生成：`[data-theme="x"]` 与 `:root:has(input.theme-controller[value=x]:checked)`；后者会在根节点解析 `:has()`，可用 `@plugin "daisyui" { exclude: themecontroller; }` 或主题块 `themecontroller: false` 关掉。
- 嵌套：`data-theme` 可放任意元素，文档明确「可无限嵌套」：`<html data-theme="dark"><div data-theme="light">…</div></html>`。
- `dark:` 不是必需：官方提供 `@custom-variant dark (&:where([data-theme=night], [data-theme=night] *));` 仅作迁移兼容；包内 61 个组件 CSS 里 `dark:` 出现 0 次。
- v4 → v5 改名：`--p/--pc/--b1/--b2/--bc` 等短变量全部移除，改用 `--color-primary/--color-primary-content/--color-base-100`；`oklch(var(--p))` 改为 `var(--color-primary)`。
- 主题生成器（daisyui.org/tools/theme-builder）可视化编辑同一组变量，导出 `@plugin "daisyui/theme"` 块或纯 `[data-theme]` CSS 变量块（可脱离构建使用）。
- 35 个内置主题全部用 OKLCH 书写；dark 样例：base-100 `oklch(25.33% 0.016 252.42)`、primary `oklch(58% 0.233 277.117)`。

顺码对照：2.0 的 7 语义角色（paper / surface / layer / layer-2 / primary / tonal / hero）加前景色，可无损映射为「表面三档 + role/content 对」；缺的是 `color-scheme`、主题选择器双轨与 8 个非颜色主题变量。

## 4. 组件语法

- **类名组合**：`<button class="btn btn-soft btn-primary">`；风格 `btn-outline/soft/dash/ghost/link/neutral/primary/...`，尺寸 `btn-xs…xl`，形状 `btn-square/btn-circle`，宽度 `btn-wide/btn-block`，状态 `btn-active/btn-disabled`（优先原生 `disabled`）。
- **语义色对自动配对**：`btn-primary` 同时把 background/border 设为 `primary`、文字设为 `primary-content`；`bg-primary/50` 用透明度修饰（Tailwind 插件下可 0–100 任意值，CDN 版仅 10 的倍数）。
- **Modal 四法**（官网表格）：`<dialog>` + `showModal()` 推荐（Esc 关、锁背景、原生焦点）；`popover` 属性（Esc 关、不锁背景）；checkbox hack（legacy，无 Esc、不锁背景）；锚点链接（legacy）。
- 推荐结构：

```html
<dialog id="m1" class="modal modal-bottom sm:modal-middle">
  <div class="modal-box">…</div>
  <form method="dialog" class="modal-backdrop"><button>close</button></form>
</dialog>
```

- 相关类：`modal-box`（内容盒）、`modal-action`（右对齐按钮行，margin-top 1.5rem、gap .5rem）、`modal-backdrop`（点外关闭）、`modal-toggle`（legacy checkbox）、`modal-open`、`modal-top/middle/bottom/start/end`。所有 modal 样式只挂在 `.modal` 类上，元素本身是 `<dialog>`、`popover` 还是 div 由使用者决定。
- **其他原生承载**：`collapse` 可用 `<details>`/checkbox；`dropdown` 用 `<details>` 或 popover；`drawer` 用 checkbox + label；`theme-controller` 是 radio + label（纯 CSS 换肤）；`swap` 用 checkbox；`<progress>` 对应 `progress` 组件，`--radialprogress` 用 `@property` 注册。
- **配置块**：`@plugin "daisyui" { themes: light --default, dark --prefersdark; root: ":root"; include: ; exclude: ; prefix: "d-"; logs: false; }`；`include/exclude` 按组件名裁剪，`prefix` 给所有类加前缀。
- 官网自报「class 名减少 88%、DOM 字节减少 79%」（对照 114 类 / 2110 B → 14 类 / 427 B），属营销数据，但方向成立：语义类让模板行更短、更可读。

## 5. 动效规律

| 场景 | 时长 / 曲线 | 来源 |
| --- | --- | --- |
| 按钮状态 | `color, background-color, border-color, box-shadow, transform`；`.2s cubic-bezier(0,0,.2,1)` | button.css |
| 卡片 outline | `.2s ease-in-out` | card.css |
| Modal 容器 | overlay/visibility `.3s allow-discrete`、background `.3s ease-out`、opacity `.1s ease-out`；`@starting-style` 从 0 起 | modal.css |
| modal-box | translate `.3s ease-out`、scale `.3s ease-out`、opacity `.2s ease-out 50ms`、box-shadow `.3s ease-out` | modal.css |
| 遮罩 | `oklch(0% 0 0 / .4)`，`.3s ease-out` 淡入 | modal.css |
| loading | `animate-spin 1s linear infinite` | Tailwind 默认 |

- 所有过渡包在 `@media (prefers-reduced-motion: no-preference)` 内：减少动效时整段不生效，而不是覆盖为 0ms。包内 61 个组件 CSS 共出现 406 处 `prefers-reduced-motion`。
- 无弹簧、无弹性过冲；`--depth` 只影响静态阴影/高光，不是动效。
- 时长集中在 0.1–0.3s，只做状态反馈，不承担叙事。

## 6. 信息密度与排版策略

- 没有 density 档位；「密度」靠直接换尺寸类（24–56px 五档）或改 `--size-field`。
- 默认排版：`table` 字号 .875rem（14px），单元格 padding-block .75rem / inline 1rem；表头 .875rem、字重 600、颜色 `color-mix(in oklab, base-content 60%, transparent)`、`white-space: nowrap`；`table-pin-rows/cols` 支持粘性表头与首列。
- `menu` 字号 .875rem、padding .5rem；激活项 bg `neutral`、fg `neutral-content`。
- `card` 用 `--radius-box`；可通过内嵌 checkbox/radio 做可选中卡片（`:has(>:checked)` 加粗 outline 至 4px）。
- 颜色层级只有 base-100/200/300 三档 + 1px 边框 + 透明度混合，不提供 elevation 阴影阶梯（阴影只作为 `--depth` 的附属）。
- 按钮字重 600、正文 14px 是默认审美；对料号/序号没有专门等宽数字方案，需借 Tailwind `tabular-nums` 工具类。

对顺码：表格参数（.875rem / 12px×16px 单元格 / 60% 表头）与 2.0 的 13–15px 字阶接近；但 40px 行高不够，需要 48px 主行 + 紧凑行并保持 `tabular-nums`。

## 7. 可访问性

- **原生优先**：推荐 `<dialog>` + `showModal()`（浏览器自带焦点陷阱与 Esc）；`<form method="dialog">` 把按钮 value 写回 `returnValue`；label + checkbox 的原生语义；`disabled` 原生属性优先于 `btn-disabled`。
- **forced-colors**：61 个组件 CSS 中 31 个含 `forced-colors` 规则（282 处）；如 card 在 `forced-colors: active` 下把 outline 设为 `highlight`。
- **reduced-motion**：组件级 406 处（见 §5）。
- **焦点**：按钮 `outline-offset: 2px`、`:focus-visible` 时 `outline-width: 2px; outline-style: solid`，颜色取按钮色或 `base-content`；card 2px outline，选中态加粗到 4px。
- **读屏**：legacy modal 需手写 `role="dialog"`、`aria-modal`，推荐法不用；`btn-disabled` 的文档用法要求配 `tabindex="-1" role="button" aria-disabled="true"`。
- **对比度不由框架保证**：daisyUI 只负责配对变量，不校验主题；用 `/50` 透明度降对比是官方推荐做法，需要自己审计 WCAG。
- **`color-scheme`**：每个主题声明，原生控件与滚动条跟随明暗。

## 8. 反模式

1. **默认目标偏小**：btn-md/input-md 40px、checkbox 默认 24px；不满足 48px 触控，需显式 `btn-lg` 或改基数。
2. **风格修饰笛卡尔积**：5 风格 × 5 尺寸 × 形状/宽度，HTML 上常是 4–6 个 class 的组合，模板审计与误用风险上升。
3. **罐头主题**：35 个主题以趣味审美为主（cupcake / synthwave / cyberpunk…）；与车间强光、工业品牌无关，也不保证对比度。
4. **用 `/50` 降对比当常规手段**：在一个主题里刚好的透明度，在另一主题可能跌破 4.5:1。
5. **legacy modal（checkbox / target hack）**：无 Esc、无背景锁定、无焦点陷阱，只适合无 JS 的极端降级。
6. **默认 `--depth: 1` 的立体按钮**：多层投影 + 内高光 + 文字阴影；强光下阴影不可靠，且与「细线分层」冲突，应设 0。
7. **根节点 `:has(theme-controller)`**：主题控制器让每个主题块都带根级 `:has()`；只用 `data-theme` 时关掉 `themecontroller`。
8. **把 daisyUI 当零依赖方案**：它绑定 Tailwind v4 构建链；不用 Tailwind 就拿不到 600+ 工具类，只能拷 CSS/变量思路。
9. **忘记 `color-scheme`**：切换主题后系统控件、滚动条、自动填充色不跟随。

## 9. 工程代价（零依赖原生可借鉴性）

- 依赖：Node + Tailwind CSS v4；`@plugin "daisyui"` + `@plugin "daisyui/theme"`；无运行时 JS。
- 体积：npm 包解包 2.9 MB，但 Tailwind 只输出用到的类；构建后可仅含主题变量块（约 1–2 KB）与所需组件 CSS。
- 浏览器门槛：Tailwind v4 基线 Chrome 111 / Safari 16.4 / Firefox 128；daisyUI 另用到 `@starting-style`、`allow-discrete`、`:has()`、`color-mix(in oklab)`、`@property`（modal / radial-progress）。Android 17 WebView 的 Chromium 满足；更旧 WebView 需降级。
- 可零构建移植的部分：28 个主题变量命名与主题选择器、`-content` 配对、尺寸乘数、`--depth` 公式、原生 dialog 结构。不可直接移植：Tailwind 变体系统（`sm:`、`dark:`）与工具类。
- 若要求 100% 零依赖：把 20 个颜色变量 + 8 个非颜色变量写成一份 CSS，按组件手写 CSS 子集（btn / modal / card / table / badge），预算 < 15 KB（不含字体）；引 Tailwind 构建则把「零依赖」变成「零运行时依赖」。

## 10. 审美取向与辨识度

- 识别特征：Tailwind 原子类 + 一两个 daisyUI 语义类混写的 HTML；中等圆角（box 8px / field 4px）；默认细微立体（depth 1 的投影 + 高光 + 可选噪点）。
- 主题是「调色盘区间」审美：35 个主题覆盖高饱和到低饱和，同一组件换主题即换气质；组件结构中性、可完全改色。
- 品牌辨识度来自主题变量而非组件形状；更像「组件乐高 + 主题皮肤」，而不是自带强烈个性的设计语言。
- 对顺码：不借皮相（圆角、默认 depth、罐头主题），只借「品牌色 = 主题变量」这一层，让 4 色板 × 浅深 = 8 套主题与 `data-theme` 一一对应。

## 11. 对顺码的可借鉴清单 Top 8

| # | 机制 / 取值 | 用法设想 | 风险 |
| --- | --- | --- | --- |
| 1 | `[data-theme]` 单属性切换 + 可嵌套 + 每主题带 `color-scheme` | 2.0 的 8 套色板改为 `data-theme="lake-light"`、`amber-dark` 等；`<html>` 设主题，局部预览可嵌套；原生控件随 `color-scheme` 变 | 嵌套主题的 `color-scheme` 只影响所在子树，需逐层设置；避免根级 `:has(theme-controller)` |
| 2 | 语义色对 `role` / `role-content`（primary ↔ primary-content） | 把 2.0 的 7 角色 + 前景色重命名成对；组件只引用成对变量，按钮底/字天然配对；生成器强制输出 `-content` | 配对不保证对比度；warning 之类浅底深字/深底浅字仍须跑 `audit-contrast.py` |
| 3 | `--size-field: 0.25rem` × 整数倍（6/8/10/12/14 = 24/32/40/48/56px） | 设 `--size-field: 4px`，主操作 12×=48px、紧凑 11×=44px；换密度只改一个基数 | 不得把交互目标改到 44px 以下；字号不要跟着乘数缩 |
| 4 | 主题级 `--depth: 0..1` 与 `--noise: 0` 开关（depth 公式：边框压暗 5%、阴影 30%、内高光 6%、文字阴影 15%） | 强光模式固定 `--depth: 0`、`--noise: 0`，靠 1px 线 + 色调表面分层；仅夜间主题可开 depth | 装饰阴影在强光下降低边界清晰度；默认应为 0，且不参与尺寸计算 |
| 5 | Modal 原生语法：`<dialog class="modal">` + `showModal()` + `<form method="dialog">` + `modal-backdrop` 表单 + `modal-bottom` | 底部面板继续用原生 `dialog.sheet`；确认值走 `form method="dialog"` 的 `returnValue`；点外关闭用 backdrop 表单；响应式位置用媒体查询手写 | 原生 dialog 的 `::backdrop`、滚动锁在 WebView 要实测；防误触确认框禁用点外关闭 |
| 6 | 语义类收敛 class 数（官网自报 114→14 类、2110→427 B） | 列表行、状态徽标、按钮各定 1 个语义类 + 少量状态类，模板不堆工具类；利于静态审计与 gzip | 变体组合过多会回到「语义类爆炸」；只保留少量变体（primary / tonal / outline / danger × 48px） |
| 7 | 主题块即完整可复制配置（28 个变量，双格式导出） | 给 `spec.json` 生成同构「主题卡」：每套 = 20 色 + 8 非色变量，复制即可用；主题构建器预览 | 与 `spec.json` 双写会漂移；保持 spec 唯一源，主题卡由脚本生成 |
| 8 | 透明叠色 `bg-primary/50`（`color-mix(in oklab, …)`） | 次级文字用 `color-mix(in oklab, var(--color-base-content) 60%, transparent)`，徽标底用 primary/12%，减少派生色令牌 | 60% 在浅底可能 <4.5:1；透明文字在强制对比/高对比模式下需回退为实色 |

## 12. 2030–2040 演进预判

1. **主题从「皮肤」变成「数据契约」**：主题块（20 色 + 8 变量）可被生成器、AI 与运行时共同读写，换肤 = 换一份变量数据，`[data-theme]` 继续做零 JS 接口。依据：daisyUI 已提供主题生成器双格式导出、`llms.txt` 与 MCP/skill 文档；Tailwind v4 把 `@theme` 变量直接映射为 CSS 变量与工具类。
2. **OKLCH + `color-mix()` + 相对颜色成为默认工作流，对比度由计算保证**：主题生成与审计合并，生成时按 WCAG/APCA 计算并抬升明度。依据：daisyUI 35 主题全 OKLCH；Tailwind v4 默认色板全 OKLCH，透明度用 `color-mix(in oklab)` 实现；顺码 2.0 生成器已自动抬升明度。
3. **组件边界继续向原生 HTML 收拢**：`<dialog>`、popover、`commandfor`、`closedby`、可定制 `<select>`、anchor positioning 逐步吃掉 JS 交互组件，组件库只剩「样式 + 令牌」。依据：daisyUI modal 首选 dialog、其余为 popover/checkbox 降级；MICL 10.0 已用 `commandfor` 与 `closedby`。
4. **主题、密度、对比度成为同层级可切换维度**：除明暗外，高对比（forced-colors、prefers-contrast）、降动效、降透明都作为主题变量维度同时切换，而非事后补丁。依据：`color-scheme` 已入主题块；MICL 每套配色提供 standard / medium / high contrast 六方案；daisyUI 组件 CSS 含 282 处 forced-colors 规则。
5. **设计系统交付转向「CSS 变量 + 语义类 + 机器可读说明」**：npm 运行时权重下降，零 JS、可拷贝的主题块与组件 CSS 成为主流分发物，构建器只做裁剪。依据：daisyUI 无 JS 依赖且提供生成器；Tailwind v4 把配置前移到 CSS（`@theme`）；Pico 停更说明纯罐头样式难持续，但变量/主题属性机制被吸收。

## Sources

- daisyUI 官网首页（68 组件、600+ 工具类、无 JS、版本 5.8.3）：https://daisyui.com/
- 安装与 CSS-first 配置：https://daisyui.com/docs/install/
- 主题（35 主题、OKLCH 变量、`data-theme` 嵌套、`daisyui/theme` 块、dark 变体映射）：https://daisyui.com/docs/themes/
- 配置项（themes / root / include / exclude / prefix / logs、themecontroller）：https://daisyui.com/docs/config/
- 颜色角色、`-content` 配对、透明度修饰：https://daisyui.com/docs/colors/
- 组件总表（68 组件）：https://daisyui.com/components/
- Button 文档：https://daisyui.com/components/button/
- Modal 文档（dialog / popover / checkbox 三法）：https://daisyui.com/components/modal/
- 主题构建器：https://daisyui.org/tools/theme-builder/
- 源码仓库：https://github.com/saadeghi/daisyui
- npm 包（5.8.3；`theme/light.css`、`components/*.css` 实测）：https://www.npmjs.com/package/daisyui
- Tailwind v4 浏览器最低版本：https://tailwindcss.com/docs/compatibility
