# Ant Design X 工程档案（1.0 → 2.x，2025–2027）

> 调研日期：2026-12-29。基线：`@ant-design/x@2.10.0`（2026-10-29）、2.0.0（2025-11-22，与 antd 6.0 同日）、1.0.0（2024-11-22）。
> 家族：`@ant-design/x`（React 组件）、`@ant-design/x-markdown`（流式 Markdown）、`@ant-design/x-card`（A2UI 声明式卡片）、`@ant-design/x-sdk`（对话数据流）、`@ant-design/x-skill`（Agent 技能库）；依赖 antd 6 的令牌与 ConfigProvider。
> 证据：官方 RICH / Hybrid UI 规范、组件文档、GitHub 源码与 npm 2.10.0 包；「推算」同 ant-design 档案。

## 1. 设计哲学与定位

**一句话**：Ant Design X 是「AI 界面的混合交互工具链」——先用 RICH 范式（Role 角色、Intention 意图、Conversation 会话、Hybrid UI 混合界面）定义人机协作，再用组件、流式渲染与数据流 SDK 落地；核心主张是 **AI 界面不是聊天框，而是 Do（操作）与 Chat（对话）按意图分流的混合界面**。

| 原则 | 含义 | 落地机制 |
| --- | --- | --- |
| 意图分流，Do 优先 | 意图清晰 → 简单点击最快；意图模糊 → 会话更高效；按「意图清晰度 × 行为类型」选形态 | Hybrid UI 三模式：Do 为主＝内嵌式（Quick Bar、固定指令、内嵌生成）；Do+Chat＝助手式（双区联动、操作气泡）；Chat 为主＝独立式（侧边 Copilot、独立 Web Bot） |
| 四阶段可感知 | 用户感知 AI 的四个阶段各有设计目标与资产 | 唤醒 Awaken（Welcome、Prompts）→ 表达 Express（Sender、Suggestion、Attachments）→ 确认 Confirm（生成过程、ThoughtChain）→ 反馈 Feedback（Bubble、Actions、Sources） |
| 真实、清晰、尊重 | 信息真实且说明能力边界；话术清晰简洁；尊重用户控制权 | 会话三原则：信息充分且真实 / 话术清晰易懂 / 自然友好且尊重；错误两次失败即停止并给出替代；不可逆操作二次确认；让用户可直接退出 |

- **Hybrid UI 的来源**：盘点蚂蚁内部 **50+** 企业级 AI 产品后抽象出三类界面模式；RICH 的四个要素来自对 WIMP 范式的替换——AI 不只执行命令，还能理解模糊意图、拆解并推动任务。
- **Do / Chat 判据**：意图明确 + 以「做/管」为主 → 内嵌式 Do；意图模糊 + 以「看/搜」为主 → 独立式 Chat；两者交叉 → 助手式；「简单点击在某些场景比多轮对话更高效」，并非所有意图都适合会话。
- **版本坐标**：1.0（2024-11-22）提供对话组件与 useXAgent/useXChat；2.0（2025-11-22）拆成 5 个包、运行时迁到 `x-sdk`（删除 useXAgent，重构 useXChat，新增 useXConversations、Chat Provider）；Bubble 用 `contentRender` 取代 `messageRender`；Bubble.List 自动滚动需显式高度；Sender 移除 focus 边框与 `actions` 属性、改为 `suffix`；ThoughtChain 视觉重做，更贴近长任务执行过程；2.10（2026-10-29）补 Prompts 键盘可访问性等。
- **定位边界**：X 不提供表单/校验/表格，它复用 antd；真正的增量是「AI 交互范式 + 流式/状态/槽位语法 + 会话语义」。顺码应把它当「人机协作方法论 + 状态语法」样本，而不是 UI 皮肤。
- **读法**：RICH 是**范式层**（对应 SIGCHI 2005 所分「界面范式层」），Hybrid UI 是界面形态层（三模式），四阶段是资产层（组件映射），X SDK 是软件框架层（数据流/状态/请求）。四层里对顺码最有迁移价值的是范式层与状态框架层，最不值得照搬的是组件层皮相。

## 2. 度量体系

X **不另立网格与断点**：直接继承 antd 的 Seed（`colorPrimary #1677ff`、`fontSize 14`、`borderRadius 6`、`controlHeight 32`、`sizeUnit/Step 4`、`motionUnit 0.1`、断点 480/576/768/992/1200/1600/1920）与 4/8/12/16/20/24/32/48 间距表；以下为 X 组件级派生值（源码 `components/*/style`）。

| 组件 | 间距 | 圆角 / 线 | 字号 / 行高 | 尺寸 / 层级 |
| --- | --- | --- | --- | --- |
| Bubble 正文 | 内边距 16（行内）/12（块）；头像与气泡 gap 12 | 默认 **12**（`borderRadius×2`）；round = `14×1.571/2+12` ≈ **23**；corner 单角 2（`borderRadiusXS`） | 14 / 22；最小高 `12×2+22` = **46** | `filled` 用 `colorFillContent`；`outlined` 1px `colorBorderSecondary`；`shadow` 用 `boxShadowTertiary` |
| Bubble.System | 12 / 8 | 默认圆角 | 14 / 22；最小高 `8×2+22` = **38** | 居中、`width:100%`；默认 variant = `shadow` |
| Sender | 容器内 12；gap 8；footer 12/12/12/4 | 容器 **12**（`borderRadius×2`）、1px `colorBorderInput`；`boxShadowTertiary` | 输入 14；`autoSize` 默认 `{ maxRows: 8 }` | 动作按钮 **32×32**（`controlHeight`）；输入最大宽 `100% − (8+32)`；令牌 `boxShadowInput = 0 4px 12px primary@10%`（暴露给覆盖，默认样式未引用） |
| Conversations | item 高 **40**（`controlHeightLG`）、左右 8；新建行 8/12 | item 与新建行 8（`borderRadiusLG`） | 14 / 22 | hover 与 active 同为 `colorBgTextHover`（active 文字转 `colorText`）；新建行底 `primary@15%` |
| Prompts | 卡片 12 / 16；gap 8/12 | 8（`borderRadiusLG`） | 14 / 22（嵌套父项 label 16 / 24） | 支持 `vertical`、`wrap`（默认均 false） |
| Welcome | 12 / 16 | 8 | 标题 H3 **24 / 32**；描述 14 / 22 | `variant: filled / borderless`，默认 filled |
| ThoughtChain | item 5 / 12；节点 gap 5；线 1px | item **6**（`borderRadius`）；图标圆形 | 14 / 22；标题字重 500 | `line: solid / dashed / dotted / false`；图标 14×14（`iconSize=fontSize`）；连接线 `colorFillContent` |
| Attachments | 卡片内 16 | 文件卡 6（`borderRadius`） | 14 / 22 | 文件卡高 = `14×1.571×2 + 12×2` ≈ **68px**；上传格 68×68 |
| Actions | 按钮内边距 5（行内）/4（块）；gap 8 | 6 / 4（SM） | 14 / 14 | 文字操作高 24（`controlHeightSM`）；图标按钮同上 |
| 浮层 z | — | — | — | 继承 antd：Suggestion（Cascader）1050、Image 预览 1080、Dropdown 1050；X 不新增层级 |

- **目标尺寸**：X 的默认交互尺寸是 **24 / 32 / 40**（Actions/发送 32、会话行 40），远低于 44/48 触控基线；X 没有粗指针适配规则。
- **动效/密度/断点**：全部来自 antd；X 自身没有 compact 算法或响应式断点。调用 `compactAlgorithm` 会连带把 Sender/Actions 里的 antd 子件缩到 28/24，更不适合触控。

## 3. 令牌架构

**结构 = antd 三层令牌（Seed→Map→Alias）+ X 组件派生令牌，没有第四层。** `packages/x/components/theme/themes/seed.ts` 与 antd 的 Seed 逐值相同；`XProvider` 完全继承 antd `ConfigProvider`，额外提供 `bubble / conversations / prompts / sender / suggestion / thoughtChain / actions` 的全局 `style/classNames` 配置与 X 的 locale（需与 antd locale 合并）；主题仍走 antd 的 `theme`（`token`、`components`、`algorithm`、CSS 变量、嵌套作用域）。组件令牌用 `prepareComponentToken(token)` 从 antd 令牌派生——这是「不新增 Seed，只加组件语义」的路线。

- **Sender 派生令牌**（源码 `sender/style/index.ts`）：`colorBgSlot = primary@6%`、`colorBgSkill = primary@8%`（hover 15%）、`colorTextSlot = primary`、`colorTextSlotPlaceholder = primary@25%`、`colorBorderSlot = 6%`（hover 10%）、`switchCheckedBg = primary@8%`（hover 10%）、`colorBorderInput = colorFillTertiary@10%`、`boxShadowInput = 0 4px 12px primary@10%`、`colorBgActionsDisabled = primary@45%`。
- **Bubble 派生令牌**（源码 `bubble/style/index.ts`）：`typingContent: "|"`、`typingAnimationName: "cursorBlink"`、`typingAnimationDuration: "0.8s"`；variant 映射：filled→`colorFillContent`、outlined→`1px colorBorderSecondary`、shadow→`boxShadowTertiary`、borderless→透明且 padding/minHeight 归零；shape：`default` 12、`round = fontSize×lineHeight/2 + paddingSM`（≈23）、`corner` 12 且 start-start / end-end 单角 2。
- **ThoughtChain**：`itemBorderRadius = token.borderRadius`（6）；图标半径 = 图标尺寸/2；折叠用 antd `genCollapseMotion`；blink 用自绘渐变扫光。
- **运行时的三种配置入口**：`XProvider`（全局组件样式 + locale + 继承 antd theme）；`ConfigProvider` 级 `theme.components.Bubble/Sender/...`（组件 token）；组件 props 的 `classNames/styles` 语义槽（`root/body/content/header/footer/avatar/extra`…，Bubble.List 的 slot 还有 `items` 级覆盖）。优先级：`items > role > Bubble.List.styles/classNames`。
- **对顺码的含义**：X 的令牌层没有可抄的新算法；可抄的是「状态语义也是令牌」——Bubble 的 variant/shape、Sender 的 slot/skill/disabled、ThoughtChain 的 status/line、Actions 的 running/error。顺码如果要引入任何 AI/辅助能力，应把 `streaming / pending / abort / fallback` 做成**状态令牌 + data-state 属性**，复用既有 8 套色板，而不是再叠一套「AI 色」。

## 4. 组件语法

**按四阶段组织的资产与槽位**（默认值均为 2.10 文档）：

| 阶段 | 资产 | 组件与关键槽位 / 属性 |
| --- | --- | --- |
| 唤醒 | 欢迎 & 提示 | **Welcome**：`icon / title / description / extra` 四槽，`variant filled\|borderless`（默认 filled）。**Prompts**：`items[{key,label,description,icon,disabled,children}]`、`title`、`vertical`、`wrap`、`fadeIn / fadeInLeft`、`onItemClick` |
| 表达 | 用户输入 / 发送 | **Sender**：槽位 `prefix / header / input / suffix / footer`（`suffix` 默认是操作按钮，可设 `false`）；默认动作 `SendButton / ClearButton / LoadingButton / SpeechButton`；`submitType enter\|shiftEnter`、`allowSpeech`、`loading`、`onCancel`、`onPasteFile`；**`slotConfig`** 词槽：`text / input / select / tag / content / custom` 六类 + `formatResult`；`skill` 为可关闭技能片；`autoSize` 默认 `{maxRows:8}`。**Suggestion**：基于 Cascader，`items[{label,value,icon,extra,children}]`、`open`、`onSelect`、`onTrigger`、`block`。**Attachments**：继承 Upload，`maxCount`、`overflow wrap\|scrollX\|scrollY`、`placeholder inline\|drop`、FileCard `size small\|default`、错误态 `status-error` |
| 确认 | 生成过程 | **Bubble typing/loading**：`loading` 三点、`typing` 打字（`effect: 'typing'\|'fade-in'`，默认 fade-in；`step` 默认 6；`interval` 默认 100ms；`keepPrefix` 默认 true）、`streaming` 标志。**ThoughtChain**：`items[{key,title,description,content,footer,icon,status,collapsible,blink,destroyOnHidden}]`；`status: loading\|success\|error\|abort`；`collapsible` 默认 false；`blink` 扫光；`line` 默认 solid；`destroyOnHidden` 默认 true；语义槽 `root/item/itemIcon/itemHeader/itemContent/itemFooter`；`ThoughtChain.Item` 有 `variant solid\|outlined\|text` |
| 反馈 | 结果展示 / 应用 | **Bubble**：`placement start\|end`（默认 start）、`variant filled\|outlined\|shadow\|borderless`（默认 filled）、`shape default\|round\|corner`（默认 default）、`header/footer/avatar/extra`、`footerPlacement outer-start\|outer-end\|inner-start\|inner-end`（默认 outer-start）、`editable`（默认 false）、`contentRender`。**Bubble.List**：`items` 必须带 `key`、`role`；`role` 默认含 `ai/user/system/divider`（system/divider 为保留字）；`autoScroll` 默认 true 且必须给定高度；`status` 驱动配置。**Bubble.System** 默认 `shadow`；**Bubble.Divider** 分割线。**Actions**：`items`（label/icon/onItemClick/danger/subItems）、`variant borderless\|outlined\|filled`（默认 borderless）、`dropdownProps`；子组件 `Actions.Copy`（text/icon）、`Actions.Feedback`（value `like\|dislike\|default`）、`Actions.Audio`（status `loading\|error\|running\|default`）、`Actions.Item`（status）。另有 **Conversations**（`items[{key,label,group,icon,disabled}]`、`activeKey`、`menu`、`groupable`、`shortcutKeys{creation,items}`、`creation`、无限滚动）与 **Sources** |
| 管理 | 会话/数据流 | **X SDK `useXChat`**：`provider`（Default/OpenAI/ChatProvider）、`conversationKey`、`defaultMessages`、`parser`、`requestFallback`（失败兜底）、`requestPlaceholder`（请求中占位），返回 `messages / parsedMessages / isRequesting / abort / onReload / onRequest / setMessage / removeMessage / queueRequest`；**MessageStatus = `local \| loading \| updating \| success \| error \| abort`**；`MessageInfo {id, message, status, extraInfo}` |

- **X 的「表单」= 结构化槽位**：Sender 2.0 的 `slotConfig` 让输入从自由文本变成「文本段 + 输入槽 + 选择槽 + 标签槽 + 自定义槽」，`formatResult` 把槽位值规范化为提交字符串；开启后 `value/defaultValue` 失效，`onSubmit(message, slotConfig, skill)` 一次给出结构化结果。这是 X 从「聊天框」走向「可校验指令栏」的关键。
- **状态→UI 的约定**：Bubble.List 的 `items[].status` 取上述 6 态，结合 `role` 默认配置决定 loading / 错误 / 中止样式；`streaming=false` 且内容放完才触发一次 `onTypingComplete`（避免流式抖动导致多次完成）。`Bubble.List` 语义配置优先级 `items > role > list styles`。
- **流程纪律（规范）**：需求不清先用「追问」补齐槽位；可能严重后果或不可逆操作前二次确认；错误在两次尝试后停止并给出替代；结束要总结并给下一步；用户说退出/取消/停止即结束（除非会丢重大进展）。

| `MessageStatus` | 含义 | 界面约定 |
| --- | --- | --- |
| `local` | 本地已生成、未发出 | 乐观显示，可编辑 / 删除 / 重发 |
| `loading` | 请求已发出、尚无内容 | 占位（`requestPlaceholder`）或三点加载，可 `abort` |
| `updating` | 正在流式更新 | 增量渲染，`streaming=true`，尾标/光标提示仍在输出 |
| `success` | 完成 | 显示结果与动作条（复制/重新生成/反馈），触发一次完成回调 |
| `error` | 失败 | `requestFallback` 兜底内容 + 原因 + 重试；必要错误用对话框 |
| `abort` | 用户或系统中止 | 保留已生成内容，明确标「已停止」，给重新开始入口 |

## 5. 动效规律

继承 antd 的 0.1/0.2/0.3s 三档与 `easeInOut` 曲线；X 自有动效集中在「等待 / 流式 / 思考」：

| 对象 | 参数 | 说明 |
| --- | --- | --- |
| Bubble 打字（typing） | `interval` **100ms**；`step` **6** 字符（或 `[min,max]` 随机区间）；`effect` 默认 `'fade-in'`；`keepPrefix` 默认 true | 按单元步进放出；`fade-in` 类动画 1s linear 逐段淡入 |
| 流式光标 | 字符 `\|`，闪烁 **0.8s** linear infinite | `streaming=true` 时最后节点 `::after` |
| 三点加载 | 点 4px，动画 **2s** linear infinite，延迟 0 / 0.2 / 0.4s，位移 ±4px | 即时触发、简洁克制 |
| 全局过渡 | Conversations/Actions/ThoughtChain 用 `all 0.2s ease-in-out`；Prompts 边框底色、Sender header 高度/边框、Sender 槽位边框用 **0.3s**；collapse 用 antd mid | 与 antd 一致 |
| ThoughtChain 思考中 | 渐变扫光 **1s** linear infinite，`background-size 50%`，文字裁剪显示 | `blink` 属性按节点开启 |
| x-markdown 流式淡入 | `fadeDuration` **200ms**，`easing: 'ease-in-out'`，`enableAnimation` 默认 false；`splitBy chunk\|sentence`，句长上限 **120** 字符 | `engine: 'dom'`（包 span）或 `'highlight'`（CSS Custom Highlight API，≥2.11，不改 DOM） |
| x-markdown 打字机 | `unit char\|sentence`；`minCps 24`、`maxCps 3000`；分隔符 `。！？.!?\n`；`maxSentenceChars 120`；`pauseMs` 默认 0 | 速度随 chunk 到达节奏自适应；`hasNextChunk=false` 立即放完；尾标默认 `▋` |
| x-markdown 增量 | `incremental` 按顶格 ATX 标题切段；`incompleteMarkdown placeholder\|complete`；`keepSectionsOnEnd` 默认 true；`streaming=true` 预设 = hasNextChunk + incremental + complete + typewriter | 只重解析最后一段；未闭合语法可显示占位或直接按完整文本放出 |

- **编排原则（规范）**：系统收到请求立即给轻量反馈；**模型响应很快时直接展示完整内容，不用打字机**；流式要保证可读（让用户读到已生成部分）；长任务展示阶段与百分比/预估完成时间，短任务只展示当前思考状态，细节用可展开/收起；生成失败要给原因与重试，终止要保留已生成内容并说明状态。
- **reduced-motion**：X 2.10.0 的编译产物中**没有** `prefers-reduced-motion` 处理；只能靠 antd `token.motion=false` 或应用层 CSS 关掉。打字机、光标闪烁、扫光、流式淡入、Bubble 淡入都需应用自己按 `matchMedia('(prefers-reduced-motion: reduce)')` 停用。顺码若借这些参数，必须把 reduced-motion 作为一等开关。

## 6. 信息密度与排版策略

- **X 是「对话式留白」，不是高密度界面**：一条 Bubble 最小高 46px（system 38px），Sender 自带 12px 内边距与 32px 按钮，会话行 40px，附件卡 68px。X **没有自己的 compact/密度算法**；它继承 antd 的 14/22 正文与字阶（H1 38 … H5 16），`Welcome` 用 H3 24/32。
- **内容密度靠「折叠与分层」，不靠缩小**：规范要求超过一屏的长内容默认折叠、给预览与展开；参考来源默认收起，hover/点击再看；重点高亮/加粗要控制频率；思考过程短任务只给当前状态、长任务才给完整步骤，细节可展开；结果中用列表/表格/卡片承载结构化信息，长代码横向滚动并给复制。
- **流式排版参数就是密度参数**：打字机最低 24 字符/秒（慢于阅读可容忍）、最高 3000 字符/秒（不能拖慢快模型）；`sentence` 模式最多攒 120 字符就回退逐字（防止长 URL、单行 JSON 迟迟不显示）；淡入单位 `chunk` 或 `sentence`（上限 120）；增量段按标题切分，短于 `minSectionChars` 并入下一段；默认尾标 `▋` 提示「仍在输出」。
- **数字与代码**：X 自身没有等宽数字规则，沿用 antd 规范建议；代码块用 `fontFamilyCode`（`SFMono-Regular, Consolas, Liberation Mono, Menlo, Courier, monospace`），提供复制；Bubble 的 `content` 支持任意 ReactNode，表格/图表用自定义渲染。

```text
streaming=true 预设（x-markdown）：hasNextChunk + incremental + incompleteMarkdown='complete' + typewriter
  incremental : 顶格 ATX 标题切段 · minSectionChars · keepSectionsOnEnd=true
  typewriter  : unit char|sentence · minCps 24 · maxCps 3000 · pauseMs 0 · maxSentenceChars 120
  fade        : 200ms ease-in-out · splitBy chunk|sentence · maxSentenceChars 120 · engine dom|highlight
  tail        : '▋'（或自定义组件）· incompleteMarkdown placeholder|complete
Bubble 打字   : effect fade-in|typing · step 6 · interval 100ms · keepPrefix true · 光标 '|' 0.8s
```

- **对顺码的取舍**：气泡式 46px 留白与 40px 会话行不适合车间高密度；可借的是「长内容默认折叠 + 预览」「参考来源默认收起」「细节按需展开」「流式位置用尾部指示器」「句子级批量放出上限 120 字符」这些信息节流规则。

## 7. 可访问性

- **继承自 antd 的部分**：Sender 的输入是 antd Input/TextArea，带焦点环与 `aria-*`；按钮、Upload、Image、Dropdown、Cascader（Suggestion 的底座）有 antd 的键盘与焦点管理；X 的 CSS 变量随 antd 主题（`XProvider` 继承 `ConfigProvider`）。
- **X 自有的部分**：Sender 文本域 `role="textbox"`、可聚焦；技能片 `role="button"` + `tabIndex=0` + `aria-label="Close skill"`；Prompts 在 2.10.0 修复了「Tab 聚焦 + Enter/空格触发 + disabled 正确」；Conversations 支持 `shortcutKeys`（新建/切换会话快捷键）；Suggestion 的可选项由 Cascader 列表承担键盘导航；Actions 项应带 `label` 而非仅图标。
- **源码扫描发现的缺口（2.10.0 编译包）**：没有 `aria-live` / `role="log"` / `aria-busy` 来播报流式文本或思考状态；没有 `prefers-reduced-motion`；Bubble.List 自动滚动（autoScroll 默认 true）会与读屏/用户手动滚动冲突且不暂停；打字机、0.8s 光标闪烁、1s 扫光是持续动画；Sender 动作按钮 32×32、会话行 40、Actions 24 均低于 44/48；Bubble.List 无虚拟滚动；气泡内容若用 `contentRender` 生成非语义结构，读屏顺序无保证。
- **顺码必须补的三件事**：① 流式/批处理进度用 `aria-live="polite"` + `aria-busy`，只在完成时播报一次终态，错误用 `role="alert"`；② 用户一滚动就暂停 autoScroll，并提供「跳到最新」按钮；③ reduced-motion 时停用打字机/光标/淡入/扫光，只保留即时状态切换与文本变更。

## 8. 反模式

1. **把 Chat 当默认**：意图清晰、以「做/管」为主的任务却做多轮对话；让用户学固定命令（「请说『显示更多选项』」）；用户说退出还强行二次确认（除非会丢重大进展）。
2. **错误循环**：两次无法理解仍反复追问；过度道歉、过度承诺（「我还不能做 X」只能用于确实计划中的能力）；不承认能力边界、不给替代路径；系统错误只说「出错了」不解释原因、不给解决步骤、不记录。
3. **假装透明 / 假装流式**：短任务强行展开完整思维链；长内容与参考来源默认全展开；模型很快时仍开打字机；不够用 `streaming` 标志导致 `onTypingComplete` 多次触发；等待时没有占位（requestPlaceholder）或失败无兜底（requestFallback）；没有停止/取消（abort）入口。
4. **气泡滥用**：把表单、参数、确认都塞进聊天气泡；`variant` 四种混用无规则；短内容用 23px round 大圆角；卡片套气泡；`autoScroll` 不给定高度导致不滚动或撑破布局；只有图标没有文字标签；删除无二次确认、删除后无平滑移除；复制/重新生成无状态反馈、多版本无切换对比。
5. **角色过度**：不需要情感连接的工业工具硬做拟人化人格、情绪化话术或表情符号；角色前后不一致（语言风格、视觉、行为模式漂移）。
6. **可访问性缺席**：动态内容无播报、自动滚动抢焦点、仅 hover 触发面板、无键盘可达的提示项、无视 reduced-motion。

## 9. 工程代价（零依赖原生可借鉴性）

- **体量**（npm 2.10.0 解包）：`@ant-design/x` **19.86 MB**、13 个运行时依赖（含 `mermaid`、`react-syntax-highlighter`、`@ant-design/icons`、`@rc-component/motion`、`lodash.throttle`）；`@ant-design/x-markdown` **6.22 MB**（`marked`、`dompurify`、`katex`、`html-react-parser`）；`@ant-design/x-sdk` **3.30 MB**（仅 `@rc-component/util`）；`@ant-design/x-card` 0.32 MB；再叠加 antd 6（52.26 MB / 47 依赖）与 React 18+。整族约占 80 MB 解包体积。
- **升级代价**：2.0 是一次大拆包——运行时 API 迁移（useXAgent 删除、useXChat 重构）、Bubble.List 必须显式高度、Sender 删除 focus 边框与 `actions`、ThoughtChain 视觉重做。重 UI 依赖的 AI 组件层迭代快、破坏面大；零依赖实现反而没有这类迁移债。
- **零依赖可移植（方法论与常量）**：RICH / Hybrid UI 决策矩阵；四阶段资产映射；`MessageStatus` 六态与 placeholder/fallback/abort；槽位模型（六类槽 + `formatResult`）；错误恢复（两次失败即停、给选项/示例、系统错误五步）；ThoughtChain 的步骤状态/折叠/线条语义；打字机与流式参数（100ms/6 字符、24–3000cps、120 字符上限、200ms 淡入、`▋` 尾标、增量分段、未闭合语法两种策略）；「快响应直接出全文」；折叠与引用默认收起；A2UI 的「受限组件目录 + 声明式消息 + 数据绑定」思想。
- **不可移植**：React/antd 6、X SDK 的 SSE / Chat Provider、mermaid / 语法高亮、x-markdown 渲染器、x-card 运行时、XProvider。顺码离线、无模型、零依赖——X 只能作为**交互语法与状态机**来源。
- **对顺码的结论**：不引入任何 X 包；若未来增加「本地规则助手/批量任务向导」，用原生 `<dialog>` + 既有设计令牌实现「指令栏（槽位）+ 状态机 + 步骤条 + 动作条」，体积为 0，行为语义对齐 RICH 即可。

| X 机制 | 顺码零依赖落点 |
| --- | --- |
| Hybrid UI 决策矩阵 | 3.0 功能准入清单：AI/智能只允许行内快捷指令，不做独立聊天页 |
| 四阶段资产 | 首次引导卡、批处理向导、错误恢复模板（不进入单件扫码循环） |
| `MessageStatus` 六态 | 任务/条目状态机（`data-state` 属性 + CSS），完成回调 exactly-once |
| 槽位模型 + `formatResult` | 原生 `<dialog>` 表单：槽位 JSON → 规范字符串 → 校验 |
| ThoughtChain | 批处理步骤条（已有 `<progress>` + 步骤列表，≤4 步） |
| Actions | 结果卡动作条（48px 按钮、danger + 二次确认、复制态切换） |
| 流式参数 | 只用于真实异步日志：`▋` 尾标、200ms 淡入、reduced-motion 即时切换 |

## 10. 审美取向与辨识度

- **X 的视觉**：圆润气泡（默认 12px，round 23px）、`colorFillContent` 浅灰填充或 1px 细描边、`boxShadowTertiary` 轻投影、大留白、14/22 正文、0.8s 闪烁的 `|` 光标、100ms 一次放 6 字的打字节奏、思考中的 1s 渐变扫光、24px 欢迎标题、8px 提示卡、12px 圆角 Sender 盒子 + 无边线输入 + 32px 圆形发送钮、少量 `#1677ff` 蓝。整体是「冷静、友好、轻微的助手风」。
- **辨识度**：它看起来像「更圆、更松的 antd」——与 antd 共用色板与字号，差异化主要靠气泡形状、圆角 ×2、留白与流式微动效；因此既容易被认出，也容易落入「AI 聊天套壳」的同质化。2.0 的 ThoughtChain 升级与 A2UI 卡片，显示官方自己也在把审美重心从「聊天气泡」移向「任务过程 + 结构化卡片」。
- **角色审美**：角色设计强调「真实一致、流畅自然、有人情味」——外貌、语言、行为一致，情感化只用于需要情感连接的场景。对顺码，合适的「角色」是**克制的仪器人格**：短句、动词开头、给事实与下一步，不卖萌、不道歉循环、不模仿人类情绪。
- **对顺码的取法**：借「状态优先的冷静感」与「结构化卡片承载结果」，不借气泡、圆角翻倍、留白、打字机表演；顺码的美感应是「准线」的仪器感与高密度，而非聊天产品的松弛。

## 11. 对顺码的可借鉴清单 Top 8

**1. Hybrid UI 决策矩阵**
- 取值：意图清晰度 × 行为类型 → Do 为主（内嵌式）/ Do+Chat（助手式）/ Chat 为主（独立式）；Do 为主时 AI 只做 Quick Bar、固定指令、内嵌生成（50+ 产品抽象）。
- 用法：任何「AI/智能」需求先过矩阵：扫码、逐件确认这类意图清晰、以做为主的场景保持 Do 为唯一主路径；智能只出现在批量异常、模糊查询等边缘入口，以行内快捷指令出现。
- 风险：把矩阵当「必须加 AI」的理由；没有可靠模型时硬上助手只会增加误触。顺码宁可只借「Do 优先」这一结论。

**2. 四阶段资产模型（Awaken → Express → Confirm → Feedback）**
- 取值：每阶段有明确设计目标与资产：欢迎&提示 / 输入&发送 / 过程&思考链 / 结果展示&应用&会话管理。
- 用法：映射顺码长流程（首次打开的任务引导 = 唤醒；扫码/手动输入 = 表达；批量配码进度 = 确认；结果动作条 = 反馈）；单件 2 秒扫码循环不套四阶段，只用于首次引导、批处理、异常恢复。
- 风险：给 2 秒的重复操作加欢迎卡/过程卡会直接拖慢节拍；四阶段应是「流程模板」而非每屏装饰。

**3. 消息/任务状态机 + 占位与兜底**
- 取值：`MessageStatus = local / loading / updating / success / error / abort`；`requestPlaceholder`（等待占位）、`requestFallback`（失败兜底）、`abort`（取消，保留已生成内容）、`onReload`（重生成）；`streaming` 标志保证 `onTypingComplete` 只触发一次。
- 用法：把顺码的异步校验/配码任务建模成同一六态：提交即 `loading` 并显示稳定占位（如「校验中」+ 已等待时长），失败给 `error` + 原因 + 可重试，取消走 `abort` 且保留已扫结果；完成回调做 exactly-once（以状态转换而非「内容放完」为触发）。
- 风险：顺码已有更细的扫码业务态，别改名硬套；`updating` 语义模糊，建议只保留 pending/ok/error/abort 四态映射。

**4. 结构化槽位输入 + `formatResult`**
- 取值：`slotConfig` 六类槽 `text / input / select / tag / content / custom`；`formatResult` 规范化输出；`skill` 可关闭技能片；`submitType enter|shiftEnter`；`autoSize` 默认 maxRows 8。
- 用法：用于「配码 / 批量筛选 / 异常登记」等低频配置：如料号槽 + 数量输入槽 + 库位选择槽 + 自定义槽，提交时 `formatResult` 生成规范字符串并校验；把自由输入变成可验证结构，减少手误。
- 风险：槽位输入比扫码多几次点按，绝不能进主扫码路径；`slotConfig` 模式下 `value/defaultValue` 失效、状态全在槽位数组里，原生实现要自己做序列化与焦点管理。

**5. 错误恢复协议**
- 取值：两次尝试理解失败后主动结束并承认边界；给选项、示例、预测需求；系统错误五步：明确错误信息 → 解释原因 → 给解决步骤 → 引导求助 → 记录分析；不重复道歉、不过度承诺。
- 用法：扫码错误的确定性阶梯：第 1 次失败原地重扫并高亮原因；第 2 次失败直接给「手动输入 / 换码 / 报修」三个出口；错误码稳定、文案一句说清；进入本机错误摘要（已有最近 30 条）作为「记录」。
- 风险：工业错误更依赖错误码与位置，不靠话术；「两次」是上限不是目标，能用一次解决就不要第二次。

**6. 过程透明：ThoughtChain 步骤语义**
- 取值：节点 `status: loading|success|error|abort`；`collapsible` 默认 false；`line: solid|dashed|dotted|false`；`destroyOnHidden` 默认 true；语义槽 `root/item/itemIcon/itemHeader/itemContent/itemFooter`；规则：短任务只显示当前状态，长任务才展开完整步骤与细节（可展开/收起）。
- 用法：多步批处理（解析照片 → 匹配 BOM → 生成码 → 校验）显示 4 步状态与耗时，已完成的步骤收成一行，失败节点用 error + 原因 + 重试；单件扫码不出现步骤链。
- 风险：步骤展示会让长任务显得更慢；步骤数 ≤4，且只展示对外可验证的阶段，不暴露内部实现。

**7. 动作条语义：Actions（含危险与确认）**
- 取值：`Actions.Copy` 点击后图标切换为完成态；`Actions.Feedback` value `like|dislike|default`；`Actions.Item/Audio` status `loading|error|running|default`；删除用警示色 + 二次确认 + 平滑移除；重新生成支持多版本切换。
- 用法：结果卡固定动作「复制码 / 重打 / 撤销（danger + 二次确认）/ 重扫」，图标 + 文案，48px 命中；复制后只变图标与短暂文字，不弹全局提示遮挡下一次扫码；`running/error/default` 三态用于重打/导出等异步动作。
- 风险：点赞/点踩在车间是噪音，删掉；32px 按钮必须放大到 44–48；「撤销」的二次确认要与扫码节拍兼容（确认层不得抢焦点导致扫空）。

**8. 流式呈现参数（只取「真实进度」部分）**
- 取值：Bubble typing = 100ms/步、6 字符/步、`fade-in` 默认、光标 `|` 0.8s；x-markdown 淡入 200ms ease-in-out、typewriter 24–3000 cps、句长上限 120、尾标 `▋`、增量按标题切段、未闭合语法 `placeholder|complete`、`engine: highlight` 不改 DOM；快响应直接出全文。
- 用法：仅用于真实异步输出——批量日志、长校验结果、导出进度：尾部 `▋` 表示仍在写，行插入用 200ms 淡入；用「已处理 n/total + 已耗时」代替假打字；长日志若 WebView 支持 CSS Custom Highlight API 可用 highlight 引擎，否则退回整块淡入。
- 风险：假流式会浪费毫秒级工具的时间并损伤信任；扫描结果必须即时整块出现；所有动态文案都要配合 aria-live，且 reduced-motion 时全部退化为即时切换。

## 2030–2040 演进预判

1. **自由聊天退居边缘，「指令栏 + 结构化槽位」成为企业 AI 界面的主流形态（Do 为主）**。依据：RICH 明确「意图清晰时简单点击更快」；X 2.0 把 Sender 做成 `slotConfig` 六类词槽 + `skill`，把 ThoughtChain 重做为任务步骤；x-card 用声明式卡片承载交互。到 2030，企业界面以「行内快捷指令 + 表单化槽位 + 结果卡」为主，对话只用于探索/模糊查询；「聊天页」不再是 AI 的默认门面。顺码 3.0 应把任何智能能力收进行内指令，不做独立聊天页。
2. **生成式 UI 进入「受限组件目录 + 数据绑定」时代，设计系统变成 Agent 的 UI 权限系统**。依据：x-card 基于 A2UI（v0.8 → v0.9 显式 `createSurface/updateComponents/updateDataModel/deleteSurface`），只允许预定义 Catalog、无代码执行、流式 JSON、跨端原生组件；其文档直接把「AI 生成 HTML」列为不安全/难维护的对照。到 2030–2035，设计令牌不仅要给人读，还要给模型读「允许值域」（色板、字号、最小目标、对比下限）；UI 生成物需通过令牌与目录校验才能渲染。顺码可把 8 套色板、48px 目标、组件矩阵写成机读 manifest，为未来「本地规则助手」预留约束层。
3. **过程与状态成为一等协议：Agent 活动流可流式、可回放、可审计**。依据：X SDK 的 `MessageStatus` 六态、`requestPlaceholder/Fallback`、`abort`、`onReload`；ThoughtChain 节点 `loading/success/error/abort` + `collapsible`；x-markdown 用 `hasNextChunk/incremental/incompleteMarkdown` 表达「还没写完」。到 2035，任务状态、阶段耗时、失败原因会像日志一样标准化（事件 ID、序号、终态），界面只是事件流的投影；审计与回放比「最终答案」更重要。顺码的离线事件日志 + 本机错误摘要正可沿此演进为「可重放的任务事件流」。
4. **流式呈现从「打字机表演」转向「结构增量 + 无障碍静默」**。依据：x-markdown 已支持按标题切段的增量重解析、`incompleteMarkdown` 占位/完整两种策略、`engine: highlight` 用 CSS Custom Highlight API 不改 DOM；规范明确「响应快时直接展示完整内容」；同时 X 2.10 在流式可访问性上仍是空白（无 aria-live/aria-busy），说明这是下一个补课点。到 2030–2040，流式 UI 将以语义补丁（structured patches）与静默增量为主，打字机和闪烁光标退化为可选皮肤；读屏播报与 reduced-motion 成为协议级要求。
5. **角色与信任工程化：从「拟人化」转向「可预期、可追责、可退出」**。依据：RICH 的 Role 设计强调一致性/自然性/情感化，但会话与错误规范给出硬规则——两次失败即停、承认能力边界、提供替代方案、让用户直接退出、重大/不可逆操作二次确认；动作条把复制、反馈、重试、删除都做成显式状态。到 2030–2040，Agent 会有持久角色、记忆与责任边界，「信任」由能力披露、错误恢复、可撤销性与审计记录度量，而不是靠语气像人。顺码的「仪器人格」应保持短句、可预期、无情绪表演，并把每个自动动作做成可撤销、可追溯。

## Sources

- RICH 范式：<https://ant-design-x.antgroup.com/docs/spec/introduce-cn>、Role <https://ant-design-x.antgroup.com/docs/spec/role-design-cn>、Intention <https://ant-design-x.antgroup.com/docs/spec/intention-introduce-cn>、<https://ant-design-x.antgroup.com/docs/spec/define-intention-type-cn>、Conversation <https://ant-design-x.antgroup.com/docs/spec/conversation-design-cn>
- Hybrid UI 与四阶段：<https://ant-design-x.antgroup.com/docs/spec/hybrid-ui-design-cn>、<https://ant-design-x.antgroup.com/docs/spec/wake-up-welcome-message-cn>、<https://ant-design-x.antgroup.com/docs/spec/expression-user-input-cn>、<https://ant-design-x.antgroup.com/docs/spec/expression-user-send-cn>、<https://ant-design-x.antgroup.com/docs/spec/confirm-generation-process-cn>、<https://ant-design-x.antgroup.com/docs/spec/feedback-result-display-cn>、<https://ant-design-x.antgroup.com/docs/spec/feedback-result-application-cn>
- 会话规范：<https://ant-design-x.antgroup.com/docs/spec/start-cn>、<https://ant-design-x.antgroup.com/docs/spec/follow-up-cn>、<https://ant-design-x.antgroup.com/docs/spec/hint-cn>、<https://ant-design-x.antgroup.com/docs/spec/error-cn>、<https://ant-design-x.antgroup.com/docs/spec/end-cn>、<https://ant-design-x.antgroup.com/docs/spec/human-touch-cn>、<https://ant-design-x.antgroup.com/docs/spec/smooth-natural-cn>、<https://ant-design-x.antgroup.com/docs/spec/authentic-consistent-cn>
- 组件文档：<https://ant-design-x.antgroup.com/components/bubble-cn>、<https://ant-design-x.antgroup.com/components/sender-cn>、<https://ant-design-x.antgroup.com/components/conversations-cn>、<https://ant-design-x.antgroup.com/components/thought-chain-cn>、<https://ant-design-x.antgroup.com/components/prompts-cn>、<https://ant-design-x.antgroup.com/components/welcome-cn>、<https://ant-design-x.antgroup.com/components/suggestion-cn>、<https://ant-design-x.antgroup.com/components/attachments-cn>、<https://ant-design-x.antgroup.com/components/actions-cn>、<https://ant-design-x.antgroup.com/components/x-provider-cn>
- X SDK / 流式 Markdown / 卡片：<https://ant-design-x.antgroup.com/x-sdks/introduce-cn>、<https://ant-design-x.antgroup.com/x-sdks/use-x-chat-cn>、<https://ant-design-x.antgroup.com/x-markdowns/introduce-cn>、<https://ant-design-x.antgroup.com/x-markdowns/streaming-cn>、<https://ant-design-x.antgroup.com/x-cards/introduce-cn>
- 迁移与版本：<https://ant-design-x.antgroup.com/docs/react/migration-v2-cn>、<https://github.com/ant-design/x/releases/tag/2.0.0>、<https://github.com/ant-design/x/blob/master/CHANGELOG.zh-CN.md>（1.0.0 = 2024-11-22，2.0.0 = 2025-11-22，2.10.0 = 2026-10-29）
- 源码：<https://github.com/ant-design/x/blob/master/packages/x/components/theme/themes/seed.ts>、<https://github.com/ant-design/x/blob/master/packages/x/components/bubble/style/index.ts>、<https://github.com/ant-design/x/blob/master/packages/x/components/bubble/style/bubble.ts>、<https://github.com/ant-design/x/blob/master/packages/x/components/bubble/style/content.ts>、<https://github.com/ant-design/x/blob/master/packages/x/components/sender/style/index.ts>、<https://github.com/ant-design/x/blob/master/packages/x/components/conversations/style/index.ts>、<https://github.com/ant-design/x/blob/master/packages/x/components/thought-chain/style/index.ts>、<https://github.com/ant-design/x/blob/master/packages/x/components/attachments/style/index.ts>、<https://github.com/ant-design/x/blob/master/packages/x/components/style/motion/blink.ts>
- 协议：A2UI 数据流 <https://a2ui.org/concepts/data-flow/>
- npm 包（体量/依赖/版本）：<https://www.npmjs.com/package/@ant-design/x>、<https://www.npmjs.com/package/@ant-design/x-markdown>、<https://www.npmjs.com/package/@ant-design/x-sdk>（2.10.0：19.86 MB / 6.22 MB / 3.30 MB 解包）
