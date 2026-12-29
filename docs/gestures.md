# 页面切换

实现：`src/assets/nav.js`。页面顺序固定为 `queue → scan → library → settings`，与 Dock 四项一一对应。

## 跟手滑动

- 按下记录起点，横向位移超过 12px 且大于纵向位移后开始 1:1 `translate3d` 跟手，无延迟、无阻尼、无惯性投影。
- 松手时位移超过页宽 25% 则切到相邻页，否则直接落回当前页。落位不做弹簧动画，立即清空所有非当前页的 `hidden` 与 `transform`，避免中间态残留。
- 边界页按页宽截断位移，不橡皮筋；反向连续滑动从当前落位重新开始，不保留旧偏移。
- 弹层打开、输入框聚焦、文本选择区、纵向滚动的起手不触发翻页。

## 等价操作

| 操作 | 方式 |
| --- | --- |
| 上一页 / 下一页 | 左右滑动、Dock 四项、`Alt+←/→`、`Ctrl+PageUp/PageDown`、横向触控板或 `Shift+wheel` |
| 返回 | 系统返回键、Dock、弹层关闭按钮 |
| 弹层下拉关闭 | 向下拖 `.sheet-grip` 超过 90px，或点关闭按钮、`Escape` |

`prefers-reduced-motion: reduce` 下 CSS 过渡归零，滑动行为不变。

## 导航定位器

- 路由：`#/queue`、`#/scan`（可带 `#/scan/12`）、`#/library`（可带 `?q=&scope=`）、`#/settings`。
- 面包屑、Dock 指示器与当前页同步；页内滚动位置与焦点在返回时恢复。
- 读屏实时区 `#nav-announcer` 播报当前页名。
