# 顺码 · 3.0

料车排序单的离线扫码台，Android 13+，不联网，数据只在本机。

[下载最新版 APK](https://github.com/araea/partflow/releases/latest) · [浏览器离线版](https://120.26.241.127/partflow/app/)

## 3.0 亮点

- **标定 · DATUM 设计系统**：35 份跨体系调研综合成统一纲领；仪器级读数 + 刻度轨 + 基准标记，
  三声部本地字体（Barlow Condensed / Geist / IBM Plex Mono），8 套 OKLCH 色板全部通过 35 组
  对比度审计，字号「大」与列表密度「紧凑」真实生效。
- **代差级响应**：同步快照启动、倒排索引搜索、视图缓存与原地虚拟列表、JS 同步二维码引擎
  （APK 与 PWA 共用，修复云端二维码空白），页面切换、搜索、筛选全部进入亚毫秒/毫秒级；
  详见 [docs/evidence/speedup.json](docs/evidence/speedup.json)。
- **更可靠的现场体验**：错误摘要置顶、删除/清空/重置/日期更新可撤销、扫码确认触觉反馈、
  刻度轨一眼看清进度与缺口、二维码就绪零等待、清晰的大号地址读数。

## 使用

首页粘贴排序单文本并点「校验清单」，在「当前清单」配料号，进入扫码模式后扫一件点「已扫，下一件」。

直接覆盖安装 `PartFlow.apk`，卸载或清除数据会删除本机库与进度；升级前可在设置导出备份。

[使用说明与边界](docs/guide.md) · [编号与格式](docs/codes.md) · [设计纲领](docs/design-system.md) ·
[组件矩阵](docs/components.md) · [架构](docs/design.md) · [调研档案](docs/research/README.md)
