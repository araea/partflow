# 重构计划与验收矩阵

> 2026-12-29 更新：横向手势已按用户要求简化为 1:1 跟手滑动、25% 阈值落位，删除弹簧、惯性投影、速度判定与中途接手状态机；现行口径见 `docs/gestures.md`。

## 基线

`1.13.0`（`b39fd8c`）：本地 WebView 离线工作台，Android 侧只负责照片选图、ZXing 解码与文件读写，HTML/CSS/JS 承载全部界面与数据逻辑。

实测基线（`docs/evidence/baseline.json`，由 `test/bench.cjs` 生成）：以 3000 条料号库、48 件清单、4 个页面为固定负载，测 `render()` 全量重绘、搜索过滤、目录缩略图生成与单件扫码切换的耗时。

## 架构目标

- 设计令牌单点生成：`tokens/spec.json` → `scripts/make-tokens.mjs` → `src/assets/tokens.css` + `src/assets/tokens.js`，由 `scripts/audit-contrast.py` 校对比度。
- 页面级横向手势分页：`src/assets/nav.js` 独立实现状态机、运动学、冲突仲裁、历史栈与定位器；`app.js` 只通过 `nav.go()` / `nav.invalidate()` 调用。
- 按页失效 + 虚拟化目录 + 预计算搜索索引 + 二维码 LRU：`src/assets/app.js` 不再全局 `render()`；目录只渲染视口内行。
- 离线优先：APK 内置全部资源（WebView 零网络），浏览器宿主补 PWA manifest / service worker / 离线兜底页。
- 隐私边界：零外网请求、零远端埋点；错误日志只留在 `localStorage` 环形缓冲，可在设置内复制诊断信息。

## 纲领映射表

| 纲领条目 | 可验证产出 | 验收方法 |
| --- | --- | --- |
| 跨体系综合设计语言 | `docs/design-system.md` | 20 个设计系统逐一有调研记录与取舍账目 |
| 设计令牌 | `tokens/spec.json`、`src/assets/tokens.css`、`src/assets/tokens.js` | `node scripts/make-tokens.mjs --check` |
| 色彩与对比度 | 4 套色板 × 浅深 = 8 套，全部 WCAG 2.2 AA | `python3 scripts/audit-contrast.py` 全量角色通过 |
| 组件矩阵 | `docs/components.md` + Chromium 深浅/边界/密排/混排样张 | `test/visual.cjs` 生成 `docs/evidence/shots/`，像素取色与 computed style 断言 |
| 动效曲线 | `--motion-*` 令牌 + `nav.js` 物理参数 | `test/nav.test.cjs` 断言曲线、时长、reduced-motion |
| 排版网格 | `--space-*`、`--type-*`、`--line-*`、`--measure` | computed style 审计零溢出、零重叠 |
| 手势状态机 | `src/assets/nav.js` + `docs/gestures.md` | 阈值表、冲突矩阵、状态机测试 `test/nav.test.cjs` |
| 导航定位器 | hash 路由 + 历史栈 + 面包屑 + Dock 指示器 + 滚动/焦点恢复 | `test/nav.test.cjs` + `test/visual.cjs` |
| 图标矩阵 | `scripts/make-icons.py` + `src/assets/icons/` + `src/res/` | `python3 scripts/make-icons.py --check` + 渲染像素验证 |
| PWA | `manifest.webmanifest`、`sw.js`、`offline.html` | `test/pwa.cjs` 审计安装性、离线、缓存版本与更新 |
| 性能 ≥100× | 目录重绘、过滤、缩略图、扫码切换、手势帧耗时 | `test/bench.cjs` 输出 `docs/evidence/bench.json`，所有热点 ≥100× |
| 可访问性 | 焦点环、触控目标、ARIA、读屏公告、键盘等价、reduced-motion | `test/a11y.cjs` Chromium AX 树 + computed 断言 |
| 回归测试 | `test/model.test.js`、`test/smoke.cjs`、`test/nav.test.cjs` | `npm test` 全绿 |
| 部署 | 签名 APK、GitHub 推送与 Release、本机安装核验 | `./build.sh` + `apksigner verify` + `git push` + 只读状态核验 |

## 性能拆解（相对 1.13.0 基线）

1. 目录重绘：取消无关页面重绘、按页失效 → DOM 操作数从 O(N) 降到 O(视口行)。
2. 过滤：预计算 NFKC 折叠键一次建索引，搜索只读键并复用结果 → 消除每行重复 `normalize`。
3. 二维码缩略图：内容哈希 LRU + `IntersectionObserver` 懒取 + 滚动不重建 → 消除每帧 ZXing 编码与 `createObjectURL` 抖动。
4. 扫码切换：预生成当前与下一件 QR，过渡期间不触碰主线程布局。
5. 手势：`transform: translate3d`，仅在 `pointerdown` 缓存几何，移动阶段零布局读取。

## 验收纪律

- 所有浏览器/测试/截图在 headless Chromium、独立 HTTP 端口与临时目录中运行；不对当前手机屏幕做任何操作、输入注入或前台占用。
- 视觉问题以像素取色与 computed style 量化为准。
- 关键设计（首页信息架构、目录列表密度、扫码页焦点布局）各做 2–3 套方案实测对比后择优，样张与数据落盘。
