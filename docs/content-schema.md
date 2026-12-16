# 课程数据规范（Content Schema v1.0）

> 适用对象：Agent 1–8（课程编写）、Agent 9（前端解析）、Agent 10（审核）。
> 机器可读的模块索引见 `data/manifest.json`；全部合法课程 ID、顺序、层级与先修关系见 `docs/course-id-registry.md`。

## 1. 文件组织

每个模块一个独立 JSON 文件，路径见 manifest 的 `modules[].file`。UTF-8、无 BOM、2 空格缩进。模块文件顶层结构：

```json
{
  "schema_version": "1.0",
  "module_id": "inference-optimization",
  "courses": []
}
```

`courses` 数组按注册表顺序排列。课程 ID 全局唯一，来自注册表，不得增删改；跨课程引用只使用 ID。

## 2. 课程对象字段

| 字段 | 类型 | 必填 | 约束 |
|---|---|---|---|
| `id` | string | 是 | 注册表中的 kebab-case ID，全局唯一 |
| `title` | string | 是 | 与注册表一致的英文技术名 |
| `title_zh` | string | 是 | 与注册表一致的中文名 |
| `module_id` | string | 是 | 必须等于所在文件的 `module_id` |
| `tier` | `"flagship"` 或 `"standard"` | 是 | 与注册表一致；flagship 为深度示范课，standard 为完整标准课 |
| `difficulty` | `"beginner"` / `"intermediate"` / `"advanced"` | 是 | 与注册表一致 |
| `estimated_time` | number | 是 | 正整数（分钟），与注册表一致 |
| `prerequisites` | string[] | 是 | 与注册表完全一致（可含跨模块 ID） |
| `tags` | string[] | 是 | 2–5 个短标签，中英文均可，用于搜索与展示 |
| `summary` | string | 是 | 1–2 句课程摘要，约 60–120 字，说明学完能理解或做到什么 |
| `learning_objectives` | string[] | 是 | 3–5 条可检验的学习目标，以动词开头 |
| `sections` | Section[] | 是 | 必须恰好 11 节，`id` 顺序与下表一致 |
| `related_courses` | string[] | 是 | 3–5 个其他课程 ID，不含自身、不重复、必须存在于注册表；优先跨模块关联 |
| `references` | Reference[] | 是 | standard 2–4 条；flagship 4–6 条。真实可访问的论文、官方文档、权威书籍或工程资料，禁止编造 |

## 3. 固定章节（sections）

必须按以下顺序提供 11 节，`id` 与 `title` 原样使用；`content` 为 Markdown 字符串（见第 4 节）。不要求机械等长，但每节都要有实质内容并贴合本课主题。

| # | id | title | 教学意图 |
|---|---|---|---|
| 1 | `overview` | `Overview · 概念介绍` | 建立定义、边界与位置；给一个具体例子或数字 |
| 2 | `motivation` | `Motivation · 为什么需要` | 技术出现前的痛点、约束与失败模式；不要只写“因为很重要” |
| 3 | `principles` | `Core Principles · 核心原理` | 内部机制、关键推导或状态变化；公式必须解释每个符号与直觉 |
| 4 | `architecture` | `Architecture · 架构与流程` | 至少一个 `diagram` 流程图或结构图，并说明数据流、组件职责与时序 |
| 5 | `implementation` | `Implementation · 工程实现` | 至少一段可运行或可验证的代码（优先 Python/C++）；理论或行业主题可用可复现的计算、评估脚本或结构化决策流程。代码必须带关键注释与预期结果 |
| 6 | `applications` | `Practical Applications · 实际应用` | 2–3 个具体场景，说明如何配置或权衡，避免空泛 |
| 7 | `tradeoffs` | `Advantages & Limitations · 优缺点` | 明确优势、代价、适用边界与常见误用；用列表或表格 |
| 8 | `related` | `Related Concepts · 关联知识` | 关联 2–4 个概念并说明区别或联系；用课程链接语法引用已存在课程，不重复其正文 |
| 9 | `practice` | `Hands-on Practice · 动手实践` | 可执行练习：目标、步骤、预期观察、1–2 个思考题（含简短提示或自检要点）；不依赖付费 API |
| 10 | `interview` | `Interview Questions · 面试问题` | 3–4 个由浅入深的问题，每个附“考察点 + 回答要点”（用三级标题与段落组织） |
| 11 | `further-reading` | `Further Reading · 延伸阅读` | 阅读顺序建议与重点，对应 `references` 中的资料；不要只贴链接列表 |

### 3.1 深度标准

- **flagship（深度示范课）**：正文总量不少于约 2600 个中文字符（硬下限 2200）；核心章节（principles / architecture / implementation）有完整推导或工程细节；含至少 2 段代码或公式（其中至少 1 段代码或可执行伪代码）、至少 1 张 diagram、1 个带数字的定量例子；references 4–6 条。数学主题必须给出张量形状或复杂度推导；系统主题必须给出状态变化、资源账本或性能模型；Agent 或 RAG 主题必须给出可运行循环或流水线及失败模式。
- **standard（完整标准课）**：正文总量不少于约 1100 个中文字符（硬下限 900）；11 节全部有实质内容；至少 1 段代码或公式（`implementation` 中必须有可运行示例或可复现流程）；1 张 diagram；references 2–4 条。
- 禁止：跨课程复制粘贴同一段内容；用“待补充、略、TODO、此处省略、参考其他课程”等占位文字；为凑字数重复套话；把多个概念堆砌成名词解释。
- 与已有课程重叠时：只讲本课视角，并用 `[课程中文名](course:目标ID)` 指向负责该主题的课程。例如 KV Cache 的注意力公式只需指向 `attention-mechanism` 与 `kv-cache`，不重复推导完整 Attention。
- 前沿或未定论内容（如 AGI 定义、模型崩溃边界、新兴架构、test-time compute 的适用范围）必须显式标注“研究状态、证据边界、有争议”，不得把假设写成定论。
- 时点声明：涉及模型版本、价格、硬件规格等易变信息，优先给数量级、公式或可核对的公开资料，并提醒读者核对最新官方来源；不要编造精确价格或未核实型号。
- 数学公式：独立公式写在 `math` 围栏中，行内公式写在 `$...$` 中，内容都必须是合法 LaTeX（由本地 KaTeX 渲染，例如 `$x_i$` 与 `\operatorname{softmax}(x_i) = \exp(x_i) / \sum_j \exp(x_j)`），`math` 围栏里的说明性中文用 `\text{...}` 包裹；每个公式后必须逐符号解释并给直觉或数值例子。普通的代码标识符、路径与英文单词继续用反引号行内代码。
- 代码：Python 或 C++ 优先；代码块标明语言（`python`、`cpp`、`bash`、`text` 等）。示例应自包含，或使用标准库与明确标注的常见库，不依赖付费服务或不可获取的私有数据；示意伪代码需在代码块前注明。
- 引用：只使用真实存在、可访问的经典论文（优先 arXiv 摘要页或 DOI）、官方文档、官方博客、权威教材。不得虚构标题、作者、arXiv 编号、年份或 URL。无法确认的引用删除。优先稳定来源，不引用聚合或营销页面。

## 4. 正文 Markdown 子集（严格遵循）

渲染器仅支持以下语法；**禁止原始 HTML 标签**（会被转义）。允许 UTF-8 中文；公式中的数学符号统一写成 LaTeX 命令（如 `\theta`、`\sum`、`\sqrt`、`\le`、`\times`），不使用裸 Unicode 数学符号。

### 4.1 基础语法

- 段落：空行分隔。
- 小标题：以三个井号加空格开头（如 `### 问题一`）；不要使用一级、二级或四级标题。
- 粗体：`**文本**`；斜体：`*文本*`；行内代码：用反引号包裹（代码标识符、路径、命令等）；行内公式：用 `$...$` 包裹 LaTeX（示例：`$x_i$` 渲染为 KaTeX 行内公式）；`summary`、`learning_objectives`、`references[].note` 同样支持行内语法；展示型公式统一用 `math` 围栏写 LaTeX，不要使用 `$$...$$`。
- 无序列表：`- 项目`；有序列表：`1. 项目`；列表项可包含行内代码和粗体，不支持嵌套列表。
- 引用或提示：`> **研究状态：** ...`（每行一个大于号加空格，渲染为 callout 样式）。
- 表格：GFM 管道表格，表头下一行必须有分隔行（`|---|---|---|`）。单元格内不要放代码围栏或竖线字符。
- 链接：`[显示文字](https://example.com)`（外部链接，仅 https 或 http）；课程关联：`[显示文字](course:course-id)`，其中 `course-id` 必须在注册表中。
- **不要**使用图片语法、脚注、任务列表、HTML 实体或内联 HTML；LaTeX 只通过 `$...$`（行内公式）或 `math` 围栏（独立公式）使用，不要使用 `$$...$$` 块级语法。

### 4.2 代码、公式与图表围栏

代码围栏由三个反引号开始和结束，开头后紧跟语言标签（`python`、`cpp`、`bash`、`json`、`text` 等）：

```text
[三个反引号]python
# 代码；语言标签可为 python / cpp / bash / json / text 等
[三个反引号]
```

公式与流程图使用相同的三反引号围栏，语言标签分别为 `math` 与 `diagram`：

```math
\begin{aligned}
\text{KV}_{\text{bytes}} &= 2 \times L \times h_{\text{kv}} \times d_{\text{head}} \\
&\quad \times s \times B \times \text{bytes\_per\_elem}
\end{aligned}
```

```diagram
Request ──▶ Tokenize ──▶ Prefill (并行处理全部输入) ──▶ Decode 循环 ──▶ Stream tokens
```

- `math` 围栏的 LaTeX 由 KaTeX 渲染为独立公式卡片（不执行代码高亮）；每行尽量不超过 90 个字符，复杂推导拆成多个公式块并配文字解释。多行公式用 `aligned` 环境，**每行末尾必须写 `\\` 换行**，并在 `=` 处用 `&` 对齐；多字母下标写成 `T_{\text{prefill}}`，不要写 `T_prefill`（只有首字母会进下标）。
- `diagram` 围栏渲染为等宽流程图卡片；使用箭头 `──▶`、`│`、`▼`、`┌─┐` 等 Unicode 制表符；每行建议不超过 86 个显示列，避免截断。每个 `architecture` 必须有至少一个 diagram。
- 代码块内容中若需展示反引号，不要嵌套三个反引号；避免在代码中写 script 结束标签。

### 4.3 表格示例

```text
| 方案 | 显存节省 | 典型代价 |
|---|---|---|
| Weight-only INT4 | 约 4× 权重体积缩减 | 需校准与反量化开销 |
```

## 5. 引用对象（references）

```json
{
  "title": "Efficient Memory Management for Large Language Model Serving with PagedAttention",
  "url": "https://arxiv.org/abs/2309.06180",
  "kind": "paper",
  "note": "vLLM 的 PagedAttention 原始论文，重点读第 4 节内存管理与第 5 节调度。"
}
```

- `title`：真实标题，保留原文；`url`：真实可访问的 https 链接；`kind`：`paper`、`docs`、`book` 或 `engineering`；`note`：一句话说明读什么。
- 数量：standard 2–4 条，flagship 4–6 条；至少 1 条来自原始论文或官方文档。
- `further-reading` 章节应说明阅读顺序与关注点，与 references 对应。

## 6. 质量自检清单（课程 Agent 交付前必须执行）

- [ ] JSON 可被 `JSON.parse` 解析；顶层 `schema_version`、`module_id`、`courses` 正确。
- [ ] 课程数量、顺序、ID、标题、tier、difficulty、estimated_time、prerequisites 与注册表逐项一致。
- [ ] 每门课恰好 11 节，id 与 title 与第 3 节表格一致；无空章节。
- [ ] 每门课有 `diagram`，`implementation` 有可运行或可复现代码或流程；flagship 达到深度标准。
- [ ] 每门课有 `related_courses` 3–5 个、全部存在且与 `sections.related` 中 `course:` 链接一致；无自引用。
- [ ] 所有 `course:xxx` 链接的 ID 存在于注册表；无死链。
- [ ] references 数量、kind、URL 格式符合要求，人工核实无编造。
- [ ] 无原始 HTML、无占位词、无跨课程复制粘贴、无未标注研究状态的前沿断言。
- [ ] 自行编写临时校验脚本检查结构（临时文件放到系统临时目录，不要在交付目录留下临时文件）。
