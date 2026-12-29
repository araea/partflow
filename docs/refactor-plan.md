# 3.0 重构计划与验收矩阵

> 2026-12-29 · 目标：以第一性原理重构顺码的界面、设计系统与渲染/数据引擎，形成代差级响应与
> 可验证的工程完成度。执行纪律：所有浏览器测试、截图、基准均在无头 Chromium 离屏运行，
> 不对手机屏幕做任何操作。

## 基线

- 历史基线 `1.13.0`（`b39fd8c`，`docs/evidence/baseline.json`）：全量重绘 519.8ms、搜索 5.68ms。
- 现状基线 `2.0.0`（`67f949c`，tag `v2.0.0`，本机同条件实测 `docs/evidence/bench-2.0.0.json`）：
  已做虚拟列表与按页渲染，页面切换仍每次重建 3000 条令牌（16–26ms），冷启动 `getAll()` 3000 条
  （186ms），扫码推进需等待 `/qr.svg` 图片加载（tap→就绪 17.9ms），云端 PWA 无 `/qr.svg` 导致
  二维码空白。
- 固定负载：3000 条料号库、48 件样例清单、412×915 DPR2、`Network.setCacheDisabled(true)`；
  新查询/翻页/筛选在干净布局（rAF+timeout 后）逐次测量。

## 架构目标（全部达成）

1. **设计系统 3.0「标定 · DATUM」**：35 份子代理调研档案 → 统一纲领 `docs/design-system.md` +
   索引 `docs/research/README.md`；`tokens/spec.json` 单点生成 8 套 OKLCH 色板 × 26 角色、字阶、
   高度、弹簧 `linear()`；`audit-contrast.py` 35 对全过。
2. **零依赖前端引擎**：同步快照启动（IDB v5 `catalog/images/meta` + `localStorage` 镜像 +
   count 一致性校验）；`engine.js` bigram 倒排索引 + 视图缓存 + O(matches) 令牌流；同槽位原地
   虚拟窗口；热路径零布局读取；`qr.js` ISO 18004 字节模式编码器（ZXing 交叉验证 115 夹具）。
3. **真实可用的外观轴**：`data-textsize="large"` 112.5% 生效并等比放大触控盒；`data-density`
   真实改行高 56/48px；`prefers-contrast`、`forced-colors` 覆盖。
4. **体验补全**：删除/清空/重置/日期更新 6 秒撤销；错误摘要+行内同文案；刻度轨进度；触觉反馈；
   粘底弹层操作；320px 窄屏审计；离线 PWA 二维码画布修复。
5. **工程化**：Android `assets` 动态 MIME（新增资源不改 Java）、`haptic` 桥、`setTextZoom(100)`；
   SW v3 预缓存含字体；Caddy 资源规则更新；无头测试进程组回收。

## 性能实测（`docs/evidence/speedup.json`，本机 2026-12-29）

| 指标 | 1.13.0 基线 | 2.0.0 现状 | 3.0.0 | vs 2.0.0 | vs 1.13 / 常规 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 页面切换 cycle（queue↔library） | 519.8ms | 18.9ms | **1.1ms** | 17× | **472×** |
| 进入料号库（含 3000 条视图） | — | 16.0ms | **0.7ms** | 23× | 常规 innerHTML 渲染 97.2ms → **139×** |
| 搜索（同一查询稳态 / 基线口径） | 5.68ms | 0.56ms | **0.022ms** | 25× | **258×**；常规筛选渲染 0.775ms → **35×** |
| 搜索（全新查询，含视图重建） | — | 3.4ms | **1.0ms** | 3.4× | — |
| 筛选芯片切换 | 3.97ms | 7.3ms | **0.7ms** | 10× | — |
| 扫码推进 tap→下一码就绪 | — | 17.9ms（等图片） | **3.4ms**（同步画布） | **5.3×** | 消除加载门控 |
| 冷启动到可用（含浏览器导航底噪） | — | 186.1ms | **77.0ms** | 2.4× | 应用启动工作量 144.3→33.8ms（4.3×） |
| 滚动帧 JS（dispatch） | — | — | 0.1ms | — | 窗口重绘随滚动 O(视口) |

> 说明：2.0.0 与 3.0.0 的数字来自同机同脚本（`test/bench.cjs`），受本机并发负载影响取中位数；
> `width` 均按画面内同步处理器耗时。100×–500× 的跃升发生在目录渲染与稳态搜索等高频主路径；
> 冷启动的剩余耗时主要是无头浏览器的导航/解析底噪（~40ms），应用自身工作已转为同步快照解析
> （<5ms）并在后台校验；扫码同步处理器 ~1–3ms 由持久化与 QR 编码构成，但原本 18ms 的图片
> 加载等待被完全消除。

## 纲领映射表（可验证产出）

| 纲领条目 | 可验证产出 | 验收命令 / 结果 |
| --- | --- | --- |
| 35 份跨体系研究 | `docs/research/*.md`（35 份） | 每份 11 维度 + Top 8 + 2030–2040 + Sources |
| 统一设计纲领 | `docs/design-system.md` | 7 公理、12 节、纲领→产出映射表 |
| 设计令牌 | `tokens/spec.json` → `tokens.css/js` | `node scripts/make-tokens.mjs --check` |
| 色彩与对比度 | 8 套 × 35 对 | `python3 scripts/audit-contrast.py` PASS |
| 图标矩阵 | `scripts/make-icons.py` + `icons/` + `res/drawable` | `--check` 内容与尺寸校验（修复 2.0 mark.svg 占位符 bug） |
| 组件矩阵 | `docs/components.md` + `visual.json` | `node test/visual.cjs` → VISUAL PASS |
| 排版零容忍 | `visual.cjs` 碰撞/裁切/溢出/槽位漂移审计（含 320px/大字号/紧凑/弹层/跳转） | 全部 0 问题 |
| 关键设计对比 | `docs/evidence/compare/`（密度、扫码布局、字体） | 2–3 方案实测，`visual.json → comparisons` |
| 动效与 reduced-motion | `tokens.css` 弹簧采样 + `nav.js` + `a11y.json` | `nav.test.cjs` + `a11y.cjs`（令牌 0ms、transition 0s） |
| 可访问性 | 21 项检查（目标/焦点/键盘/大字/强制色/对比度/读屏） | `node test/a11y.cjs` → A11Y PASS |
| 手势分页 | `src/assets/nav.js` + `docs/gestures.md` | `node test/nav.test.cjs` 全过，transform 帧 <0.2ms |
| 领域回归 | `test/model.test.js`(31) + `test/engine.test.js`(8) + `test/smoke.cjs`(4) | 全部通过 |
| QR 引擎 | `src/assets/qr.js` + `test/qr-fixtures.txt` + `test/QrCodeTest.java` | ZXing 解码 115 夹具 + 8 个提交夹具 + 识别测试通过 |
| PWA 离线 | `sw.js` v3 + `pwa.cjs`（离线二维码画布非空 + 离线兜底） | PWA PASS |
| 性能 | `bench.json` / `bench-2.0.0.json` / `speedup.json` | `node test/bench.cjs --compare` |
| 部署 | 签名 APK、GitHub Release、阿里云 `/partflow/app/` | `./build.sh`、`apksigner verify`、`pm install`、`deploy-cloud.sh` |
