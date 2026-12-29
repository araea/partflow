# 准线 · Precision Lattice

顺码 2.0 的统一设计纲领。样本为 20 个设计系统与前沿研究；产出为本文件、`tokens/spec.json`、`src/assets/tokens.css`、`src/assets/tokens.js`、`src/assets/nav.js`。

## 定位

离线、单手、强光环境下的工业扫码工作台。Do-first 混合界面（Ant Design X）：录入 → 校验 → 配码 → 逐件确认，不使用对话气泡。每屏一个主操作，状态用文字、填充、标记和颜色四重表达，不用颜色单独承载信息。

## 调研账目

| 系统 | 关键取值与机制 | 采纳 / 不采纳 |
| --- | --- | --- |
| Material 3 Expressive | 8dp 网格；10 档圆角；标准弹簧 `cubic-bezier(0.27,1.06,0.18,1.00)`；48×48dp 目标 + 8dp 间距；密度 0/−1/−2/−3 每步 4dp 且字号不变；色调层替代重阴影 | 采纳 48px 目标、密度步长、色调分层、标准曲线；不采纳 35 种装饰形状与弹性动效 |
| MUI / Material UI | 8px 间距；4px 基础圆角；`enhanceDensity` 4/8/12/16/24/32/48px；焦点环 2px + 2px 偏移；150/250/300ms `(0.4,0,0.2,1)` | 采纳焦点环和密度阶梯；不引入 React 与 CSS-in-JS |
| GOV.UK Design System | 5px 节律；错误摘要置顶并移焦点、行内错误同文案；3px 高对比焦点；44×44 AAA 目标；单一主按钮；400% 缩放 | 采纳错误摘要与语义、单主按钮、44px 底线；不采纳零圆角与低密度 |
| Mantine | 10/12/16/20/32px 间距；2/4/8/16/32px 圆角；10 阶色阶、shade 6 浅色 / 8 深色；`focusRing:'auto'`；`respectReducedMotion` | 采纳按深浅切换主色阶与键盘专属焦点环 |
| Ant Design | 8px 网格 + 4px 半步；14/22px 正文；`tabular-nums`；100/200/300ms，`(0.08,0.82,0.17,1)`；3px 焦点宽；4.5:1 正文 / 3:1 交互 | 采纳 4px 半步、表格数字等宽、对比度门槛 |
| Ant Design X | RICH / Hybrid UI：Do-first；Awaken→Express→Confirm→Feedback 四阶段；结构化槽位与确认前置 | 采纳 Do-first 与四阶段反馈；不用 Bubble/Sender 对话组件 |
| HeroUI | 4px `--spacing` 全局缩放；8px 基础圆角；CSS-only 200ms 入 / 150ms 出；按下 `scale(0.97)`；每上下文一个 primary | 采纳按压缩放与单 primary；不采纳按下缩放（扫码误触风险） |
| Chakra UI | 4px 单位；7 语义角色/色板；150/200/300ms；z-index 阶梯；`data-state` 驱动 | 采纳 7 语义角色与 `data-state` 属性语法 |
| Ark UI | 45+ 无样式组件，Zag 状态机；`data-scope`/`data-part`/`data-state`；`--layer-index` 统一层叠；方向键/Home/End 表 | 采纳状态属性语法与统一层叠基数；不引入框架绑定 |
| React Aria | `onPress` 统一 tap/Enter/Space 与滚动取消；`FocusScope` contain+restoreFocus；`useSelectableCollection` 方向键/输入跳转；仅键盘显示焦点环 | 采纳统一 press 语义、弹层焦点回收、列表键盘表 |
| Apple HIG | 44×44pt 默认目标；Dynamic Type ≥200%；边缘滑动返回 + 实时预览；`directionalLockEnabled`；手势必须有可见等价按钮；Reduce Motion 改交叉淡入 | 采纳 44px 底线、边缘返回预览、方向锁、可见等价路径；不采纳仅手势操作 |
| Fluent 2 | 4px 网格；Comfortable/Cozy/Compact 三档密度只改间距不改目标尺寸；1px 轮廓 + 分层阴影；83/167/250ms；WCAG 2.1 AA | 采纳密度只改间距、1px 轮廓、三档时长 |
| shadcn/ui | 语义 CSS 变量对（background/foreground）；一个 `--radius` 派生 6/8/10/14/18px；`data-slot`；Rhea 4px 网格且触控行 ≥44px | 采纳变量对与派生圆角 |
| Radix UI | 9 步 4px 间距 4…64；`--scaling` 90–110%；APG 焦点管理与 typeahead；RTL | 采纳 9 步间距与 typeahead |
| Base UI | 150ms 可中断过渡；`initialFocus`/`finalFocus`；粗指针输入 16px 防缩放；`data-base-ui-swipe-ignore` 避免横向手势冲突 | 采纳 150ms 可中断、焦点恢复、横向滚动区手势豁免 |
| IBM Carbon | 2x Grid 8px；productive `(0.2,0,0.38,0.9)` 与 70/110/150/240ms；数据表行/头/工具栏等高；24px xs 行仅用于低优元信息；非色彩状态标记 | 采纳 productive 曲线与时长、列表行等高、非色彩标记；不采纳 24px 触控行 |
| Adobe Spectrum | 几何间距 1…96px；Major Second 1.125 字阶；3 档密度仅作用于集合容器；`density` 不改基本控件；4.5:1 正文 / 3:1 非文本；1.5× 行高、CJK ≤40 字/行；粗指针用 large 平台刻度 | 采纳仅对列表分档、1.5× 行高、非文本 3:1 |
| Vercel UI SDK / Geist | 4px 基数；6px 控件 / 8px 表面 / 1px 细线；默认静止，150–180ms 淡入、240ms 几何；等宽字体承载编号与地址；反对嵌套卡片、装饰阴影、药丸滥用 | 采纳静止优先、6/8px 圆角、细线层级、等宽数字；不采纳过度扁平导致的扫码焦点弱化 |
| daisyUI | `[data-theme]` 无 `dark:` 分支切换；语义类 + 原生 `<dialog>`；OKLCH 对比度 | 采纳主题属性切换与原生 dialog |
| MICL | 原生 HTML + 现代 CSS 实现 M3 Expressive；`--md-sys-*` 令牌；48px 目标；`forced-colors`；reduced-motion 全部时长归零 | 采纳原生元素优先、reduced-motion 归零；不引入 M3 装饰语言 |

## 冲突裁决

| 冲突 | 裁决 | 依据 |
| --- | --- | --- |
| 48px（M3）vs 32px（MUI/shadcn/Base）vs 24px（Carbon xs） | 主操作与列表行 48px，绝对底线 44px；只有非交互元信息可用 12px | 触屏工业场景 + WCAG 2.2 AAA + Fluent 密度不改目标 |
| 8px（M3/Carbon/Ant）vs 4px（Fluent/Geist/Chakra）vs 5px（GOV.UK） | 4px 原子、8px 主节律；长文帮助块允许 4px 微调 | 同时满足表格紧凑与表单呼吸 |
| 弹性动效（M3 Expressive）vs 静止（Geist/GOV.UK） | productive 曲线 `cubic-bezier(0.2,0,0.38,0.9)`、90/150/240/280ms；页面滑动 1:1 跟手、松手直接落位，不用弹簧与惯性 | 高频重复操作，动效不抢注意力，避免状态残留 |
| 装饰圆角（M3）vs 0px（Carbon/GOV.UK） | 控件 6px、表面 8px、卡片 12px、英雄区 20px、数据标记与状态条 0px、选中态药丸 | Geist/M3 形状收敛 |
| 重阴影（Fluent/Spectrum）vs 细线（Geist/GOV.UK） | 1px 轮廓 + 色调表面分层；仅原生 `<dialog>` 用一层柔和阴影 | 强光屏下阴影不可靠 |
| 对话式（Ant Design X）vs Do-first | Do-first 固定入口，四阶段文字反馈 | 确定性业务流程，不允许生成式 UI |

## 令牌与度量

- 色彩：OKLCH 计算生成，4 色板 × 浅深 = 8 套；每套 7 个语义角色（`paper`、`surface`、`layer`、`layer-2`、`primary`、`tonal`、`hero`）与对应前景色，另设 `success`/`warn`/`danger`/`focus`/`border`/`line`。生成器自动抬升/压暗明度直到全部文本对 ≥4.5:1、非文本对 ≥3:1。
- 间距：`--space-0`…`--space-11` = 0/2/4/8/12/16/20/24/32/40/48/64px。
- 圆角：`--radius-none/xs/sm/md/lg/xl/pill` = 0/4/6/8/12/20/999px；嵌套满足「外半径 − 间隙 = 内半径」（Spectrum）。
- 字阶：正文 15px/1.55，次级 13px/1.5，说明 12px/1.4，标题 18px/1.35，页标题 24px/1.2，展示 42px/1.08；料号、地址、数量、日期、序号一律 `--font-mono` + `tabular-nums`（13–14px）。
- 密度：`data-density="comfortable|compact"` 只改容器内边距与组间距（16/12/8px），字号与 48px 触控盒不变。
- 焦点：`:focus-visible` 3px 实线 `--focus` + 2px 偏移；深色下同样 ≥3:1。
- 层级：`--z-pager: 5`、`--z-dock: 10`、`--z-notice: 20`、`--z-backdrop: 100`、`--z-dialog: 110`。
- 动效：`--motion-press: 90ms`、`--motion-state: 150ms`、`--motion-geometry: 240ms`、`--motion-sheet: 280ms`，统一 `--ease-productive: cubic-bezier(0.2,0,0.38,0.9)`；`prefers-reduced-motion: reduce` 时全部归零。

## 组件矩阵

| 组件 | 语法 | 规则 |
| --- | --- | --- |
| 按钮 | `.btn.primary/.tonal/.outline/.text/.danger` | 48px 高；每屏一个 primary；按钮文案用「动词+宾语」；按下仅变色调不缩放 |
| 分段控件 | `.segmented > .seg-btn[aria-pressed]` | 48px 高；选中态形状变化 + 填充双层编码 |
| 筛选芯片 | `.filter-chip[aria-pressed]` | 48px 最小命中；勾选图标 + 填充 + 圆角三重编码 |
| 搜索字段 | `.search-field` | 16px 输入字号防 iOS 缩放；持久可见标签（sr-only + placeholder），清除按钮 48px |
| 列表行 | `.catalog-row` / `.virtual-spacer` | 48px 固定行高；等高表头与工具栏；单行 1px 细线；状态文字 + 徽标双编码 |
| 错误摘要 | `.error-panel` | 置顶、移焦点、列表可跳转到 `#draft`；行内同文案、`aria-invalid` |
| 底部面板 | `dialog.sheet` | 原生 `<dialog>` 焦点陷阱与 `partFlowBack` 回收；`.sheet-grip` 支持下拉关闭；显式关闭按钮 |
| 导航条 | `.dock > .nav-btn[aria-current]` | 4 页等宽；滑动药丸指示器与手势进度联动；图标中心对齐标签 |
| 排序进度 | `.scan-progress` | `<progress>` 原生语义；等宽数字显示 `cursor/total` |
| 序号网格 | `.jump-grid > .jump-cell` | 44px 最小单元；已扫/当前/未扫/待配码用填充 + 边框 + `!` 标记；方向键/Home/End |

## 排版网格

- 内容最大宽 900px（桌面）/ 全宽减 16px 边距（手机）；栏间距 12px。
- 手机纵向每屏最多 3 个视觉层级：页标题 → 卡片/分组 → 行；卡片最多嵌一层面板（Fluent 上限）。
- 文本行宽 ≤40 个汉字；所有数字列右对齐或等宽列对齐，禁止混排抖动。

## 手势与导航

见 `docs/gestures.md`，实现为 `src/assets/nav.js`；阈值、状态机、冲突矩阵与等价操作全部集中在该文件头部常量。

## 交付映射

| 条目 | 文件 | 验证 |
| --- | --- | --- |
| 令牌 | `tokens/spec.json`, `src/assets/tokens.css`, `src/assets/tokens.js` | `node scripts/make-tokens.mjs --check` |
| 对比度 | 8 套角色色 | `python3 scripts/audit-contrast.py` |
| 组件样张 | `docs/evidence/shots/` | `node test/visual.cjs` |
| 性能 | `docs/evidence/baseline.json`, `docs/evidence/bench.json` | `node test/bench.cjs` |
| 可访问性 | `docs/evidence/a11y.json` | `node test/a11y.cjs` |
| PWA | `manifest.webmanifest`, `sw.js`, `offline.html` | `node test/pwa.cjs` |
