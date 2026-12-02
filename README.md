# 顺码 · 料车扫码助手

![顺码图标：深橄榄绿底上的浅色码片，带珊瑚色扫描线。](src/assets/mark.svg)

Android 13+ 离线应用。可从 [GitHub Releases](https://github.com/araea/partflow/releases) 下载 `PartFlow.apk`。在「料号库」为已有料号选择二维码照片，或者新增料号。App 在手机上读取二维码原文，显示重建的黑白二维码供核对；点保存后只保存原文，不保存新选照片或相册路径，删原照后仍能扫码。建议用只含一个码、四周留白的清晰照片。

20 个雾灯短料号均已预置。料号库将同系列 `9494xxx`（左）和 `9493xxx`（右）放在一起，包括前缀一致的完整料号；搜索一侧时也会显示同组另一侧。左右件仍是独立料号、独立二维码。

样单已核实的 8 个完整料号已设为别名，其余可在清单中使用「查看尾号建议」，核对后确认关联。App 只把尾号相同（短号至少 4 个字符）的库内料号列为候选，哪怕只有一项也不会自动使用。确认后完整料号作为别名保存，以后精确匹配。App 不会根据料号生成二维码，也不收集扫描枪输出。

**旧版升级**：直接覆盖安装，不要先卸载。原来保存的码图仍可用于扫码，也会保留在备份中。想转换时，打开对应料号，点「识别已存原图」；识别成功并核对后点保存，才会用文本替换这张旧图。识别失败或关闭编辑均不会替换。新版可导入旧版 JSON 备份。

1. 进入「设置 → 复制提示词」，把提示词和排序单「零件汇总」区域照片一起发给可看图的 AI。发送前可裁掉上表、VIN 和不相关信息。
2. 将代码块粘贴到「清单」，点击「校验清单」。清单中也可直接「载入样例」复用照片转录结果（地址 1–48）。先按原始表核对 AI 结果；应用只能检查文本内部一致性，不能证明 OCR 无误。
3. 在「当前清单」先处理未关联的完整料号，再补齐二维码。没有合适候选时，按完整料号新增，或到料号库手动填写别名。配齐后点「开始扫码」。先用现场扫码枪试扫一个屏幕码并确认正确；外部系统录入成功后，点「已扫，下一件」。退出或重开应用可继续。若是一张顺序相同的新单，先重置进度；回退/重置不会撤销外部系统的录入。
4. 使用「设置 → 导出备份」备份料号库和二维码，可在另一安装内合并导入。卸载、清除应用数据会删除本机库和进度。备份 JSON ≤64 MB。App 不联网；系统选择器可能从云相册取照片，或将备份存到云文件夹，取决于所选位置。

**适用前提**：同一料号可以复用同一个二维码，现场允许扫屏。若每个零件都有单件序列号、批次等变化字段，不可使用固定一码替代实物。

## 文本格式

```text
SORTQR/1
RANGE 1-4
00001A | 2 | 1,3
00001B | 2 | 2,4
```

`RANGE` 表示整份清单预期的料车地址区间，不是上方零件信息的序号。每个表格行以 `零件号 | 数量 | 地址1,地址2,...` 表示。地址应完整、唯一，必须和每个料号的原印数量一致。缺失、重复、超范围或 `?` 都会阻止生成队列。二维码必须全部配齐，才可进入扫码模式。

## 项目与构建

本地 WebView + HTML/CSS/JS UI。Android 使用系统照片选择器、ImageDecoder 和 [ZXing](https://github.com/zxing/zxing) 在后台解析二维码；IndexedDB 保存原文（旧图按需保留），扫码时按原文生成 SVG。localStorage 保存当前任务、进度和偏好。不依赖远程服务。界面参考 [Material 3 Expressive 的自适应布局](https://m3.material.io/blog/whats-new-at-io26)、[Apple HIG 的按钮指南](https://developer.apple.com/design/human-interface-guidelines/buttons) 和 [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/) 的明显焦点、高对比度、缩放及触控目标；未做完整无障碍合规审计。重建的二维码带标准白色留白，不跟随深色主题变色。

- `./build.sh`：用 Android SDK 35、AAPT2、Java 17+ 和 D8 生成并校验签名的 APK。Termux 默认用 `$HOME/android/sdk`。首次构建下载并校验固定版本的 ZXing Core JAR，后续可复用缓存。需保留 `$HOME/.local/share/partflow/` 的签名密钥和密码文件以便后续更新；不要与 APK 一起分发它们。
- `node --test test/model.test.js`：纯逻辑测试。
- 二维码识别和重建的往返测试（先构建）：
  ```sh
  CP=build/classes:build/deps/zxing-core-3.5.3.jar
  mkdir -p build/test-classes
  javac -cp "$CP" -d build/test-classes test/QrCodeTest.java
  java -cp "build/test-classes:$CP" io.local.partflow.QrCodeTest
  ```
- `NODE_PATH=/path/to/node_modules node --test test/smoke.cjs`：可选 DOM 冒烟测试，需 `jsdom` 和 `fake-indexeddb`，不替代真机与实际扫码枪联调。
