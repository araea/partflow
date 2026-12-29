# 构建与架构

## 结构

本地 WebView + 零依赖原生 HTML/CSS/JS UI，Android 侧只做照片选择、二维码解析、文件读写、
触觉与资源拦截；浏览器宿主获得同一套离线 PWA。应用零外网请求、零第三方运行时依赖。

### 前端模块（`src/assets/`）

| 文件 | 职责 |
| --- | --- |
| `index.html` | 语义骨架、四页、7 个原生 `<dialog>`、内联 SVG 图标表（22 符号）、行/分区 `<template>` |
| `tokens.css` / `tokens.js` | `scripts/make-tokens.mjs` 生成：8 套 OKLCH 色板 × 26 角色、度量、字阶、高度、弹簧采样 `linear()`、明暗/密度/字号/高对比/reduced-motion 覆盖 |
| `style.css` | 组件层（标定 · DATUM 3.0）；所有值引用令牌；@font-face 本地 6 个字重子集（45KB） |
| `theme.js` | 首帧前恢复主题/色板/字号/密度，避免闪屏 |
| `model.js` | 纯领域逻辑：清单解析、编号/日期/发号、模板与同类单、批量行、备份校验；`codeOf` 带 NFKC 稳定字符快速路径 |
| `engine.js` | 目录引擎：折叠键倒排索引（unigram 直表 + bigram 开放寻址哈希）、O(matches) 视图构建、48 项 LRU 视图缓存、令牌流与精确高度 offset |
| `qr.js` | ISO/IEC 18004 字节模式编码器（纠错 M，版本 1–40，最大 2330 字节）；滚动窗口罚分；模块级离屏位图 + 最近邻 `drawImage`；LRU 160 矩阵缓存 |
| `nav.js` | 1:1 跟手分页 + 路由定位器 + Dock 指示器几何缓存 + 延迟 history/focus |
| `app.js` | 状态、IndexedDB v5、渲染调度、扫码仪表、对话框与领域流程、备份、撤销、触觉 |
| `sw.js` / `manifest.webmanifest` / `offline.html` | PWA 预缓存（全部资源含字体/许可）、导航网络优先回退、离线兜底 |

### 性能架构（相对 2.0.0 的代差来源）

1. **同步快照启动**：每次目录写入在同一个 IDB 事务内同时写 `catalog`、`images` 与 `meta`
   单条 JSON 快照（~270KB / 3000 条），并镜像到 `localStorage['partflow-snapshot']`。
   启动时同步解析快照立即成图并启用界面；随后打开 IDB 并用 `catalog.count()` 与快照计数做
   一致性校验，不一致或旧版本升级时走 `getAll()` 回退并重写快照。IDB schema v5 将旧原图
   Blob 规范到独立 `images` 表、目录记录只保留 `hasImage` 布尔，目录记录从此纯 JSON。
   2.0.0 冷启动（3000 条）主要耗在 `getAll()`（100–200ms）+ 全量键计算；3.0 应用侧降到数毫秒。
2. **倒排索引 + 视图缓存**：`engine.setCatalog` 仅做记录与分组；倒排索引惰性构建并可在空闲时预热。
   查询取最稀有 bigram posting 做 `includes` 校验并交集；`view(query, scopes)` 按
   `catalogVersion/query/scopes` 缓存。无查询的基准视图一次构建。过滤视图 O(matches) 发射令牌。
3. **令牌流虚拟窗口**：一个令牌 = 一个定高节点（section/variant/row/pair/empty）；高度来自
   `tokens.js` 的 rem 值 × 根字号，与 CSS 完全同源。窗口渲染对同槽位同类型节点**原地填充**
   （不拆离、不重插 DOM），节点池按类型复用；行签名由 `WeakMap` 分配的对象标识 + `rowStamp`
   组成，O(1) 且不在热路径做正则/NFKC。
4. **无强制重排热路径**：页切换延迟标题聚焦与 `pushState`、目录原点/视口高度/滚动位置均缓存
   （滚动 rAF 后刷新），点击处理器内不读取布局；页入场动画改为纯 CSS 类。
5. **同步二维码**：JS 引擎替代 `/qr.svg` 网络拦截/图片解码往返：模块分辨率离屏位图缓存（列表缩略图）
   与共享暂存画布（扫码大码）；扫码页固定 720×720 画布，切换件时同步绘制，`已扫，下一件`
   不再等待图片加载。缩略图按 rAF 帧预算（7ms）批量绘制，交互与滚动不被拖慢。
   修复 2.0 的云端 PWA 缺陷：静态托管的 `/qr.svg` 不存在导致浏览器宿主二维码空白。
6. **QR 增量刻度轨**：48 段进度画布仅在相邻步进时重绘变化列；`<progress>` 留给读屏语义。
7. **CSS-only 动效**：槽号翻转用双 keyframe 类切换，零 WAAPI 创建成本。

### 数据与兼容

- IndexedDB `partflow-local` v5：`catalog`（`keyPath: code`，纯 JSON 目录）、`images`（旧原图/缩略图
  Blob）、`meta`（`key: 'catalog'` 快照）。升级自 v1–v4 时保留既有数据：补内置缺失项（<v2）、
  占位前缀修正（<v4）、图片迁入 `images` 表并写快照。
- localStorage 键不变：`partflow-preferences`、`partflow-draft`、`partflow-job`、`partflow-serials`、
  `partflow-errors`、首次确认标记；新增 `partflow-snapshot`（可随时重建的加速缓存）。
- 备份格式维持 `partflow.catalog/3`（兼容导入 1/2/3），导出异步读取 `images` 表内联 base64。

### Android 侧（`src/java/io/local/partflow/`）

- `MainActivity`：WebView 以 `https://partflow.invalid` 本地源拦截 `assets/`；按扩展名动态决定
  MIME（html/css/js/json/webmanifest/svg/png/woff2/txt），新增资源无需改 Java；响应头带
  `nosniff`、`no-store`、`no-referrer`；`clearCache(true)` + `LOAD_NO_CACHE` 防止升级后旧缓存；
  `setTextZoom(100)` 避免系统字体缩放破坏布局（应用内自带 112.5% 字号档）。
- JS 桥：`copy/paste/pickQrImage/recognizeSavedQr/setDark/scanMode/haptic/backup*`。
  `haptic(kind)` 通过 `VibratorManager` 触发轻触/警告/选择波形（`VIBRATE` 普通权限）。
- `QrCode.recognize`：ZXing `MultiDetector` + `Decoder`，反色重试、多码拒绝、FNC1/结构化追加拦截。
  屏上二维码已由 JS 引擎生成，原生不再编码 SVG。
- 备份：Web 侧分块 128KB 写入缓存临时文件，系统 `CREATE_DOCUMENT` 保存；导入走系统文件选择器。

### PWA 与云端

- `sw.js` 版本 `partflow-v3.0.0`，预缓存全部核心资源（含字体、许可、QR 引擎）；导航网络优先、
  离线回退同路径缓存或 `offline.html`；静态资源缓存优先。
- 阿里云 `bot` 上 Caddy 路由 `/partflow/app/*`：严格 CSP（`default-src 'none'`，仅同源脚本/样式/
  字体/图片）、manifest MIME、SW 作用域与不缓存、版本化 APK 一年 immutable、`latest.json` 每次回源。
  见 `scripts/partflow.caddy`、`scripts/deploy-cloud.sh`。

## 设计

统一纲领见 [design-system.md](design-system.md)，组件矩阵 [components.md](components.md)，
手势 [gestures.md](gestures.md)，调研档案 [research/README.md](research/README.md)。

## 构建

`./build.sh` 使用 Android SDK 35、AAPT2、Java 17+ 与 D8 生成并校验签名 APK（自动下载并校验
固定版本 ZXing Core JAR）。Termux 默认 `$HOME/dev/android/sdk`（或 `ANDROID_SDK_ROOT`）。
签名密钥保存在 `$HOME/.local/share/partflow/`，勿与 APK 一起分发。

## 测试（全部离屏 headless，不操作手机屏幕）

```sh
node scripts/make-tokens.mjs --check
python3 scripts/audit-contrast.py
python3 scripts/make-icons.py --check
node --test test/model.test.js test/engine.test.js
NODE_PATH=$HOME/dev/partflow-smoke/node_modules node --test test/smoke.cjs
node test/nav.test.cjs
node test/visual.cjs
node test/a11y.cjs
node test/pwa.cjs
node test/bench.cjs --tag 2.0.0 --root <2.0.0-assets> --mode baseline --out docs/evidence/bench-2.0.0.json
node test/bench.cjs
node test/bench.cjs --compare
```

Java 二维码测试（ZXing 识别 + JS 引擎夹具交叉解码）：

```sh
CP="build/classes:build/deps/zxing-core-3.5.3.jar"
javac --release 17 -encoding UTF-8 -cp "$CP" -d build/test-classes test/QrCodeTest.java
java -cp "build/test-classes:$CP" io.local.partflow.QrCodeTest test/qr-fixtures.txt
```

`test/chromium.cjs` 以独立进程组启动无头 Chromium，关闭时整组回收（避免孤儿进程）。
