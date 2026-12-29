# 组件矩阵

每个组件对应 `src/assets/style.css` 中的选择器与 `tokens.css` 中的令牌。实测样张见 `docs/evidence/shots/`，对比数据见 `docs/evidence/visual.json`。

| 组件 | 选择器 | 尺寸 / 命中 | 令牌 | 状态与语义 |
| --- | --- | --- | --- | --- |
| 顶栏 | `.topbar` | 60px，桌面 72px | `--border`, `--paper` | 品牌、`.breadcrumb`、`.offline` 三点状态 |
| 主按钮 | `.btn.primary` | 高 48px，圆角 6px | `--primary`, `--on-primary` | 每屏仅一个；按下变色调，不缩放 |
| 次级按钮 | `.btn.tonal/.outline/.text` | 高 48px | `--tonal`, `--line`, `--focus` | 动词+宾语；破坏性用 `.danger` |
| 分段控件 | `.segmented > .seg-btn` | 高 48px | `--layer`, `--tonal` | `aria-pressed` 驱动填充与圆角 |
| 筛选芯片 | `.filter-chip` | 最小 48×48px | `--tonal`, `--line` | 勾选图标 + 填充 + 药丸三重编码 |
| 搜索字段 | `.search-field` | 高 52px，输入 16px | `--surface`, `--line` | 持久标签、清除按钮、粗指针防缩放 |
| 卡片 | `.card` | 内边距 16px，紧凑 12px | `--surface`, `--border`, `--radius-lg` | 1px 细线，最多一层嵌套 |
| 指标格 | `.metric` | 3 列等宽 | `--layer`, `--font-mono` | `tabular-nums`，数字不抖动 |
| 目录虚拟列表 | `#catalog`, `#catalog-window` | 固定行高 56px，配对 140px | `--row-pad`, `--hairline` | 仅渲染视口 ±240px 内的行，DOM 池复用 |
| 目录行 | `.catalog-row` | 高 56px，配对 54px | `--surface`, `--layer` | 缩略图、料号、左右标、供应商、生产日期、状态徽标 |
| 错误摘要 | `.error-panel` | 左侧 4px 强调线 | `--error`, `--surface` | 置顶、移焦点、跳转链接、行内同文案、`aria-invalid` |
| 分页轨道 | `.pager-track` | 100% 视口宽 | `touch-action: pan-y` | `translate3d` 合成层，12px 方向锁、1:1 跟手、25% 阈值落位 |
| 底栏 | `.dock` | 4 等分，按钮 56px | `--surface`, `--tonal` | `.nav-indicator` 随手势进度滑动，`aria-current` |
| 面包屑 | `.breadcrumb` | 顶栏内联 | `--muted`, `--ink` | `aria-label="当前位置"`，与路由同步 |
| 进度条 | `.scan-progress` | 高 8px，直角 | `--layer-2`, `--primary` | 原生 `<progress>`，`aria-label` 实时值 |
| 序号网格 | `.jump-grid > .jump-cell` | 最小 46×46px | `--tonal`, `--primary`, `--warm` | 四态填充 + `!` 标记，方向键/Home/End |
| 弹层 | `dialog.sheet` | 宽 ≤530px，圆角 20px | `--shadow-sheet`, `--motion-sheet` | 原生焦点陷阱、`.sheet-grip` 下拉关闭、焦点回收 |
| 状态徽标 | `.badge`, `.badge-ok/.warn/.unit/.template` | 高 26px | `--tonal`, `--warm`, `--hero` | 始终附文字，不靠颜色单独表达 |
| 焦点环 | `:focus-visible` | 3px 实线 + 2px 偏移 | `--focus` | 深色下 ≥3:1，reduced-motion 不隐藏 |
| 通知与播报 | `.notice`, `#nav-announcer` | 固定底部 / sr-only | `--ink`, `--paper` | `role="status"`, `aria-live="polite"` |

## 密度方案实测

`docs/evidence/compare/density-56.png` / `48.png` / `44.png` 三组同屏对比：56px 同屏 6 行、48px 与 44px 同屏 7 行。48px 满足 M3 48dp 与 WCAG 44px 底线且留有安全余量，作为紧凑档行高；舒适档保持 56px。

## 导航定位方案实测

`compare/header-A.png` / `B.png` / `C.png`：A 顶栏 60px、面包屑常驻、输入框起始 150px；B 隐藏面包屑失去定位；C 起始 127px 但多一层步骤文字。选 A。

`compare/scan-A.png` / `B.png` / `C.png`：三方案二维码均为 388px（受容器宽度限制）；A 保留四页 Dock 与定位联动，确认按钮底边 711px 在 915px 视口内。选 A。
