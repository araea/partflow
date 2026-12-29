# Naive UI + Vant 调研档案（Vue 生态的桌面与移动两翼）

> 调研日期：2026-12-29。样本：`tusen-ai/naive-ui`（`main`，当日克隆：`src/_styles/common/{_common,light,dark}.ts`、`src/button/styles/light.ts`、`src/input/styles/light.ts`、`demo/pages/docs/customize-theme/zhCN/index.md`、`README.md`）；`youzan/vant`（`main`，当日克隆：`packages/vant/src/style/{css-variables,animation,base}.less`、`src/style/mixins/hairline.less`、`src/button/index.less`、`src/cell/index.less`、`src/field/index.less`、`src/popup/index.less`、`src/tabbar-item/index.less`、`README.zh-CN.md`、`docs/markdown/design.zh-CN.md`）。
> 证据标记：**A**＝源码/官方文档原文；**B**＝官方文档转述；**C**＝本档案推算（对比度等）。

## 0. 速览对比

| 维度 | Naive UI | Vant 4 |
| --- | --- | --- |
| 定位 | Vue 3 组件库：「Fairly Complete, Theme Customizable, Uses TypeScript, Fast」〔A README〕 | 「轻量、可定制的移动端 Vue 组件库」，有赞出品；375px 设计稿；配套 Vant Weapp〔A README + design 文档〕 |
| 主题 API | `n-config-provider` 的 `theme`（light/dark）+ `theme-overrides`（JS 对象）〔A〕 | `:root` 的 `--van-*` CSS 变量 + 组件局部变量 + `van-theme-dark` 类〔A〕 |
| 默认主色 | 绿 `#18A058`（hover `#36AD6A` / pressed `#0C7A43`） | 蓝 `#1989FA`（red `#EE0A24` 作 danger/价格） |
| 默认控件高 | Medium **34px**（Tiny 22 / Small 28 / Large 40 / Huge 46） | Button 默认 **44px**（mini 24 / small 32 / large 50） |
| 圆角 | 3px（small 2px），所有按钮尺寸同圆角 | 2 / 4 / 8 / 999px（按钮默认 4px） |
| 中性文本 | 实色三级 `rgb(31,34,37)` / `rgb(51,54,57)` / `rgb(118,124,130)` + 透明度阶梯 | 实色 `#323233` / `#969799` / `#C8C9CC` |
| 字体 | `v-sans, system-ui, …`；等宽 `v-mono, SFMono-Regular, Menlo…` | 系统字体栈 + PingFang SC / miui / Hiragino Sans GB / Microsoft Yahei；价格字体 avenir-heavy |
| 行高 | `lineHeight: 1.6`（全局倍数） | 字号-行高成对固定：10/14、12/18、14/20、16/22 |
| 动效 | 三曲线：easeInOut `cubic-bezier(.4,0,.2,1)`、easeOut `(0,0,.2,1)`、easeIn `(.4,0,1,1)` | base 0.3s / fast 0.2s；ease-out 进、ease-in 出；slide/fade 关键帧 |
| 暗色 | 独立 `darkTheme` 对象（primary `#63E2B7`，body `rgb(16,16,20)`） | `.van-theme-dark` 覆盖 10 个变量（bg `#000`、bg-2 `#1c1c1e`、text `#f5f5f5`…） |
| 工程栈 | TypeScript + css-render 运行时注入；无预处理器 | Less 变量 → `:root` CSS 变量；每个组件一套局部变量 |

## 1. 设计哲学与定位

**Naive UI —— 一句话**：用类型安全的 JS 主题对象取代预处理器，让「换肤」只是给 `n-config-provider` 传一个对象。

1. **完整而不绑设计语言**：组件覆盖面优先，默认样式克制中性（默认绿主色、3px 圆角、34px 控件），不强迫业务接受某一家的视觉品牌〔A〕。
2. **主题即数据**：`GlobalThemeOverrides = { common, Button, Select: { peers: { InternalSelection } } }`；主题是纯对象，可序列化、可类型检查、可运行时合并。
3. **零预处理器依赖**：不写 SCSS/Less，靠 `css-render` 在运行时生成 CSS 变量与样式，`useThemeVars()` 直接把当前主题变量交给业务组件〔A，customize-theme 文档〕。

**Vant —— 一句话**：移动优先的电商级组件库——一条 375px 设计稿、一个 `:root` 变量表、一套「组件变量回退全局变量」的两级结构。

1. **移动优先**：375px 画布、44px 默认按钮、10px 起的字号阶梯、safe-area 工具类；所有尺寸为拇指与小屏服务〔A〕。
2. **CSS 变量即 API**：全量 `--van-*` 放在 `:root`，组件内部再定义 `--van-button-*` 等局部变量并回退到全局；主题定制=覆盖同名变量〔A〕。
3. **浅色为默认、暗色为覆盖**：`.van-theme-dark` 只重写颜色类变量，不改尺寸与间距；暗色是一组「替换值」而非另一套结构。

## 2. 度量体系

### 2.1 Naive UI〔A，`_common.ts`、`light.ts`、`dark.ts`〕

| 令牌 | 值 |
| --- | --- |
| 高度 `heightMini/Tiny/Small/Medium/Large/Huge` | 16（私有）/ 22 / 28 / **34** / 40 / 46 |
| 圆角 | `borderRadius: 3px`，`borderRadiusSmall: 2px`（Button 的 tiny–large 全部同用 3px） |
| 字号 `fontSizeMini/Tiny/Small/Medium/Large/Huge` | 12 / 12 / 14 / 14 / 15 / 16 |
| 字重 | `fontWeight: 400`，`fontWeightStrong: 500` |
| 行高 | `lineHeight: 1.6` |
| 字体 | `v-sans, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif, …Emoji`；等宽 `v-mono, SFMono-Regular, Menlo, Consolas, Courier, monospace` |
| 曲线 | easeInOut `cubic-bezier(.4,0,.2,1)` · easeOut `cubic-bezier(0,0,.2,1)` · easeIn `cubic-bezier(.4,0,1,1)` |
| 状态色（light） | primary `#18A058` → hover `#36AD6A` → pressed `#0C7A43`（suppl 同 hover）；info `#2080F0`；success `#18A058`；warning `#F0A020`；error `#D03050` |
| 中性（light） | text1 `rgb(31,34,37)` · text2 `rgb(51,54,57)` · text3 `rgb(118,124,130)` · border `rgb(224,224,230)` · divider `rgb(239,239,245)` · hover `rgb(243,243,245)` · pressed `rgb(237,237,239)` |
| 文本透明度阶梯 | 浅色 alpha 0.82 / 0.72 / 0.38 / 0.24 / 0.18（禁用=0.24，占位禁用=0.18）；深色 0.90 / 0.82 / 0.52 / 0.38 / 0.28 |
| 表面 | body `#fff`；深色 body `rgb(16,16,20)`、card `rgb(24,24,28)` |
| 阴影 | boxShadow1 `0 1px 2px -2px 8%, 0 3px 6px 0 6%, 0 5px 12px 4px 4%`；boxShadow2 `0 3px 6px -4px 12%, 0 6px 16px 0 8%, 0 9px 28px 8px 5%`；boxShadow3 `0 6px 16px -9px 8%, 0 9px 28px 0 5%, 0 12px 48px 16px 3%` |
| 滚动条 | 5px 宽，圆角 5px |
| 暗色主色 | primary `#63E2B7`（hover/pressed/suppl 另配） |

- 控件高度比 Arco/Semi/TDesign 的 32px 高 2px（Medium 34），小尺寸 28、大尺寸 40——属于「桌面里偏舒展」的一派。
- 二级按钮/三级按钮不用独立色，直接用 `buttonColor2: rgba(46,51,56,.05)`、hover `.09`、pressed `.13`；另有 `colorOpacitySecondary` 0.16 / 0.22 / 0.28 的透明度方案。

### 2.2 Vant 4〔A，`css-variables.less`、`button/index.less`、`cell/index.less`〕

| 令牌 | 值 |
| --- | --- |
| 主色 | `--van-blue: #1989fa`；success `#07c160`；danger `#ee0a24`；warning `#ff976a`；orange-dark `#ed6a0c`；orange-light `#fffbe8` |
| 灰阶 | gray-1 `#f7f8fa` · 2 `#f2f3f5` · 3 `#ebedf0` · 4 `#dcdee0` · 5 `#c8c9cc` · 6 `#969799` · 7 `#646566` · 8 `#323233` |
| 语义映射 | primary=blue；success=green；danger=red；warning=orange；text=gray-8；text-2=gray-6；text-3=gray-5；active-color=gray-2；active-opacity 0.6；disabled-opacity 0.5；background=gray-1；background-2/3=white |
| 间距 | `padding-base/xs/sm/md/lg/xl` = 4 / 8 / 12 / 16 / 24 / 32px |
| 字体 | `--van-font-bold: 600`；字号 10 / 12 / 14 / 16；行高 **14 / 18 / 20 / 22**（固定 px 成对）；基础字体栈含 `miui` 回退 |
| 动效 | `--van-duration-base: 0.3s`、`--van-duration-fast: 0.2s`、`--van-ease-out: ease-out`、`--van-ease-in: ease-in` |
| 边框 | `--van-border-width: 1px`、`--van-border-color: gray-3`；圆角 2 / 4 / 8 / 999px；1px 发丝线用 `transform: scaleY(.5)` 伪元素实现 |
| 按钮 | 高 24（mini）/ 32（small）/ **44（default）** / 50（large）；默认字号 16、行高 1.2、padding 0 15px、圆角 4px（round=999px） |
| 单元格 Cell | 字号 14、行高 24、上下 padding 10、左右 16 → 行高恰为 **44px**；large 上下 padding 12、标题 16 |
| 其他 | Field 文本域最小高 60px；Tabbar 项字号 12px；渐变 `gradient-red` / `gradient-orange` |
| 暗色 `.van-theme-dark` | text `#f5f5f5`、text-2 `#707070`、text-3 `#4d4d4d`、border `#3a3a3c`、active `#3a3a3c`、bg `#000`、bg-2 `#1c1c1e`、bg-3 `#37363b` |

- Vant 4 没有 density 令牌：移动端只有一套 375px 刻度，尺寸靠组件的 `size` 属性（mini/small/normal/large）。
- 发丝线 mixin：`.hairline-bottom` 用绝对定位伪元素 + `transform: scaleY(0.5)`，`border: 1px solid`，避免高 DPR 下 1px 被放大成 2–3 物理像素（Vant 自己也提示部分机型 0.5px 关闭圆角兼容）〔A，`mixins/hairline.less`〕。

### 2.3 两者与顺码度量对照〔C〕

| 维度 | Naive | Vant | 顺码现行（准线 2.0） |
| --- | --- | --- | --- |
| 默认控件高 | 34 | 44 | 48（底线 44） |
| 正文行高 | 14 × 1.6 = 22.4 | 14/20（固定 20） | 15 × 1.55 ≈ 23.25 |
| 圆角 | 3 / 2 | 2 / 4 / 8 / 999 | 0 / 4 / 6 / 8 / 12 / 20 / 999 |
| 间距原子 | 未单独暴露（组件内写死） | 4px 基（4/8/12/16/24/32） | 4px 原子、8px 主节律（0/2/4/8/12/16/20/24/32/40/48/64） |

## 3. 令牌架构

### Naive UI：主题对象 → 运行时 CSS 变量

```
n-config-provider
  :theme="darkTheme | null"                 // 结构：light.ts / dark.ts 各导出一棵同形对象
  :theme-overrides="{ common: {...}, Button: {...}, Select: { peers: { InternalSelection: {...} } } }"
        │  深度合并：组件 token > common > 当前 theme
        ▼
useThemeVars() → 合并后的 ThemeCommonVars（ComputedRef）
        ▼
css-render 运行时把变量注入为 --n-* CSS 自定义属性；业务用 var(--n-xxx) 或 useThemeVars 读取
```

- **覆盖优先级**：组件自身 `theme-overrides` 属性 > 全局 `theme-overrides.[Component]` > `common` > 主题默认值〔A，customize-theme 文档〕。
- **peers**：用于覆盖被其他组件复用的内部组件（如 `Select.peers.InternalSelection.heightMedium`），相当于「子部件令牌」。
- **开放扩展**：通过 `declare module 'naive-ui' { interface CustomThemeCommonVars { ... } }` 给 `useThemeVars()` 增加自定义 token，业务组件与库共享同一变量对象〔A〕。
- **可发现性**：官网右下角「编辑」按钮可实时调参并导出 `themeOverrides` 对象，和 TDesign/Arco 的「主题生成器」是同一类产品化手段。
- **注意**：主题是 JS 对象而非静态 CSS 文件——SSR 需要额外抽取样式，静态页面需自行把 overrides 序列化为 `:root` 变量（这正是顺码 `tokens/spec.json → tokens.css` 已做到的事，Naive 的贡献是「覆盖对象模型」）。

### Vant：全局变量 + 组件局部变量 + 回退链

```
:root  --van-blue / --van-primary-color / --van-text-color / --van-padding-md / --van-font-size-md / --van-radius-md …
        │
组件   .van-button { --van-button-default-height: 44px; --van-button-radius: var(--van-radius-md); … }
        │  .van-cell { --van-cell-font-size: var(--van-font-size-md); --van-cell-line-height: 24px; … }
        ▼
业务覆盖：:root { --van-primary-color: #… } 或 ConfigProvider 的 theme-vars（在包裹节点上写 --van-*）
暗色：<html class="van-theme-dark"> → 只替换语义颜色变量
```

- 每个组件的 `index.less` 顶部是一段 `--van-<组件>-*` 变量声明（Button 约 30 个、Field 十余个），并且默认值用 `var(--van-全局变量)` 回退——例如 Cell 的字号回退到 `--van-font-size-md`、行高写死 24px〔A〕。
- 暗色只有 10 行覆盖，全部是颜色：尺寸、间距、圆角、字号不随主题变。
- 设计资源：官方 Sketch 含色彩/字体/组件规范；图标托管在 iconfont〔A，design 文档〕。

## 4. 组件语法

### 4.1 状态

- **Naive**：`color`/`colorHover`/`colorPressed`/`colorFocus`/`colorDisabled` + `textColor`/`textColorHover`/`textColorPressed`/`textColorFocus`/`textColorDisabled` 成对出现；Button 另有 secondary 的 `colorOpacitySecondary: 0.16`（hover .22 / pressed .28）；全局 `hoverColor`、`pressedColor`、`opacityDisabled: 0.5`。聚焦态主要依赖组件内部 outline/box-shadow（common 令牌里没有统一 `focusRing`）。
- **Vant**：按下反馈用全局 `--van-active-color: gray-2` + `--van-active-opacity: 0.6`（Button 的 `&:active::before` 遮罩透明度），禁用统一 `--van-disabled-opacity: 0.5`；没有 hover 态概念（移动端）。

### 4.2 变体与尺寸

- **Naive Button**：type = default / primary / info / success / warning / error / tertiary / quaternary；size = tiny 22 / small 28 / medium 34 / large 40；所有尺寸 `borderRadius = 3px`（无胶囊档）；文本按钮 quaternary 背景全透明。
- **Vant Button**：type = default / primary / success / warning / danger；plain / round / square / block / hairline；size = mini 24 / small 32 / normal 44 / large 50；默认圆角 4px，round 一档到 999px。

### 4.3 表单 / 列表 / 弹层 / 导航

| 类别 | Naive | Vant |
| --- | --- | --- |
| 表单 | Input/Select 高度走 heightTiny…Huge；错误态用 error 色；无独立表单令牌文档（组件 token 各自实现） | Field/Cell 共用 44px 行结构（行高 24 + 上下 padding 10）；错误文案 12px；文本域最小 60px；字数限制 12px/16px 行高 |
| 列表 | 数据表格样式通过 DataTable 主题对象单独覆盖 | Cell 是列表原子：左标题/右值/箭头，行高 44；large 行上下 padding 12、标题 16px |
| 弹层 | Modal/Dialog 主题对象内含 `color/modalColor`、`boxShadow3` 层级阴影 | Popup 四向 slide 关键帧 + fade，`transition: transform var(--van-duration-base)`，进场 ease-out、退场 ease-in；圆角 8px（lg）起；ActionSheet/Dialog 同源 |
| 导航 | Tabs 有 `tabColor: rgb(247,247,250)`、`actionColor` 等独立色 | Tabbar 项：图标 + 12px 标签，行高 1；使用 `safe-area-inset-bottom` 工具类避让底部 |

## 5. 动效规律

- **Naive**〔A，`_common.ts`〕：三根标准曲线——easeInOut `cubic-bezier(.4, 0, .2, 1)`（Material 经典标准）、easeOut `cubic-bezier(0, 0, .2, 1)`、easeIn `cubic-bezier(.4, 0, 1, 1)`；各组件时长写在组件 token 内（不在 common 中统一暴露），因此没有「全局动效时长阶梯」。
- **Vant**〔A，`css-variables.less` + `animation.less` + `popup/index.less`〕：`--van-duration-base: 0.3s`、`--van-duration-fast: 0.2s`；`ease-out` 进场、`ease-in` 退场；关键帧只有四向 slide（`translate3d(0,100%,0)` 等）与 fade（opacity 0→1）；Popup 过渡写 `transform var(--van-duration-base)`；无弹簧、无时长分档表。
- **reduced-motion**：`animation.less`（135 行）为纯关键帧集合，未见 media query 降级〔A〕；Naive 的 common 令牌也没有 reduced-motion 开关。两者都需要业务自行加 `@media (prefers-reduced-motion: reduce)`。
- 对顺码的量化参照：Vant 0.3s 的全场合同步转场偏慢（高频扫码会拖沓）；顺码 `90/150/240/280ms` + productive 曲线在「快」这一维上比 Vue 两库更严格。

## 6. 信息密度与排版策略

- **Naive 的中文友好性**：`lineHeight: 1.6` 是四家（TDesign 1.5 附近、Arco 1.5715、Semi 固定 20/14≈1.43）里最松的，CJK 正文在 14px 下得到 22.4px 行高；`fontWeightStrong: 500` 提供中间字重（比 TDesign/Semi 只有 400/600 更细）；`v-mono` 等宽栈显式列入 common。
- **Vant 的移动密度**：10/14、12/18、14/20、16/22 的「字号-行高成对固定值」让 44px 行、32px 小按钮、24px mini 按钮都能用整数行高拼出来；默认按钮字号 16px（比正文 14 大一档），适合拇指点击场景；价格用 `avenir-heavy` 强调数字。
- **数字等宽**：两家都没有 `tabular-nums` 令牌；Naive 提供 `fontFamilyMono`，Vant 给价格单独字体——「等宽数字」都留给业务自觉，而顺码把它列为强制项，是相对先进之处。
- **密度档**：Naive 通过组件 `size`（tiny→huge）表达，Vant 通过 `size`（mini→large）表达；两家都没有「密度只改间距不改字号」的独立维度（Fluent/顺码式 `data-density` 在 Vue 组件库里缺位）。

## 7. 可访问性

- **对比度实测**〔C〕：
  - Naive text-3 `#767C82` 对白 **4.22:1**（略低于 4.5:1，只适合大号或辅助）；text-2 `#333639` 对白 ≈ 12.2:1；禁用 alpha 0.24 对白 ≈ `#C2C2C2` ≈ 1.78:1（禁用允许）。
  - Vant text-2 `#969799` 对白 **2.92:1**（不通过正文）；text-3 `#C8C9CC` 1.66:1（仅占位）；暗色 text-2 `#707070` 对黑 **4.24:1**（不通过 4.5:1）；暗色 text-3 `#4D4D4D` 2.48:1〔C〕。Vant 的次级文字在浅/深两种模式下都低于 AA 正文线，是移动端组件库常见的债。
- **触控目标**：Vant 默认按钮 44px、Cell 行 44px，符合移动端 44px 基线；mini 24 / small 32 仅用于非主要操作，但与相邻可点元素间距无强制令牌。Naive 默认 34px 控件为桌面设计，低于触控底线。
- **焦点**：两家在 common 令牌层面都没有统一的 `focus-visible` 环；Naive 依赖组件内部样式，Vant 移动端基本未定义键盘焦点可见性。
- **层级依赖颜色**：Vant 的状态主要靠颜色 + 透明度（active-opacity），缺少图标/文字的非色彩冗余编码；Naive 的 error/warning 组件通常带图标，稍好。
- **结论**：两家的可访问性都停留在「触控尺寸（Vant）+ 对比度大体可用」，没有系统化的 WCAG 审计、焦点令牌与 reduced-motion；顺码现行 8 套色板 × 20 组对比度审计 + 44/48px 底线 + 3px 焦点环反而更完整。

## 8. 反模式

- Naive：把 `theme-overrides` 当成一次性散落配置（每个页面各传一份，令牌漂移）；忘记 `peers` 导致嵌套组件（Select 内部分）样式不一致；用运行时主题对象做 SSR 首屏（闪样式）。
- Vant：把 `--van-*` 当「只要改主色就完成换肤」（忽略 active/disabled/text 的联动）；在浅色上直接用 `#969799` 写正文；用 mini/small 按钮承载主操作；依赖 `hover` 的交互设计。
- 共同：用 34px（Naive）或 32px 控件做触屏主操作；把行高固定倍数套到控件内文本（按钮内行高需另设，如 Vant Button 1.2）；把 CSS 变量覆盖散落在业务样式里，而不是集中在主题层。

## 9. 工程代价（零依赖原生可借鉴性）

- **Naive**：引入 `css-render`、`seemly`、`vooks`、`async-validator` 等运行时依赖，与 Vue 强绑定；对顺码不可直接使用。可借的是**模型**：`common + Component + peers` 三层覆盖表、`useThemeVars()` 的「CSS 变量即 JS 事实源」、`CustomThemeCommonVars` 的开放扩展声明。顺码已有 `tokens.js` + `tokens.css` 双产物，补一个 `useToken()` 读取接口成本极低（~20 行）。
- **Vant**：Less 只负责把变量写进 `:root` 与组件局部变量；运行时是纯 CSS 变量，无 JS 依赖（主题层面零依赖）——这是四家里**最容易零依赖照抄**的架构：一个 `:root{}` 块 + 每组件一个局部变量块 + 一个 `.theme-dark` 覆盖块。Vant 的 Vue 组件本身依赖 Vue 3、`@vant/use`、`@vueuse/core`，不适用顺码。
- **体积参照**：Vant `css-variables.less` 只有 90 行（约 40 个全局变量）+ 每组件局部变量；Naive `light.ts` 约 180 个键，含 3 档阴影与 20 个 alpha 值——说明「全量语义 + 组件局部」两层的变量总数在 200–400 之间即可覆盖完整移动端组件库，与顺码 `tokens.css` 体量相当。

## 10. 审美取向与辨识度

- **Naive**：中性、略「绿」的桌面工具风；3px 小圆角 + 34px 舒展控件 + 1.6 行高 + 带一点蓝紫倾向的浅灰（`rgb(239,239,245)`/`rgb(247,247,250)`）+ 经典三层扩散阴影；辨识度来自「`--n-*` 运行时变量」这一工程美学，而非视觉符号。
- **Vant**：典型电商移动风——亮蓝主色（#1989FA）、红色价格与 danger（#EE0A24）、4px 圆角、44px 大按钮、白卡片浮在 `#f7f8fa` 灰底上、1px 发丝线；视觉轻、密度中等、信息层级靠字号（16/14/12）与灰阶三层拉开。
- **一句话**：Naive 是「可编程的克制」，Vant 是「开箱即用的轻盈」；一个把主题做成对象，一个把主题做成 CSS 变量表。

## 11. 对顺码的可借鉴清单 Top 6

| # | 机制 / 取值（出处） | 顺码用法设想 | 风险 / 约束 |
| --- | --- | --- | --- |
| 1 | **Vant 两级变量回退**：组件局部 `--van-cell-font-size: var(--van-font-size-md)`、`--van-button-radius: var(--van-radius-md)`（§3） | 顺码组件只读组件局部变量并回退到全局语义：`.catalog-row { --row-min-h: var(--touch-row, 56px); }`，8 套色板切换时组件零改动；`[data-density="compact"]` 只重绑 `--row-min-h: 48px` | 回退链过深会让 computed style 调试困难；在 `style.css` 顶部加注释化「变量地图」并让 `test/visual.cjs` 抽查 |
| 2 | **Vant 44px 行的拼法**：Cell = 行高 24 + 上下 padding 10 + 左右 16；Button 44 默认 / 50 large / 32 small（§2.2） | 顺码现有 56px 舒适行与 48px 紧排行之外，允许「44px 信息行」只承载只读元信息/次级入口；主操作与扫码确认维持 48px；两档在 `components.md` 写清楚 | 44px 是 WCAG 下限，强光/戴手套车间应留 48；不能让 44px 行内再嵌 48px 按钮造成重叠 |
| 3 | **Vant 发丝线 mixin**：绝对定位伪元素 + `border: 1px` + `transform: scaleY(.5)` / `scale(.5)`（§2.2） | 给 `.catalog-row` 单行分隔与表头基线做真 0.5px 线，替代 1px border（DPR 2–3 的 WebView 上观感更接近细线分层） | 伪元素需 `pointer-events:none`；某些低端 WebView 的 0.5px 舍入不一致；保留 `1px` 回退（`@supports` 或只对 `min-resolution: 2dppx` 启用） |
| 4 | **行高两套制**：Naive `lineHeight: 1.6` 倍数；Vant 字号-行高固定成对 10/14、12/18、14/20、16/22（§2.1、§6） | 顺码拆成「段落行高」与「控件内行高」：段落正文 15/1.55→取整 23 或 24；按钮/芯片内文本用固定 20–22px（避免 1.55 把 48px 按钮撑成 50+）；输入框文字用 1.4 | 与 TDesign 的「字号 + 8」公式二选一，别三套混用；改 `--type-*` 后重跑 `test/visual.cjs` 查行高溢出 |
| 5 | **Naive `common / Component / peers` 三层覆盖 + `useThemeVars()`**（§3） | 顺码 `tokens.js` 升级为 `useToken(component?, part?)`：JS 侧（二维码 SVG 颜色、`<meta name="theme-color">`、canvas 取色）与 CSS 同源；`peers` 映射到 `.sheet` 内嵌 `jump-grid` 等子部件 | 运行时合并要缓存（按 theme+density 键记忆化），避免每次渲染重建对象；保持 `tokens.js` 由生成器产出而非手写 |
| 6 | **Naive 深浅两套 alpha 阶梯**：浅 0.82/0.72/0.38/0.24/0.18 → 深 0.90/0.82/0.52/0.38/0.28（§2.1） | 顺码深色主题若要引入「透明度文本角色」，必须整体上调一档（如次级 0.72→0.82、三级 0.38→0.52）才能保持同等感知对比；把这条写进 `make-tokens.mjs` 的深色分支 | 顺码现行文字全部是 OKLCH 实色而非 alpha；不要为了借规则改回 alpha（底层变化会让车间强光下的对比度不可控），只借「深色需补偿」这一原理 |

## 12. 2030–2040 演进预判

1. **配置式主题与 DTCG 令牌文件互通**：Naive 的 `themeOverrides` 导出、Vant 的 `:root` 变量表会收敛为「一份 DTCG JSON → 编译到各框架主题对象 / CSS 变量」。依据：Naive 官网已提供主题编辑器导出 overrides 对象；W3C DTCG 于 2025-10 发布稳定版。
2. **移动触控底线从 44px 上移到 48px**：Vant 的 44px 默认按钮会成为「底线档」，主流推荐向 48px 收敛（HarmonyOS 通用 UX 标准推荐 48vp）。依据：HarmonyOS UX 体验标准 2.1.3.3；顺码已取 48。
3. **CJK-first 排版成为默认**：1.6 倍行高、`fontWeightStrong 500`、等宽数字（`tabular-nums`/`v-mono`）会从「可选项」变成 token 默认。依据：Naive 已把 1.6 与 v-mono 放进 common；TDesign 的 +8 行高与等宽数字字体说明中文场景需要单独公式。
4. **移动组件库补齐动效/材质令牌与 reduced-motion**：Vant 目前只有 slide/fade 关键帧，2025–2026 系统级 OS 已普遍提供弹性/液态动效与降动效开关，组件库会被动跟进。依据：Vant `animation.less` 仅关键帧；HarmonyOS/OriginOS 7 的弹性与可打断动效已成系统规范。
5. **主题可访问性进入 CI**：对比度、字号缩放（fp/rem）、触控热区会自动校验。依据：Vant/Naive 当前均无自动对比度审计，而 HarmonicOS UX 标准与顺码 `audit-contrast.py` 已示范了可执行的检查方式。

## Sources

- Naive UI 仓库：https://github.com/tusen-ai/naive-ui
- Naive UI 通用主题变量（浅色）：https://github.com/tusen-ai/naive-ui/blob/main/src/_styles/common/light.ts
- Naive UI 通用主题变量（深色）：https://github.com/tusen-ai/naive-ui/blob/main/src/_styles/common/dark.ts
- Naive UI 公共令牌（高度/圆角/字号/曲线）：https://github.com/tusen-ai/naive-ui/blob/main/src/_styles/common/_common.ts
- Naive UI Button 主题：https://github.com/tusen-ai/naive-ui/blob/main/src/button/styles/light.ts
- Naive UI 调整主题文档：https://github.com/tusen-ai/naive-ui/blob/main/demo/pages/docs/customize-theme/zhCN/index.md
- Naive UI 官网：https://www.naiveui.com/
- Vant 仓库：https://github.com/youzan/vant
- Vant 全局 CSS 变量：https://github.com/youzan/vant/blob/main/packages/vant/src/style/css-variables.less
- Vant 动效关键帧：https://github.com/youzan/vant/blob/main/packages/vant/src/style/animation.less
- Vant 发丝线 mixin：https://github.com/youzan/vant/blob/main/packages/vant/src/style/mixins/hairline.less
- Vant Button 样式与尺寸：https://github.com/youzan/vant/blob/main/packages/vant/src/button/index.less
- Vant Cell 样式与尺寸：https://github.com/youzan/vant/blob/main/packages/vant/src/cell/index.less
- Vant Field 样式：https://github.com/youzan/vant/blob/main/packages/vant/src/field/index.less
- Vant Popup 样式：https://github.com/youzan/vant/blob/main/packages/vant/src/popup/index.less
- Vant 设计资源文档：https://github.com/youzan/vant/blob/main/packages/vant/docs/markdown/design.zh-CN.md
- Vant 官网：https://vant-ui.github.io/vant/
- Vant 设计系统公开整理（对比参照）：https://open-design.ai/design-system-assets/locales/zh/DESIGN-vant.md
