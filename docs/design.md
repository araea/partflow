# 构建与设计

## 结构

本地 WebView + HTML/CSS/JS UI，Android 侧只做照片选择、二维码解析、文件读写与资源拦截。

- App 资源随 APK 更新。WebView 禁用缓存，启动时清理旧缓存，避免升级后仍执行上一版
  HTML/JS；响应头带 `X-Content-Type-Options: nosniff`、`Referrer-Policy: no-referrer`。
- Android 使用系统照片选择器、`ImageDecoder` 和 [ZXing](https://github.com/zxing/zxing)
  在后台解析二维码；`QrCode.svg` 带 128 条 LRU 缓存，减少重复生成。
- IndexedDB 保存二维码原文（旧图按需保留）；扫码时按原文生成 SVG。localStorage 保存当前
  任务、进度、偏好和最近 30 条本机错误摘要。不依赖远程服务。
- `tokens/spec.json` 是设计令牌的取值源；`scripts/make-tokens.mjs` 生成 OKLCH 派生的
  `src/assets/tokens.css` 与 `src/assets/tokens.js`，`scripts/audit-contrast.py` 校验 8 套
  色板 × 20 组角色对比度。
- `src/assets/nav.js` 独立实现四页横向手势分页、导航定位器与状态机；`src/assets/app.js`
  按页失效渲染，目录用定高虚拟窗口与 DOM 节点池，搜索用预计算键与分组缓存。
- `scripts/make-icons.py` 从同一几何生成完整图标矩阵，含 Android 自适应与单色矢量图标。

## 设计

统一纲领见 [design-system.md](design-system.md)，组件矩阵见 [components.md](components.md)，
手势阈值、冲突矩阵与状态机见 [gestures.md](gestures.md)。跨体系样本涵盖 Material 3
Expressive、Mantine、shadcn/ui、Ant Design、Ant Design X、HeroUI、Base UI、React Aria、
Apple HIG、Fluent 2、MUI、Chakra UI、Radix UI、Ark UI、daisyUI、MICL、GOV.UK、Carbon、
Spectrum、Vercel UI SDK。

- 令牌：4px 原子 / 8px 主节律，48px 触控底线、44px 绝对下限，6px 控件 / 8px 表面 /
  12px 卡片圆角，3px 焦点环，1px 细线分层，productive 曲线 `cubic-bezier(0.2,0,0.38,0.9)`。
- 文字：正文 15px/1.55，次级 13px/1.5，说明 12px/1.4；料号、地址、数量、日期与序号
  用等宽数字 + `tabular-nums`。
- 对比度：8 套色板全部通过 WCAG 2.2 AA（正文 ≥4.5:1，交互与焦点 ≥3:1，主正文 ≥7:1）。
- 无障碍：原生 `<dialog>`、语义地标、可见焦点、读屏播报、44px 以上触控目标、键盘等价
  操作与 `prefers-reduced-motion` 归零。实审数据见 `docs/evidence/a11y.json`。
- PWA：manifest、service worker、离线兜底页与图标矩阵；浏览器宿主可安装并离线使用，
  Android WebView 仍直接读 APK 内置资源。审计见 `docs/evidence/pwa.json`。

## 构建

`./build.sh` 用 Android SDK 35、AAPT2、Java 17+ 和 D8 生成并校验签名的 APK。Termux 默认用
`$HOME/dev/android/sdk`（也可用 `ANDROID_SDK_ROOT` 或 `ANDROID_HOME` 指定）。首次构建下载并
校验固定版本的 ZXing Core JAR，后续复用缓存。

保留 `$HOME/.local/share/partflow/` 的签名密钥和密码文件以便后续更新；不要与 APK 一起分发。

## 测试

```sh
node scripts/make-tokens.mjs --check
python3 scripts/audit-contrast.py
python3 scripts/make-icons.py --check
node --test test/model.test.js
NODE_PATH=$HOME/dev/partflow-smoke/node_modules node --test test/smoke.cjs
node test/nav.test.cjs
node test/visual.cjs
node test/a11y.cjs
node test/pwa.cjs
node test/bench.cjs --baseline --root build/baseline-assets
node test/bench.cjs
```

二维码识别与重建的往返测试（先构建）：

```sh
CP=build/classes:build/deps/zxing-core-3.5.3.jar
mkdir -p build/test-classes
javac -cp "$CP" -d build/test-classes test/QrCodeTest.java
java -cp "build/test-classes:$CP" io.local.partflow.QrCodeTest
```

浏览器测试全部在离屏 headless Chromium 中完成，不操作当前手机屏幕或前台。
