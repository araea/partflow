# 跨体系设计调研档案（2026-12-29）

本目录是「标定 · DATUM 3.0」设计纲领的原始研究账目：12 个并行子代理完成 35 份档案，覆盖需求点名的全部体系，并扩展到工业 HMI、空间/可穿戴、中文设计体系、认知工效、排版传承与 Web 平台。每份档案包含 11 个维度（哲学、度量、令牌、组件语法、动效、密度、可访问性、反模式、工程代价、审美、可借鉴 Top 8）、2030–2040 演进预判与 Sources。综合裁决见 [../design-system.md](../design-system.md)。

## 体系总账

| 档案 | 体系 | 一句话定位 | 顺码采纳的核心机制 | 明确不采纳 |
| --- | --- | --- | --- | --- |
| [material-3-expressive.md](material-3-expressive.md) | Material 3 Expressive | 双域弹簧 + 形状变形 + 表达性字重的「hero moment」语言 | 弹簧阻尼/刚度采样为 CSS `linear()`；emphasized 字重只作状态通道；48dp 目标 | 35 形状库、Elastic 过冲、500–650ms 编排 |
| [material-ui.md](material-ui.md) | Material Design 3 / Material You | seed → HCT 色调板 → 45 语义角色 + 三档对比度曲线 | 对比度写成生成器约束；5 级 surface 阶梯用纯色差代替阴影；状态层百分比 | 28dp 大圆角、M3 柔和按钮、HCT 照搬 |
| [mui.md](mui.md) | MUI / MUI X | 生产级 React 组件与数据网格工程分层 | 全局密度刻度（封闭步长）、slots/主题 CSS 变量思想、焦点环 2px+2px | 32px 触控、React 运行时、CSS-in-JS |
| [base-ui.md](base-ui.md) | Base UI | 无样式行为原语库（状态/焦点/过渡合同） | `data-starting-style`/`data-ending-style` 状态协议、Escape 只关顶层、initialFocus 触摸不抢焦点 | 32px 控件、0.5px/ms 速度关闭 |
| [mantine.md](mantine.md) | Mantine | 默认值即规范、可覆盖主题对象 | `primaryShade` 浅 6/深 8 的深浅换档思想、10 阶色板、CSS 变量解析器三组 | 36px 默认控件、focusRing auto 仅键盘 |
| [chakra-ui.md](chakra-ui.md) | Chakra UI | Ark/Zag 状态机 + recipe 语义令牌 | 三层令牌、8 个 `colorPalette` 角色约定、`tabular-nums` 表格、条件属性 | 40px 默认控件、Emotion 运行时 |
| [shadcn-ui.md](shadcn-ui.md) | shadcn/ui | 代码归你 + 语义变量对 + 可替换底层 | 语义角色对、单 `--radius` 派生、`data-slot` 锚点、style 层/令牌层分离 | Tailwind 构建链、24px 密集行 |
| [radix-ui.md](radix-ui.md) | Radix UI | 无样式原语 + 12 阶色谱 + FocusScope | 色阶分职（9 实心最饱和，11/12 文本）、RovingFocus 单 Tab 停靠点、单层 Escape | 32px 控件、alpha 焦点环 |
| [react-aria.md](react-aria.md) | React Aria | 跨输入统一 `onPress` 与焦点作用域 | 统一 press/取消语义、焦点回收、集合方向键/Home/End、Toast 最短 5s | 消费级 200/150ms 动效默认 |
| [heroui.md](heroui.md) | HeroUI | React Aria 行为 + CSS-only 动效的消费级体系 | CSS-only 进入/退出过渡、`motion-reduce` 覆写思路、`--spacing` 4px | 24px 圆角、按压缩放 0.97、40px 目标 |
| [ark-ui.md](ark-ui.md) | Ark UI | Zag 状态机 + anatomy/data 属性 + 层级栈 | `data-scope/data-part/data-state` 协议、全局 layer stack、`--layer-index` | 多框架绑定、无视觉兜底 |
| [apple-hig.md](apple-hig.md) | Apple HIG（iOS 26/27） | 内容优先、控件为悬浮功能层、材质与系统无障碍状态 | 44pt 目标、每视图 1–2 个 prominent、破坏性操作不默认聚焦、Reduce Motion 用淡入 | Liquid Glass 模糊材质、44pt 以下底线 |
| [fluent-2.md](fluent-2.md) | Fluent 2 | token 单一事实源的中性高密度生产力体系 | 三层 token + 状态后缀、密度只改 4 个间距 token 不动控件、1px 描边 + 双层阴影、Toast 规则 | Mica/Acrylic 运行时材质、Windows 83/167ms 混用 |
| [ant-design.md](ant-design.md) | Ant Design | Seed→Map→Alias 算法令牌的企业中后台 | 三层令牌 + 正交算法思想、`lineHeight=(size+8)/size`、焦点 3px、z 基数分级 | compact 缩字号/控件到 12px/28px、柔影 |
| [ant-design-x.md](ant-design-x.md) | Ant Design X | AI 界面的 Do-first / Hybrid UI / RICH 方法论 | Hybrid UI 三模式（顺码取 Do 为主）、Awaken→Express→Confirm→Feedback 状态机、两步错误恢复 | 气泡、打字机、生成式 UI 运行时 |
| [carbon.md](carbon.md) | IBM Carbon | 8px 2x Grid + productive/expressive 双模式 | productive 曲线 `(0.2,0,0.38,0.9)`、时长 70/110/150/240ms、表格等高链、layer 交替、OKLCH+hex 双验 | 24–32px 触控行、重阴影 |
| [govuk.md](govuk.md) | GOV.UK Design System | 一页一事 + 语义 HTML + 错误摘要协议 | 错误摘要置顶/移焦点/拼写同文案、单 primary、44px 命中不放大视觉、5px 节律思想 | 零圆角、低密度、无动效 |
| [spectrum.md](spectrum.md) | Adobe Spectrum 2 | 可计算骨架的多端企业体系 | 几何间距阶梯、Major Second 字阶、CJK 1.6–1.7 行高与 ≤40 汉字行宽、三步密度、非文本 3:1 | 三档集合密度全量照搬、桌面 32–40px 控件 |
| [vercel-ui.md](vercel-ui.md) | Vercel Geist / UI SDK | 黑白灰 + 1px 细线 + 等宽数据的瑞士网格 | 静止优先、1px 分层、6/8/12px 圆角、等宽数据字段、单色 + 语义色纪律、Modal 焦点归还 | 过度扁平弱化扫码焦点、纯黑白无调性 |
| [daisyui.md](daisyui.md) | daisyUI 5 | `[data-theme]` + OKLCH 变量 + 零 JS 的纯 CSS 主题层 | 属性 + 变量主题切换、`color-scheme` 随主题、原生 dialog/popover、forced-colors/reduced-motion 门控 | 罐头主题、组件类皮相、40–56px 默认高度 |
| [micl.md](micl.md) | MICL 10 | 原生 HTML/CSS 复刻 M3 Expressive 的零依赖实现 | 三层令牌回退链、reduced-motion 根级归零、26 块 forced-colors、`commandfor/closedby` 思路、48px 命中盒 | M3 装饰形状、6 套对比度方案全量 |
| [tailwind-family.md](tailwind-family.md) | Tailwind v4 / Headless UI / Nuxt UI / Park UI / Open Props / Pico | CSS-first 令牌 + data-* 行为暴露 | `@theme` 令牌前移、逐模式色阶对调、语义三轴（bg/fg/border）、data-enter/leave 协议 | 构建期生成依赖、原子类堆叠 |
| [tdesign.md](tdesign.md) | TDesign | 可被覆盖的企业级默认 + 状态派生 | 7 档色板派生 hover 6/active 8/disabled 3/light 1/focus 2、行高 = 字号 + 8 | 32px 默认、透明度 40% 文本 |
| [arco-semi.md](arco-semi.md) | Arco + Semi | 字节双中后台体系 | Arco 粒子变量与 overshoot 曲线对照、Semi 语义表面 bg-0…4 与独立 AI 色族 | 32px 控件、1000+ z-index 丛林 |
| [naive-vant.md](naive-vant.md) | Naive UI + Vant | Vue 桌面/移动两翼 | Vant CSS 变量两级回退、发丝线 scaleY(.5) 思路、Cell 行高 24+20=44 | 34px 桌面控件、0.3s 默认动效 |
| [harmony-arkui.md](harmony-arkui.md) | HarmonyOS NEXT / ArkUI | One·Harmonious·Universe 多设备体系 | 48vp 推荐目标、深色正文 ≥5:1、圆角随层级、断点 600/840、可打断弹簧继承速度 | 128/12/1 弹性参数照搬、vp 体系 |
| [hyperos-originos.md](hyperos-originos.md) | HyperOS 4 / OriginOS 7 / ColorOS 17 | 光、玻璃、流体的 2026 手机 OS 语言 | 按下即反馈 100–130ms、一次成功微光/内描边思路、三档环境质感→强光/高对比覆盖 | 持续光晕、液态回弹、大圆角卡片 |
| [linear-primer-atlassian.md](linear-primer-atlassian.md) | Linear / Primer / Atlassian | 注意力预算 + 三层令牌 + 意图命名动效 | 压暗 chrome、结构靠层级；Primer 意图动效令牌 100/200/300ms 上限 300；ADS 角色化颜色 | 命令面板全能化、桌面 hover 依赖 |
| [stripe-polaris.md](stripe-polaris.md) | Stripe / Shopify Polaris | 数据紧框架松；密度即原则 | 错误四段式与校验时机、单一交互色、内联统计；Polaris 数据区高密度/编辑区低密度 | 28px 桌面控件、无暗色 |
| [web-motion-platform.md](web-motion-platform.md) | Web 平台动效与交互 | View Transitions / scroll-driven / linear() / WAAPI / Popover / Anchor 等 | `linear()` 弹簧采样（WebView 159 可用，`spring()` 不可用）、WAAPI 只做可中断手势、reduced-motion 双侧判断 | 跨文档 VT 全量依赖、scroll-driven 主交互 |
| [spatial-wearable.md](spatial-wearable.md) | visionOS / Android XR / Wear OS 6 / HUD | 深度层级、凝视手势、微屏 glanceable、强光/手套 | 三级目标尺寸（手机 44–48 / 手套 10mm / 眼镜 60pt）、最多 3 层 tone 不用阴影、强光对比 ≥3 | 空间深度装饰、常亮 HUD 假设 |
| [industrial-hmi.md](industrial-hmi.md) | ISA-101 / ISA-18.2 / ISO 9241 / EN 894 / Poka-Yoke | 正常态灰阶、颜色即异常、四层显示、防错优先 | 「正常灰阶、异常/动作才用色」、报警预算、防错控制>警告、强光 7:1/2px 边、手套 56–64px 主按钮 | 灰底低对比的失败教训、24px 触控 |
| [typographic-heritage.md](typographic-heritage.md) | 瑞士国际主义 / Braun / TE / MUJI / Tufte | 网格、刻度、少而精、数据墨水比 | 刻度与基准线母题、等宽仪器读数、大号数字 fit-width、左对齐与字号对比 | 装饰性留白、拟物化刻度噪声 |
| [cognitive-ergonomics.md](cognitive-ergonomics.md) | 认知与工效学 | Fitts/Hick/Wickens/变化盲视/情境意识/拇指热区 | 每屏 1 个主操作、选项 4–7、主操作位于底部拇指热区、结果留在原位、阻断 ≤1 次/100 扫码 | 多任务并发、超长选项列表 |
| [future-2030-2040.md](future-2030-2040.md) | 2030–2040 设计语言前瞻 | 环境计算、意图界面、触觉语法、本地优先、工业 5.0 | 10 条前瞻原则（glance-first / zero-latency optimistic / ambient status / adaptive density / agentic prep / haptic grammar / local-first trust / intent-aware defaults / multimodal redundancy / forward-compatible identity） | 生成式表演、云依赖、无确认代理代行 |

## 如何阅读

- 每份档案以「定位 → 11 维度 → 对顺码可借鉴 Top 8 → 2030–2040 演进预判 → Sources」组织；版本与源码快照日期均为 2026-12-29。
- 综合时不做「取平均」：先立顺码公理（离线、强光、单手、防错、毫秒级），再按角色分层采纳——骨架来自 Spectrum/Carbon/GOV.UK/ISA-101，皮肤来自 Geist/Linear，动效来自 M3 弹簧 + Carbon productive，语气来自 Ant Design X Do-first 与 Swiss/Braun 仪器感，前景来自 future-2030-2040。
