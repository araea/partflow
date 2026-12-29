# 排版与仪器感 heritage：瑞士国际主义 / Braun / Teenage Engineering / MUJI / Tufte / IBM

> 档案 06/08 · 调研日期 2026-12-29 · 支柱：网格、字阶、少而精、数据墨水比、刻度与标尺的「仪器感」
> 方法：原始著作与官方页面优先；MUJI/原研哉、Vignelli 等无公开数字的条目标「据已知资料」；设计系统值引自 Carbon / IBM Design Language。

## 0. 结论：可迁移的五条母题

| 母题 | 来源 | 一句话 | 顺码 3.0 落点 |
| --- | --- | --- | --- |
| 网格先于装饰 | 瑞士国际主义、Müller-Brockmann、Carbon 2x | 版面由列/行/基线决定，装饰是最后一步且可以被删 | 4px 原子 / 8px 主节律 / 12 列（平板）/ 基线对齐 |
| 少而精（Weniger, aber besser） | Rams / Braun、MUJI | 每多一个元素都要证明自己；颜色、字重、线条都是稀缺资源 | 每屏一个主操作；一个强调色；≤3 视觉层级 |
| 功能可见（Affordance）与物理映射 | Braun 的旋钮/刻度、TE 的 1:1 屏幕映射 | 界面像仪表盘：屏幕上的量与实体/数据的量一一对应 | 进度条=真实计数；参数条 1:1 对应四个槽位；数字等宽 |
| 数据墨水比 | Tufte | 删掉不承载数据的墨：网格线、3D、阴影、装饰框 | 无 3D/阴影/渐变；直接标注；sparkline；小倍数 |
| 刻度与索引 | Braun 刻度、IBM 2x Grid、NASA 手册 | 标尺、编号、单位、坐标让「位置」可被说出来 | 序号网格 A1…；`cursor/total`；单位 12px；等宽数字 |

## 1. 瑞士国际主义排版（Swiss / International Typographic Style）

### 1.1 原则与数字

| 原则 | 事实/机制 | 数字/例子 | 对数字界面的转写 |
| --- | --- | --- | --- |
| 网格 | Müller-Brockmann《Grid Systems in Graphic Design》（1981）：把平面分为栏与行，栏间用 1–2 行文字的 gutter；每格高度 = 固定行数；尺寸用 point/cicero 标注 | 常见 8/12/16 栏；栏距 1–2 行文字；基线对齐 | CSS 12 列（≥672px）；`gap` 用 8/12px；所有行高落在 4px 基线 |
| 无衬线 | Akzidenz-Grotesk（1898）→ Helvetica（1957）、Univers（1957） | 中性、无装饰、字面大 | 系统无衬线（Roboto/Noto Sans CJK）；不引入网络字体 |
| 左对齐 / 右不齐 | 正文齐左、右边自然参差（ragged right），获得均匀字距 | 避免两端对齐造成的「河流」 | `text-align: start`；禁止 `justify` |
| 字号对比而非字重对比 | 层级靠大小（大/小、粗/细），不是靠多字重 | 瑞士海报常用极大无衬线标题 + 极小信息文字 | 顺码：页标题 24 / 正文 15 / 说明 12；字重仅 400/500/600/700 四档且不混用 |
| 留白与非对称平衡 | 留白是结构，不是剩余；常用偏左/偏上的非对称构图 | 8 栏中内容占 5–8 栏 | 内容最大宽 900px，正文行长 ≤40 汉字 |
| 客观影像 | 摄影为客观记录，不做装饰拼贴 | — | 空状态不用装饰插图；用图标 + 文字 |
| 网格是工具不是保证 | 「The grid system is an aid, not a guarantee」 | — | 允许为光学修正破坏网格（1–2px）但记录原因 |
| 历史坐标 | Neue Grafik（1958–65）；苏黎世/巴塞尔学派（Ruder《Typographie》1967；Hofmann） | — | 参考其「系统化 + 客观」而非复古风格 |

### 1.2 可直接落地的网格规格

| 项 | 手机（<672px） | 平板/桌面（≥672px） | 说明 |
| --- | --- | --- | --- |
| 列数 | 4 | 12 | 手机 4 列足够：图标/内容/数字/留白 |
| 边距 | 16px | 32px | 与 2.0 一致 |
| 栏距 | 12px | 12–16px | — |
| 垂直节律 | 8px 主 / 4px 次 | 同 | 字体行高取 4 的倍数（15/1.55≈23→24） |
| 内容最大宽 | 全宽 − 32px | 900px | 2.0 已有 |
| 基线 | 4px | 4px | 所有图标、按钮、数字垂直居中到 4px 网格 |

## 2. Dieter Rams / Braun

### 2.1 十原则与 Braun 的机制

| Rams 十原则（1970s 提出，1985 ICSID 宣讲） | Braun 的产品机制 | 对数字界面的含义 |
| --- | --- | --- |
| 好设计是创新的 | SK4「白雪公主之棺」（1956，与 Gugelot）透明盖 + 规整机身 | 结构性创新可被看见；不靠装饰 |
| 好设计让产品有用 | 控制区的功能排序、旋钮/按钮尺寸与颜色编码 | 按使用频率排布控件；主操作最大 |
| 好设计是美的 | 直线、矩形、中性色、无饰面 | 干净的灰阶 + 单一强调色 |
| 好设计让产品可理解 | 旋钮、刻度、按键位置自解释 | 界面自描述；不用解释才懂 |
| 好设计是不引人注目的 | 中性、克制、不抢戏 | chrome 降调；内容优先 |
| 好设计是诚实的 | 不假装是别的材料/功能 | 不用假阴影、假 3D、假玻璃 |
| 好设计是耐用的 | 长期主义、避免时尚 | 令牌长期稳定，组件少而稳 |
| 好设计是细节到最后一处的 | 如 ET33 计算器、T3 收音机、T1000、ABW 21 挂钟的刻度 | 对齐、单位、小数位、单位空格 |
| 好设计是环保的 | 少材料、可维修 | 零依赖、离线、低耗电 |
| 好设计是尽可能少的设计 | 「Less, but better」；「秩序与启蒙」（Ordnung und Aufklärung） | 删除优先于新增；减法评审 |

- **控制区（la zone des réglages）**：旋钮、按键、刻度分区明确，功能序列从左到右/从上到下；颜色只出现在少数关键控制点。
- **刻度感**：ABW 21 的钟面用刻度而非数字占满；ET33 按键区用统一网格。
- 注：Rams 十原则的 1985 演讲与「Less, but better」为公开常识（据已知资料 + Vitsøe 官网）；Braun 具体产品编号以 1956–1970 年代为准。

## 3. Teenage Engineering

| 机制 | 事实 | 转写 |
| --- | --- | --- |
| 设计=工程，一个大脑 | 所有决策来自「一个大脑」（Jesper Kouthoofd）；产品从工程师想做的「工程师之梦」出发，不做市场调研 | 顺码设计系统由一个 `spec.json` 出发生成，单一事实源 |
| 德国系统 + 意大利情绪 | 规则、工程逻辑 + 雕塑感、情绪 | 规则（网格/令牌）+ 一个「有情绪」的细节（等宽数字、刻度） |
| 有限色板 + 语义色 | 固定 RAL 色板；形状与颜色有固定含义；颜色只出现在点（旋钮、LED、屏幕图形） | 强调色只做点（状态点、进度、当前行），不做大面积底 |
| 全小写文字 | 「更民主」；产品名 = 大写 + en dash + 数字 + 小写词（`OP–1 field`、`EP–133 K.O. II`、`TX–6 field mixer`） | 顺码不学全小写（中文）；学「命名格式严格」：`PF–3.0` 式编号 |
| 字体系统 | 网页/印刷只用 Univers Thin(100) 与 Light(300)；靠**大号细字 vs 小号细字**做层级，永不加粗 | 顺码：标题 500–600、正文 400，不用 700 以上；靠字号对比 |
| 屏幕字体 | 屏幕内只用等宽（「TechnoType」），配刻度线与彩色矢量图形 | 屏幕里的数据（料号/数量/时间）只用等宽 + `tabular-nums` |
| 1:1 映射 | 屏幕底部固定四格彩色参数条，与四个彩色旋钮一一对应；每个键都有数字或小图形 | 顺码：底部 dock 四页等宽，每页图标 + 当前页指示；「已扫/剩余」与真实计数 1:1 |
| 屏幕=物理逻辑 | OP-1 屏幕画虚拟开盘机（两个卷盘 + 红色播放头）；菜单栅格与机身网格一致 | 界面隐喻服务于任务：扫码页画「队列卡片」，不用通用列表 |
| 硬件细节 | OP-1 field：300×120×20mm、590g、阳极铝、四色编码旋钮（蓝/赭/灰/橙）、2.4GHz 天线是 D/E 键之间一条白线 | 「细节即功能」：把不可见状态（离线/信号）画成一条可见的线 |

## 4. MUJI（无印良品）

| 概念 | 内容 | 对顺码 |
| --- | --- | --- |
| 「无印」= 无品牌优质 | 去掉品牌溢价与装饰，以材料、工序与价格说话 | 不做品牌色大面积铺陈；界面为任务服务 |
| 原研哉「空」（Emptiness） | 不是「简约」而是「留白容纳意义」；《Designing Design》（2007）、《Ex-formation》 | 留白是功能：给当前件与主操作留空间 |
| 深泽直人「Super Normal」 | 不追求新奇，追求「本来就该这样」 | 不做新奇交互；用用户已有的心智模型（扫码、清单、打勾） |
| 三原则（据已知资料） | 选材（select materials）、简化工序（streamline processes）、简化包装（simplify packaging） | 对应：选系统字体、删构建环节、减组件包装 |
| 色调 | 米白、原木、灰、低饱和；材质本色 | 顺码暖灰/纸色纸底（与 Linear 2026 转暖呼应），不冷蓝 |

## 5. Edward Tufte

| 概念 | 定义/公式 | 例子 | 对顺码 |
| --- | --- | --- | --- |
| 数据墨水比 | `data-ink ratio = data-ink / total ink`（等值于 1 − 可删墨比例）；目标「合理接近 1」 | 去掉网格、框、背景色 | 进度条只留必要刻度；表格无斑马纹 |
| Chartjunk | 与数据无关的图形垃圾：3D、阴影、渐变填充、重网格、装饰框、冗余图例 | 「Credibility vanishes in clouds of chartjunk」 | 禁 3D/阴影/渐变；图例直接标在线上 |
| 五原则 | ① 首要展示数据 ② 最大化数据墨水比 ③ 擦除非数据墨水 ④ 擦除冗余数据墨水 ⑤ 修订与编辑 | — | 每个像素问「它随数据变吗」 |
| 小倍数（Small Multiples） | 同一设计在视野内重复，各显示不同取值；「Compared to what?」 | 多序列对比优先小倍数而非蜘蛛网 | 多清单进度用小倍数卡片；同尺度 |
| Sparkline | 词句大小的数据图形，嵌在文字里 | 行内趋势 | 每行料号右侧可放 40×12px 的历史用量 sparkline |
| 图形完整性 / Lie Factor | 效应大小（图）/ 效应大小（数据）；目标 ≈1 | 不用多余维度、标准单位、完整标注 | 进度条必须从 0 起；不截断轴 |
| 最小有效差异 | The smallest effective difference：能区分就好，不要更强 | 灰做上下文、一个强调做焦点 | 非当前行降到 `--fg-muted`（仍 ≥4.5:1） |
| 微/宏观阅读 | 整体可宏观一眼看，局部可微观细读 | — | 序号网格：整体看进度，单格看状态 |
| 反方证据 | Junk Charts 等研究：简单数据上「装饰」可能同样准确、更易记、更受偏好 | 限定「在简单数据上」 | 只在空状态/完成页允许一点情绪化图形；工作区不许 |

## 6. IBM / 标尺刻度美学

| 项 | 事实 | 转写 |
| --- | --- | --- |
| Carbon 2x Grid | 8px 迷你单元，2px 精细增量；16 列；断点 sm 320（4 列）、md 672（8 列）、lg 1056（16 列）、xlg 1312、max 1584；桌面 gutter 32px、移动 16px | 顺码用 4/8px 与 12 列即可；断点 672/1056 |
| 间距 token | 2/4/8/12/16/24/32/40/48/64/80/96/160px | 与 2.0 `--space-*` 基本一致 |
| 字体 | IBM Plex Sans / Mono / Serif；`label-01` 14/1.29/600；`code-01` 12px；display 42px+ 用 300 细体 | 等宽字体只承担「数据/代码/编号」；display 可细 |
| 形态 | 按钮/输入/瓦片 0px 圆角；层叠灰 `$layer-01/02/03` 替代阴影；单一动作色 Blue 60 `#0f62fe` | 顺码保留 6/8/12px 圆角（更友好），但采纳「层叠灰替代阴影」「单一动作色」 |
| 动效 | productive 曲线 `cubic-bezier(0.2,0,0.38,0.9)` + 70/110/150/240/400/700ms；expressive 用于营销 | 2.0 已采纳 productive 90/150/240/280ms |
| 标尺/刻度的工业遗产 | IBM 的打孔卡、打字机、主机面板：网格、等宽数字、列对齐、刻度线 | 序号网格 + 列对齐 + 标尺线 |
| NASA Graphics Standards Manual（1975） | 坐标网格、刻度标记、编号（figure/plate）、技术标注 | 「图上坐标」：序号网格用 A1–D8；图片/截图带 fig 编号 |
| Vignelli Canon | 语义、网格、字体（Helvetica）、「the grid is a tool」 | 先语义后样式；不做无意义装饰 |

### 6.1 「刻度 / 标尺」母题的可视化配方

| 母题 | 做法 | CSS 要点 | 顺码用在哪 |
| --- | --- | --- | --- |
| 标尺线（ruler） | 顶部或侧边一条 1px 线 + 每 8/16px 一短刻度 | `repeating-linear-gradient(90deg, currentColor 0 1px, transparent 1px 8px)` | 清单进度条、序号网格顶部 |
| 坐标编号 | 列 A–D、行 1–8，单元格标 `B3` | 等宽 11–12px，右上角 | 跳转网格，定位「B3 件」 |
| 单位标签 | 数字后/下 12px 单位（件、箱、px） | 数字 `tabular-nums` 14px + 单位 12px muted | 数量、时长、进度 |
| 索引序号 | 每行左侧 `01`…`40` 等宽 | `counter` 生成，不参与读屏（`aria-hidden`） | 目录行、已扫列表 |
| 刻度进度 | 进度条 = 10 等分刻度 + 当前填充 | `repeating-linear-gradient` + `progress` | 扫描进度 |
| 面板式分组 | 1px 外框 + 顶部 8px 标签条（像设备铭牌） | 无圆角或 4px；标签 11px 大写 + 字距 0.06em | 当前件卡片、统计条 |
| 仪表带（MAI） | 灰带 = 正常范围，越限才变色 | 三角形/点标记 + `--normal-band` | 数量超限提示、进度异常 |
| 直接标注 | 不在图外放图例，线尾直接写字 | 线尾 12px 文本 + 颜色点 | sparkline/进度 |

## 7. 排版令牌建议（顺码 3.0）

| 令牌 | 字号 / 行高 | 字重 | 字距 | 用途 | 约束 |
| --- | --- | --- | --- | --- | --- |
| `--type-display` | 42 / 1.08 | 300–500 | −0.01em | 完成页大数字、唯一展示 | 每屏最多 1 次 |
| `--type-title` | 24 / 1.2 | 600 | −0.005em | 页标题 | 每页 1 个 `<h1>` |
| `--type-section` | 18 / 1.35 | 600 | 0 | 分区标题 | — |
| `--type-body` | 15 / 1.55 | 400 | 0 | 正文 | 行长 ≤40 汉字 |
| `--type-secondary` | 13 / 1.5 | 400–500 | 0 | 次级、标签 | 对比 ≥4.5:1 |
| `--type-caption` | 12 / 1.4 | 500 | +0.01em | 说明、单位、表头 | 不承载唯一信息 |
| `--type-micro` | 11 / 1.3 | 600 | +0.06em（大写） | 铭牌标签、坐标 | 仅英文/数字；中文不用大写技巧 |
| `--type-mono` | 13–14 / 1.45 | 400–600 | 0 | 料号、数量、日期、序号 | `font-variant-numeric: tabular-nums`；右对齐数字列 |

| 排版规则 | 数值/做法 |
| --- | --- |
| 每屏字号种类 | ≤3（含说明）；>3 用分组或次级页 |
| 对齐 | 一律左对齐（中文/英文）；数字列右对齐；仅空状态/完成页可居中 |
| 禁止 | 两端对齐、字距拉大模拟两端对齐、全大写中文、斜体强调（用字重或颜色）、下划线（除链接） |
| 等宽字体使用面 | 料号、位号、数量、时间、序号、坐标——「数据」；正文、标题绝不用等宽 |
| 色彩与字重 | 一个层级只用一种字重；强调用字重 600 或颜色，不同时用 |
| 基线 | 行高取 4px 倍数；图标与文本基线对齐；按钮文字垂直居中在 4px 网格 |
| 字距 | 大字号负字距（≥24px 时 −0.01em）；小号大写微标签正字距（+0.06em）；中文 0 |

## 8. 反模式

| 反模式 | 违背 | 替代 |
| --- | --- | --- |
| 用 4–5 种字重做层级 | 瑞士「字号对比」；Rams 少而精 | 两档字号 + 两档字重 |
| 居中长文本 | 瑞士左对齐 | 左对齐、行长 ≤40 汉字 |
| 装饰性网格线/斑马纹/3D 图表 | Tufte chartjunk | 去网格、直接标注、小倍数 |
| 大圆角 + 药丸 + 阴影堆叠 | Rams 诚实；IBM 层叠灰 | 6/8/12 圆角，tone 分层 |
| 品牌色大面积铺底 | TE 颜色只在点；Rams 克制 | 强调色只做点/线/当前态 |
| 等宽字体当正文 | TE 只在屏幕数据里用等宽 | 等宽只给数据 |
| 全大写中文/英文长句 | 可读性 | 仅 2–4 词微标签 |
| 空状态画装饰插画 | 瑞士客观性；Tufte 数据墨水 | 图标 + 一句话 + 主操作 |
| 网格被当教条（不修正光学） | Müller-Brockmann：「网格是辅助」 | 允许 1–2px 光学修正并注释 |

## 9. 对顺码可借鉴 Top 8

| # | 机制 | 顺码用法 | 风险 |
| --- | --- | --- | --- |
| 1 | 瑞士网格：4/8px 基线 + 12 列（平板）+ 左对齐 | 所有组件落 4px 网格；平板 12 列、手机 4 列；行高取 4 倍数；禁止两端对齐 | 网格僵化导致中文标点悬挂、数字列不齐 → 允许 1–2px 光学修正并注释 |
| 2 | Rams/Braun「功能可见 + 一个控制区」 | 每屏只有一个控制区（底部 dock + 主按钮）；主操作最大；图标自解释；不做假阴影/假玻璃 | 过度减法导致找不到功能 → 每页保留「更多」入口与快捷键 |
| 3 | TE 1:1 映射 + 屏幕=面板 | 进度条与真实 `cursor/total` 1:1；底部四页等宽与 dock 一一对应；屏幕底部四格条映射四个主操作 | 隐喻过强会让新用户困惑 → 隐喻只在数据区，导航保持通用 |
| 4 | TE 字体系统：屏幕数据只用等宽 + 刻度 + 单强调点 | 料号/数量/时间/序号一律等宽 + `tabular-nums`；强调色只在点/线/当前态 | 等宽中文缺字 → 中文用系统字，仅数字/拉丁用等宽 |
| 5 | Tufte 数据墨水比 + 小倍数 + sparkline | 去网格/斑马纹/3D；进度条从 0 起；清单卡片同尺度小倍数；行内 40×12 sparkline（可选） | 极简导致对比度/可扫描性下降（Junk Charts 反证）→ 以强光可读为底线 |
| 6 | Tufte「最小有效差异」 | 非当前行降 `--fg-muted`（≥4.5:1），当前行/异常行是唯一高对比焦点 | 降过头变 Linear 3.6:1 反例 → 审计脚本守门 |
| 7 | IBM/Carbon 2x Grid + 层叠灰 + 单一动作色 + NASA 坐标编号 | 断点 672/1056；tone 层叠替代阴影；唯一动作色；序号网格用 A1–D8 坐标 + 刻度标尺 | 0px 圆角在触屏显硬 → 顺码保留 6/8/12px；坐标对读屏要 `aria-hidden` + 文本替代 |
| 8 | MUJI「空」+ 原研哉留白 | 扫码页留白给当前件与大按钮；空状态只用文字 + 主操作；暖灰纸底（与 Linear 2026 暖灰呼应） | 留白降低同屏信息量 → 列表页仍保持 48px 行与高密度 |

## 10. Sources

- Müller-Brockmann · Grid Systems in Graphic Design（全文 OCR，archive.org）— https://archive.org/stream/GridSystemsInGraphicDesignJosefMullerBrockmann/Grid%20systems%20in%20graphic%20design%20-%20Josef%20Muller-Brockmann_djvu.txt
- We and the Color · Swiss Style Graphic Design — https://weandthecolor.com/swiss-style-graphic-design-has-shaped-every-screen-sign-and-brand-you-see-today/209229
- 艺术设计 · 国际主义视觉原则（七条）— https://artdesign.org.cn/article/view/id/63535
- Vitsøe · Dieter Rams: Ten principles for good design — https://www.vitsoe.com/us/about/good-design
- BCAF · 「少，但更好」Rams 中国首展（2026）— https://bcaf.org.cn/BCAF-49
- Süddeutsche Zeitung · Less and More（Braun 展评）— https://www.sueddeutsche.de/kultur/ausstellung-less-and-more-so-weiss-so-gut-1.949656
- 爱范儿 · Rams/Braun 回顾 — https://www.ifanr.com/801263
- Teenage Engineering · OP–1 产品页 — https://teenage.engineering/products/op-1
- Abduzeedo · Teenage Engineering Is a Masterclass in Product Design — https://abduzeedo.com/teenage-engineering-masterclass-product-design
- 艺术与设计 · Teenage Engineering 访谈（German+Italian、全小写、配色规则）— https://www.artdesign.org.cn/article/view/id/100146
- CDM · Teenage Engineering's OP-1 Instrument（屏幕即开盘机）— https://cdm.link/teenage-engineerings-op-1-instrument-hands-on-videos-why-its-different/
- komako-workshop/stringers · Teenage Engineering 设计规格（二手，Univers Thin/Light、等宽仅屏幕）— https://github.com/komako-workshop/stringers/blob/b15986ec3b17fd6ddfb86b3cffe04e9b63d9439d/design-md/teenage-engineering/DESIGN.md
- MUJI / 原研哉《Designing Design》（2007）、深泽直人「Super Normal」— 据已知资料（无单一 URL）
- IEEE Spectrum · Tufte-isms — https://ieeexplore.ieee.org/document/6139229
- Georgia Tech · Tufte's Design Principles（讲义）— https://faculty.cc.gatech.edu/~stasko/7450/11f/Notes/tufte.pdf
- NASA · Principles of Information Display for Visualization Practitioners（1994）— https://nas.nasa.gov/assets/nas/pdf/techreports/1994/nas-94-002.pdf
- IBM Carbon Design System — https://carbondesignsystem.com/
- IBM Carbon · 2x Grid — https://carbondesignsystem.com/elements/2x-grid/overview/
- IBM Design Language — https://www.ibm.com/design/language/
- IBM Plex — https://www.ibm.com/plex/
- NASA Graphics Standards Manual（1975）— https://standardsmanual.com/products/nasa-graphics-standards-manual
- Vignelli Center · The Vignelli Canon — https://www.rit.edu/vignellicenter/sites/rit.edu.vignellicenter/files/documents/The%20Vignelli%20Canon.pdf
- 说明：MUJI 三原则、原研哉「空」、Rams 十原则原文、TE 屏幕字体名「TechnoType」为二手/已知资料；IBM Carbon 具体断点与令牌值以官网为准（2026-12 可访问）。
