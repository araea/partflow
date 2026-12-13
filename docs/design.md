# 构建与设计

## 结构

本地 WebView + HTML/CSS/JS UI，Android 侧只做三件事：照片选择、二维码解析、文件读写。

- App 资源随 APK 更新。WebView 禁用缓存，启动时清理旧缓存，避免升级后仍执行上一版的
  HTML/JS。
- Android 使用系统照片选择器、`ImageDecoder` 和 [ZXing](https://github.com/zxing/zxing)
  在后台解析二维码。
- IndexedDB 保存二维码原文（旧图按需保留）；扫码时按原文生成 SVG。localStorage 保存当前
  任务、进度和偏好。不依赖远程服务。
- `theme.js` 只是首帧前的小脚本：读取本机的明暗、主题色和字号偏好并写到 `<html>` 的
  `data-*` 上，不处理其他逻辑，因此不会拖慢启动。

## 设计

料号库采用 Material 3 Expressive 的[筛选芯片](https://m3.material.io/components/chips/guidelines)
与形状、色彩分层，参考 [Apple HIG 搜索字段](https://developer.apple.com/design/human-interface-guidelines/search-fields)
和 [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/) 的可见焦点、高对比度、回流与触控目标。
二维码编辑使用 M3 Expressive 的[动作分组](https://m3.material.io/components/button-groups/overview)，
采用 [Apple HIG 文本字段](https://developer.apple.com/design/human-interface-guidelines/text-fields)
建议的持久标签，并提供字段错误提示、可见键盘焦点和至少 48 像素高的按钮。

批量管理使用 [M3 Expressive 分段列表](https://m3.material.io/components/lists/guidelines)
和操作分组，以及 [Apple HIG 的取消／破坏性按钮区分](https://developer.apple.com/design/human-interface-guidelines/buttons)，
支持键盘焦点、原生复选框和读屏状态通知。

扫码定位使用 [M3 底部面板](https://m3.material.io/components/bottom-sheets/guidelines)与网格
选择：每个序号都是至少 44 像素的触控目标，已扫、当前、未扫、待配码同时用填充和标记区分，
方向键、Home／End 在网格内移动焦点，打开时自动聚焦并滚动到当前件。

外观设置沿用 [M3 Expressive 分段按钮](https://m3.material.io/components/segmented-buttons/overview)
与色彩角色（primary／tonal／surface 等）组织四套浅深色板，检查过正文、按钮和焦点环的对比度；
主题色用原生单选控件承载，保留键盘焦点与读屏语义。未做完整无障碍合规审计。

重建的二维码带标准白色留白，不跟随深色主题变色。

## 构建

`./build.sh` 用 Android SDK 35、AAPT2、Java 17+ 和 D8 生成并校验签名的 APK。Termux 默认用
`$HOME/dev/android/sdk`（也可用 `ANDROID_SDK_ROOT` 或 `ANDROID_HOME` 指定）。首次构建下载并
校验固定版本的 ZXing Core JAR，后续复用缓存。

保留 `$HOME/.local/share/partflow/` 的签名密钥和密码文件以便后续更新；不要与 APK 一起分发。

## 测试

```sh
node --test test/model.test.js        # 纯逻辑测试
```

二维码识别和重建的往返测试（先构建）：

```sh
CP=build/classes:build/deps/zxing-core-3.5.3.jar
mkdir -p build/test-classes
javac -cp "$CP" -d build/test-classes test/QrCodeTest.java
java -cp "build/test-classes:$CP" io.local.partflow.QrCodeTest
```

可选的 DOM 冒烟测试需要 `jsdom` 和 `fake-indexeddb`，不替代真机与实际扫码枪联调：

```sh
NODE_PATH=/path/to/node_modules node --test test/smoke.cjs
```
