# 手势与导航定位体系

实现：`src/assets/nav.js`。页面顺序固定为 `queue → scan → library → settings`，与 Dock 四项一一对应。

## 阈值表

| 参数 | 取值 | 说明 |
| --- | --- | --- |
| `directionLock` | 16px | 触摸/手写笔；鼠标 24px，避免误拖文字 |
| `verticalDominance` | 1.2 | 首次方向判定时 `|dy| > |dx| * 1.2` 锁定纵向 |
| `distanceRatio` | 0.28 | 松手位移 ≥ 0.28 × 页宽触发翻页 |
| `velocityThreshold` | 0.45 px/ms | 松手瞬时速度达标即翻页（快速轻扫） |
| `projection` | 180ms | 惯性投影 `x + v * 180`，投影过半页同样翻页 |
| `rubberBand` | 0.28 | 边界阻尼 `0.28 * (1 - exp(-d / 220))` |
| `edgeBounceMax` | 72px | 边界最大拖拽位移 |
| `historyWindow` | 100ms | 速度采样窗口，保留最近 6 个采样点 |
| `interruptTolerance` | 4px | 转场中反向接手最小位移 |
| `settle` | stiffness 520 / damping 38 / mass 1 | 临界阻尼吸附，不回弹过冲 |

## 状态机

```
idle ──pointerdown──▶ pending
pending ──横向锁定──▶ dragging
pending ──纵向锁定──▶ scrolling（交还浏览器原生滚动）
pending ──边界接管──▶ dragging
dragging ──松手达阈值──▶ settling(target = next|prev)
dragging ──松手未达阈值──▶ settling(target = current)（回滚）
settling ──中途反向 pointerdown──▶ dragging（可中断、可反向取消）
settling ──完成──▶ idle
任意 ──dialog 打开 / 输入焦点──▶ disabled（当前拖拽回滚）
```

`快速连续滑动`：settling 期间接手的新手势从当前矩阵偏移继续计算，不清空指针序列；同方向二次起手连续推进两页，反向起手取消前一次转场。

## 手势冲突矩阵

| 起手区域 | 横向分页 | 纵向滚动 | 系统返回 | 仲裁规则 |
| --- | --- | --- | --- | --- |
| 任意 `<dialog open>` | 禁用 | 面板内部滚动 | 关闭弹层 | 弹层优先；`data-sheet-drag` 向下拖拽可关闭 |
| `textarea` / `input` / `[contenteditable]` | 禁用 | 浏览器 | 关闭键盘或退出页 | 文本选择与光标优先 |
| `#catalog` / `.seq-list` / `#jump-grid` | 条件接管 | 优先 | 系统返回 | 纵向优先；到顶/到底且横向位移 > 1.5×纵向才接管 |
| `.scan-frame` / 页头 / 空白区 | 优先 | 无 | 返回上一页 | 直接 1:1 跟手 |
| Dock / 按钮 / 链接 | 不拦截 | — | 返回上一页 | 点击语义优先；鼠标仅在非交互区起拖 |
| 横向触控板 / `Shift+wheel` | 每次手势翻一页 | — | — | 180ms 冷却，归一化 deltaX |
| 左边缘 28px（predictive back） | 同横向分页 | — | 系统返回 | 视觉上实时预览目标页；`partFlowBack` 处理历史栈 |

## 等价操作

| 手势 | 触控板 | 鼠标 | 键盘 | 无障碍 |
| --- | --- | --- | --- | --- |
| 左/右滑换页 | 双指横滑 | 空白处拖拽 / Dock | `Alt+←/→`、`Ctrl+PageUp/PageDown` | Dock 按钮 `aria-current="page"` |
| 返回上一页 | 双指右滑 | 顶部「清单」/ Dock | `Escape` / `Alt+←` | 读屏实时区播报页名 |
| 弹层下拉关闭 | 向下拖 `.sheet-grip` | 拖 `.sheet-grip` / 关闭按钮 | `Escape` | 关闭按钮常驻，焦点回到触发控件 |

`prefers-reduced-motion: reduce`：保持手势跟手，但吸附与转场时间为 0ms，直接切换。

## 导航定位器

- 路由：`#/queue`、`#/scan`（可带 `#/scan/12` 表示第 12 件）、`#/library`（可带 `?q=&scope=`）、`#/settings`。
- 面包屑：`顺码 / <当前页>`，只读语义 `<nav aria-label="当前位置">`。
- Dock 指示器：宽度与位置由当前页索引计算，与手势进度实时同步。
- 状态恢复：离开页面保存 `scrollTop` 与焦点触发元素，返回时恢复滚动与焦点；`popstate`、深链接、刷新均按 hash 定位。
- 焦点管理：换页后焦点落到 `<h1 tabindex="-1">`，弹层关闭后焦点回到原触发控件，读屏区 `#nav-announcer` 播报「已到 <页名>」。
- 防重复触发：`settling` 与 `cooldown` 期间忽略新的程序化翻页请求；手势接手除外。
