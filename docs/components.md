# 组件矩阵（标定 · DATUM 3.0）

每个组件对应 `src/assets/style.css` 中的选择器与 `tokens.css` 中的令牌。实测样张见
`docs/evidence/shots/`，对比数据见 `docs/evidence/visual.json`。

| 组件 | 选择器 | 尺寸 / 命中 | 令牌 | 状态与语义 |
| --- | --- | --- | --- | --- |
| 顶栏 | `.topbar` | 52px（桌面 56px） | `--border`, `--paper` | 品牌图标 28px + `NN / 页面` 面包屑 + 离线微标签 |
| 页头 | `.page-head` | 底部 1px 细线，下边距 12/16px | `--type-title-*`, `--border` | overline 编号 + 24px 标题 + 右侧动作 |
| 主按钮 | `.btn.primary` | 高 48px（`.sm` 44px，扫码 56px），半径 6px | `--primary`, `--on-primary` | 每屏仅一个；`inset 0 -2px` 压边；按下变明度不缩放 |
| 次级按钮 | `.btn.tonal/.outline/.text/.danger` | 48 / 44px | `--tonal`, `--line`, `--focus`, `--error` | 动词+宾语；破坏性用 `.danger`（描边）+ 确认框内实心 |
| 分段控件 | `.segmented > .seg-btn[aria-pressed]` | 44px，容器 3px 内衬 | `--layer`, `--tonal`, `--primary` | 选中=tonal 填充 + primary 边框；立即重算布局 |
| 筛选芯片 | `.filter-chip[aria-pressed]` + `.chip-count` | 最小 44×44px | `--surface`, `--line`, `--tonal` | 勾选图标 + 填充 + 描边三重编码；等宽计数 |
| 搜索字段 | `.search-field` | 48px 高，输入 16px | `--surface`, `--line` | 持久标签（sr-only + placeholder）、48px 清除按钮 |
| 卡片 | `.card` | 内边距 16 / 紧凑 12px，半径 12px | `--surface`, `--border`, `--radius-lg` | 1px 细线，最多一层嵌套；composer 顶部 56px 信号条 |
| 指标格 | `.metrics > .metric` | 3 列等宽，1px 内部分隔 | `--paper`, `--font-mono` | `tabular-nums`；数字 22px + 微标签 overline |
| 刻度轨 | `canvas.slot-rail` | 高 18px，全宽 | `--primary`, `--ink`, `--layer-2`, `--error` | 每件一档；已确认 primary / 当前 ink 高点 / 待配码 error / 未扫 layer-2；增量重绘 |
| 目录虚拟列表 | `#catalog`, `#catalog-window` | section 42 / variant 28 / row 56 / pair 132 / empty 192px（紧凑 38/26/48/120/176） | `--h-*` 高度令牌 | 仅渲染视口 ±240px；同槽位原地更新，节点池复用；与引擎 offset 逐像素一致 |
| 目录行 | `.catalog-row`（button / label） | 高 56 / 48px；缩略图 40px canvas | `--surface`, `--layer`, `--hairline` | 料号 + 左右侧标 + 元信息单行省略 + 生产日期 + 四态徽标；批量模式 checkbox |
| 成对行 | `.catalog-pair` | 132 / 120px，标题 24 / 20px | `--layer`, `--line`, `--radius-md` | 左右雾灯配对，行高自动均分（≥44px） |
| 空态 | `.catalog-empty` | 192 / 176px | `--surface`, `--border` | 未就绪 / 无匹配（含重置按钮）/ 空库三态 |
| 错误摘要 | `.error-panel` | `error-soft` 底 + 4px 左边 | `--error`, `--error-soft` | 置顶、移焦点、`返回修改`、同文案 `aria-describedby` |
| 报错条 | `.form-error` | 13px 650 | `--error` | `role="alert"`，与字段 `aria-invalid` 成对 |
| 分页轨道 | `.pager-track` | 100% 视口宽 | `touch-action: pan-y` | `translate3d` 合成层；10px 方向锁；1:1 跟手；12% 阈值落位；纯 CSS `page-enter` 170ms |
| 底栏 | `.dock` | 4 等分，按钮 56px，高 60px | `--surface`, `--tonal` | `.nav-indicator` 几何预缓存零布局读取；手写弹簧 `linear()` 345ms；`aria-current` |
| 面包屑 | `.breadcrumb` | 顶栏内联等宽 12px | `--muted`, `--ink`, `--primary` | `aria-label="当前位置"`；`01 / 清单` 与页内 overline 同步 |
| 扫码读数 | `.scan-top`, `.scan-slot`, `.scan-part` | 地址 `gauge` 57.6–92px；料号 18–24px | `--font-display`, `--font-mono` | 大号地址 + 料号 + 序号/模板提示；槽号双 keyframe 翻转 180ms |
| 二维码画布 | `.scan-frame canvas`, `.catalog-thumb canvas`, `.image-preview canvas` | 720 / 88 / 320 设备像素；CSS `image-rendering: pixelated` | `--qr-bg`, `--qr-ink` | JS 引擎同步出码（版本 1–40，纠错 M）；四角定位标；`role="img"` + 描述 |
| 进度 | `<progress class="scan-progress">` | 语义保留，视觉隐藏 | — | `aria-label` 实时值；视觉由刻度轨承担 |
| 跳转网格 | `.jump-grid > .jump-cell` | 最小 46×46px | `--primary`, `--success-soft`, `--warm` | 四态填充 + `!` 标记；方向键/Home/End/PageUp/Down；`aria-current="step"` |
| 弹层 | `dialog.sheet` | 桌面 ≤560px，手机底部全宽圆角 18px 顶 | `--shadow-sheet`, `--motion-sheet` | 原生焦点陷阱、`.sheet-grip` 拖拽关闭、粘底操作栏、`partFlowBack` 回收 |
| 确认框 | `dialog#confirm-dialog` | 底部 sheet 样式，按钮等宽 48px | `--primary`, `--error` | 破坏性操作用实心 `--error` 且默认焦点在取消（`autofocus`） |
| 状态徽标 | `.badge`, `.badge-ok/.warn/.unit/.template/.danger` | 高 24px，半径 4px | `--layer`/`--success-soft`/`--warm`/`--tonal`/`--error-soft` | 始终附文字；不靠颜色单独表达 |
| 通知条 | `#notice`, `.notice-text`, `.notice-action` | 动作按钮 44px；4.2s / 含撤销 6s | `--ink`, `--paper`, `--shadow-pop` | `role="status"`；撤销删除/清空/重置/日期更新 |
| 焦点环 | `:focus-visible` | 3px 实线 + 2px 偏移 | `--focus` | 深浅 ≥3:1；reduced-motion 不隐藏；forced-colors 保留 |
| 死区/跳转 | `.skip` | 固定左上 | `--primary` | 键盘首个焦点，跳至 `#main` |

## 实测对比（`docs/evidence/compare/`）

- **密度** `density-A/B/C.png`：舒适 56px 同屏 8 行 / 紧凑 48px 同屏 9 行（最小触控 45px）/
  大字号 63px 同屏 6 行（根字号 18px）。默认舒适；紧凑只收紧列表容器；大字号等比放大触控盒。
- **扫码布局** `scan-A/B/C.png`：412px 手机上三方案二维码都达到内容区上限 384px；A 保留顶栏、
  离线状态、四页 Dock 与手势分页联动，确认按钮底边 759px 在 915px 首屏内；B 隐藏导航无尺寸收益；
  C 缩小地址读数无收益。选 A。
- **字体** `type-A/B/C.png`：A = Barlow Condensed + Geist + IBM Plex Mono（DATUM）；
  B = Geist 粗体读数；C = 2.0 系统字体。选 A（仪器读数气质 + 点阵零/带尾 1 辨识度）。
