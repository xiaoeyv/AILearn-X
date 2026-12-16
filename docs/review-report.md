# 独立技术审核报告

> 审核者：Agent 10 / Independent Reviewer（不参与编写与前端开发）
> 审核对象：`c:/Users/24910/Documents/code/AILearn-X/AILearn-X`（120 门课程 · 8 模块 · 37 flagship / 83 standard + 离线 SPA）
> 报告生成时间：2026-12-17 04:45（本地时间）；本报告中的"当前状态"均指该时刻磁盘上的文件。
> 说明：审核期间 `data/llm-fundamentals.json`（04:37:58）与 `data/ai-research.json`（04:32:44）曾被并发修订；所有未关闭 finding 均已在最新文件上复核。审核脚本全部放在系统临时目录，未改动课程数据、前端、脚本或其它 docs。
>
> **复审后状态（2026-12-17）**：主 Agent 已组织修订并回归，本人独立复审结果见 **§14**。本报告 §1–§13 保留为首次审核时点（2026-12-17 04:45）的证据记录，原文未删改；**最终结论、逐项状态与计数以 §14 与 §14.7 终检补记为准**（阻塞 0、主要 0、未关闭次要 0；N-01 已关闭，S-08/S-09 仍按已处置/后续迭代）。

---

## 1. 结论摘要

**结论：PASS WITH FIXES（有条件通过）** —— 知识体系、元数据、引用真实性、离线 SPA 的安全性/可用性整体质量高，未发现虚假引用、XSS、功能失效、占位或跨课程抄袭；但存在 **少量可复现的技术性错误（2 项阻塞 + 5 项主要）**，集中在个别旗舰课的数值例子/递推公式、两段 Python 示例代码以及离线 bundle 未随修订重建。修复并重建 bundle 后可通过。

| 严重级别 | 未关闭数量 | 说明 |
|---|---|---|
| **阻塞（必须修复）** | **2** | `attention-mechanism` softmax 数值例子错误；`docker` 示例代码一运行即 TypeError |
| **主要（应修复）** | **5** | online softmax 递推口径错误（paged-attention / flash-attention）；`sampling-and-decoding` top-p 结论与自给数字矛盾；`flash-attention` IO 数量级与单头设定矛盾；`triton` 缺 `import torch`；`data/bundle.js` 与 JSON 不同步 |
| **次要 / 建议** | **10** | 一处星号误触发斜体、搜索高亮破坏 HTML 实体、移动端关闭抽屉仍可聚焦、39 条 related_courses 校验警告、nccl include、行宽、注册表先修跨模块倒序等 |
| **已复核关闭** | **1** | `llm-fundamentals` 3 处表格单元格用半角竖线包围 V 记号导致截断——审核期间已被 Agent 1 修复为全角 `∣V∣`（但离线 bundle 仍为旧版，见 M-05） |

---

## 2. 审核范围、方法与覆盖率

### 2.1 全量（120/120 门课程）机器检查 —— 已做

1. **结构/元数据独立校验**：用自写脚本（独立解析 `docs/course-id-registry.md` 表格，不复用 `validate-content.mjs`）逐项比对 120 门课的 id/顺序/title/title_zh/module_id/tier/difficulty/estimated_time/prerequisites；tags 2–5、learning_objectives 3–5、summary 长度、related_courses 3–5/存在/去重/无自引用、references 数量（flagship 4–6、standard 2–4）、kind/URL/note、11 节 id 与 title 精确匹配、先修存在且无环。结果：**0 项硬性违规**（仅 4 条软警告，见 §11）。
2. **深度指标统计**：全部 120 门统计中文字符数、各节字数、围栏数量/语言、architecture 是否含 diagram、implementation 是否含代码/公式。
3. **真实渲染器静态渲染**：在 Node `vm` 中加载实际 `assets/js/util.js` + `assets/js/markdown.js`，用 `Academy.markdown.render()` 渲染全部 120 门课的 1320 节，统计产物并扫描残留 Markdown 标记（`**`、`](`、`###`、反引号、```|``` 行）、表格列数不一致（单元格被静默丢弃）。产物：1360 个标题、163 个代码块、221 个公式卡、120 个流程图卡、122 个表格、92 个 callout。
4. **代码抽取与实际执行**：抽取全部 504 个围栏（python 157、cpp 3、text 3、math 221、diagram 120）。Python 块逐段运行（Windows 11、Python 3.12.4、Node v23.9.0），并按"同课同节合并"再运行一次以覆盖跨块引用的示例；C++/text 块人工逐行审阅。
5. **重复扫描**：跨课程重复段落（归一化 ≥25 字）、跨课程重复代码块（归一化 ≥60 字符）、跨课程 44 字符中文滑动窗口；句级高频与模板引导语统计；同课程内部重复段落。
6. **引用全量核验**：497 条引用 → 261 个唯一 URL。
   - arXiv：165 个唯一编号经 `export.arxiv.org/api/query` 批量核验存在性与标题（归一化相似度 ≥0.85 判匹配）。
   - 非 arXiv 95 个 URL：`curl` 实测 HTTP 状态（跟随重定向）并抓取页面 `<title>` 与引用标题人工比对；5 个 403（ACM/OUP 反爬）改用 Crossref API 按 DOI 核验标题、期刊、年份。
7. **跨课程一致性抽查**：KV Cache 每 token 字节数/上下文总量在 `prefill-and-decode`、`kv-cache` 之间交叉核对；temperature softmax 数值在 `logits-and-softmax` 与 `sampling-and-decoding` 之间交叉核对。

### 2.2 前端专项 —— 已做（代码逐行 + 独立浏览器实测）

- **逐行阅读**：`index.html`、`assets/js/{util,data,store,markdown,search,router,views,app}.js` 全部；`assets/css/responsive.css` 全部；`scripts/{validate-content,build-bundle}.mjs` 全部；`scripts/e2e.mjs` 头部；CSS 用 grep 核查外部依赖/媒体查询/hidden 规则。
- **VM 单元实测**（真实 `markdown.js`/`search.js`）：原始 HTML、`javascript:` 链接、引号注入属性、围栏语言注入、`course:` 白名单、标题内 HTML、搜索关键词正则特殊字符、多词 AND、高亮转义。
- **独立浏览器实测**（playwright-core + 本机 Chrome，脚本与截图均在系统临时目录，未写入 `docs/`）：表格截断页面表现、斜体误匹配页面表现、笔记 XSS 与刷新回环、搜索框 XSS、404 路由 XSS、移动端 390px 关闭抽屉可聚焦性、manifest+bundle 双失败 → fatal 视图 → 点击"重新加载"恢复。
- **bundle 同步性**：在 `vm` 中求值 `data/bundle.js`，与 8 个 JSON 深比较。
- 未重新运行 `scripts/e2e.mjs`（它会覆盖主 Agent 所有的 `docs/e2e-report.json` 与 `docs/screenshots/`）；已阅读主 Agent 的 `docs/e2e-report.json`：29/29 通过。

### 2.3 人工深度阅读（技术准确性）—— 抽样，覆盖有限

| 范围 | 课程 | 读取章节 |
|---|---|---|
| 模块 01（旗舰） | `attention-mechanism`、`self-attention`、`transformer-architecture`、`sampling-and-decoding` | overview（采样课）/ principles 全文 / implementation 全文（前三门） |
| 模块 01（标准） | `tokenization`、`positional-encoding`、`logits-and-softmax` | principles 全文 |
| 模块 02（旗舰） | `prefill-and-decode`、`kv-cache`、`paged-attention`、`continuous-batching`、`flash-attention` | overview/principles 全文（后三门仅 principles） |
| 模块 05（旗舰） | `ppo`、`dpo` | principles 全文 |
| 模块 06（标准） | `docker`、`triton` | implementation 全文（因代码运行失败而追查） |

**未做**：模块 03（Agent）、04（RAG）、06–08 其余课程及模块 05 其余课程的**逐字人工技术审读**；这些课程只经过 §2.1 的机器检查、代码执行、引用核验与抽样段落阅读，不能排除仍存在语义层面的技术错误（见 §12 审核局限）。不虚构"全部已人工核对"。

---

## 3. 阻塞问题（必须修复）

### B-01 ｜ 旗舰课 `attention-mechanism` 的 softmax 数值例子算错

- **位置**：`data/llm-fundamentals.json` › 课程 `attention-mechanism` › `principles`（第 3 节）
- **证据（原文）**：

  > 在一组分数 {0, 1.5, 3.0} 上，softmax 约为 {0.081, 0.362, 0.557}，三者都有非零梯度；若不缩放变成 {0, 96, 192}，softmax 几乎退化为 one-hot。

- **复现**：`softmax([0, 1.5, 3.0]) = [0.0391, 0.1753, 0.7856]`（e^0=1、e^1.5=4.4817、e^3=20.0855，和为 25.567）。原文三个数均对不上；{0.081, 0.362, 0.557} 不是这组 logits 的 softmax（也不是任何折半温度的结果：{0, 0.75, 1.5} 得 [0.132, 0.279, 0.590]）。
- **影响**：旗舰课核心章节的定量例子错误，且该例正用于说明"缩放防止 softmax 饱和"的关键论点；细心的学习者按计算器一算即与正文矛盾，损害课程可信度。后一句"不缩放变成 {0, 96, 192}，几乎退化为 one-hot"本身正确（softmax≈[0,0,1]），12.3/√64=1.5375 也正确，仅第一组数值需替换。
- **修复建议**：改为 `softmax 约为 {0.039, 0.175, 0.786}`（可保留"三者都有非零梯度"）；如希望分布更平缓以形成对比，可改成 `{0, 0.75, 1.5}` 并配 `{0.132, 0.279, 0.590}`。
- **责任 Agent**：Agent 1（LLM Fundamentals）。
- **确定性**：确定（numpy 复核）。

### B-02 ｜ `docker` 的"可复现分层体积账本"代码必然抛出 TypeError，与紧邻的"预期输出"矛盾

- **位置**：`data/infrastructure.json` › 课程 `docker` › `implementation`（第 5 节）第 2 个 Python 块
- **证据（原文代码）**：

  ```python
  def image_size(layers):
      # 内容寻址：相同内容的层只算一次
      return sum(dict.fromkeys(layers).values())
  ...
  layers = [('base', 2048), ('deps', 500), ('code', 20)]
  sizes = dict(layers)
  print('unique_MB =', image_size(sizes), 'dup_MB =', sum(sizes.values()))
  ```

  正文紧接："预期输出：`image_MB = 2568`、`unique_MB = 2568`、`dup_MB = 2568`、`4 containers MB = 2968`。"
- **复现**（Python 3.12.4 实际运行）：`TypeError: unsupported operand type(s) for +: 'int' and 'NoneType'`，报错行 `return sum(dict.fromkeys(layers).values())`。`dict.fromkeys(iterable)` 生成的值恒为 `None`，因此该函数对任何输入都不可能返回数字，与"预期输出"直接冲突。
- **影响**：课程声称"可复现"的示例无法运行，且给出的预期输出是编造的/未经验证的；属于明确技术错误。
- **修复建议**：明确"层名/摘要 → 大小"的字典口径并让两函数一致，例如：
  ```python
  def image_size(layers):          # layers: 已去重的 {digest: size_MB}
      return sum(layers.values())
  def disk_usage(base_layers, containers, writable_mb):
      return image_size(base_layers) + containers * writable_mb
  ```
  并在正文把"把某一层内容换成与另一层相同的键，`dict.fromkeys` 会让体积下降"改成与实现一致的描述（例如"两个层名指向同一内容摘要时字典只保留一条，模拟内容寻址复用"）；改完自跑确认输出 2568 / 2568 / 2568 / 2968。
- **责任 Agent**：Agent 6（AI Infrastructure）。
- **确定性**：确定（实际运行复现）。

---

## 4. 主要问题（应修复）

### M-01 ｜ `paged-attention` 与 `flash-attention` 的 online softmax 递推式中 ℓ 因子与自身定义不自洽，按原文写法迭代两步结果错误

- **位置 1**：`data/inference-optimization.json` › `paged-attention` › `principles`（"块表映射与分块 softmax"）
  - 原文定义：`o_c = Σ exp(s_c − m_c) · v_c`（未除以 ℓ_c），并写明"`o` 是未归一化的加权输出"；但递推写成：

    ```math
    ℓ_new = exp(m_old − m_new) · ℓ_old + exp(m_c − m_new) · ℓ_c
    o_new = exp(m_old − m_new) · ℓ_old · o_old + exp(m_c − m_new) · ℓ_c · o_c
    output = o_new / ℓ_new
    ```
- **位置 2**：`flash-attention` › `principles`（"分块、online softmax 与 IO 复杂度"）
  - 原文："`O` 是逐行未归一化输出"，递推为 `O_new = diag(exp(m_old − m_new))·O_old·ℓ_old + exp(S_ij − m_new)·V_j`，随后"最后 O = O / ℓ"。
- **复现**（Python/NumPy，单查询 q、6 个键值分 2 块各 3 个）：
  - 真值 attention 输出：`[0.5848, -0.1041, 0.3146, 0.0580]`
  - 按 paged-attention 原文逐字迭代两步得：`[1.8614, 0.2178, 1.0433, 1.1275]`（错误）。即使单个块：按原文 `o_c` 未归一化、`o_new=ℓ_c·o_c`、再除以 `ℓ_new=ℓ_c`，结果变成 `Σexp(s−m)v`（即 ℓ_c 倍的正确值），也与真值不符。
  - 正确写法（已验证与真值逐位一致）：把"块内输出"定义为**归一化**加权平均 `o_c = [Σ exp(s_c − m_c)·v_c] / ℓ_c`，并让运行输出每一步都归一化：`o_new = [exp(m_old−m_new)·ℓ_old·o_old + exp(m_c−m_new)·ℓ_c·o_c] / ℓ_new`，`output = o_new`；或者全程用未归一化累加量：`o_new = exp(m_old−m_new)·o_old + exp(m_c−m_new)·o_c`（无 `ℓ_old`、`ℓ_c` 乘子），最后 `output = o_new / ℓ_new`。
- **影响**：两门旗舰课的核心算法（分块 softmax / FlashAttention 的在线 softmax）是学习者会照抄实现的内容；原文公式在两种常见口径下都不自洽，照写会得到错误数值。概念叙述（"带着归一化常数走/最后除以 ℓ"）方向正确，但公式与符号解释必须二选一改到自洽。
- **修复建议**：统一采用"运行 O 为归一化输出、每步除以 ℓ_new"的写法（与 FlashAttention-2 论文 Algorithm 1 一致），或在两课统一采用"未归一化累加、最后除以 ℓ"的写法；同步修改 `o_c`/`O` 的符号解释与"未归一化"措辞，并加一句数值自检建议。
- **责任 Agent**：Agent 2（Inference Optimization）。
- **确定性**：确定（数值实验复核；数学上可证明）。

### M-02 ｜ `sampling-and-decoding` 概览中 top-p 在 T=2 时的截断结论与同段给出的概率自相矛盾

- **位置**：`data/llm-fundamentals.json` › `sampling-and-decoding`（flagship）› `overview`
- **证据（原文）**：

  > z=[1,2,3] 时贪心恒选第 3 类；T=0.5 时 p≈[0.016,0.117,0.867]，T=2 时 p≈[0.186,0.307,0.507]，熵从约 0.44 升到约 1.01；**top-p=0.9 会在 T=2 时把第 1 类也可能截掉**，使候选集大小随分布形状动态变化。

- **复现**：上述 p 值本身全部正确（[0.0159, 0.1173, 0.8668]、[0.1863, 0.3072, 0.5065]，熵 0.441 / 1.020）。但按 top-p 定义：
  - T=2：降序 0.5065 → 0.3072（累计 0.8137）→ 0.1863（累计 1.000）。首次 ≥0.9 必须包含第 3 项，**候选集是全部 3 类，第 1 类不会被截掉**。
  - T=0.5：降序 0.8668 → 0.1173（累计 0.9841 ≥ 0.9）→ **截掉的是第 1 类（z=1），保留 2 项**。
- **影响**：用错误结论解释"top-p 候选集随分布形状动态变化"；T 越高分布越平时 top-p 保留的候选反而更多，这是 top-p 的核心直觉之一，写反会误导理解。
- **修复建议**：改为"top-p=0.9 在 T=0.5 时只保留概率最高的 2 类（截掉第 1 类），而在 T=2 时保留全部 3 类——候选集大小随分布形状动态变化"。
- **责任 Agent**：Agent 1（LLM Fundamentals）。
- **确定性**：确定（算术复核）。

### M-03 ｜ `flash-attention` 的 IO 数值例子口径不一致，"数 GiB""两到三个数量级"不成立

- **位置**：`data/inference-optimization.json` › `flash-attention`（flagship）› `principles`
- **证据（原文）**：

  > 设 Q、K、V 形状均为 [n, d]（**单头**）……数值例子：n=4096、d=128、M 折合可容纳 B_c=256，则 T_c=16，Flash 的 HBM 访问约为 16 × 4096 × 128 × 2 字节 ≈ 16 MiB 量级，而**标准实现仅 S 与 P 的往返就是数 GiB 量级，差距达两到三个数量级**。

- **复现**：按同段"单头 [n,d]"设定，n=4096：S、P 各 4096×4096 = 16,777,216 个元素，FP16 每个 33.55 MB；标准实现写 S、读 S、写 P、读 P 若干趟约 67–134 MB（≈0.1 GiB 量级），不是"数 GiB"。与 16 MiB 相比约 4–8 倍（不到 1 个数量级）；即使两端同乘 32 头，比值不变。16×4096×128×2 B = 16 MiB 本身正确（16×1 MiB=16 MiB）。
- **影响**：旗舰课用该数字论证 FlashAttention 的收益量级；当前写法把单头 Flash 与疑似多头口径的标准实现对比，夸大 1–2 个数量级。定性结论（Flash 显著减少 HBM 访问、n 越大收益越明显）仍成立，但例子不自洽。
- **修复建议**：统一口径后重算。例如单头 n=4096 时写"标准实现 S、P 往返约 128 MiB，Flash 约 16 MiB（差约一个数量级）；对 h 个头、更长序列 n，按 O(n²) 与 O(n²d²/M) 差距进一步放大"，或明确把两边都按 32 头/更大 n 计算并给出算式。另建议把 `≈ O(n²·d²/M)` 旁注明常数与"不含 Q、K、V 自身读取"。
- **责任 Agent**：Agent 2（Inference Optimization）。
- **确定性**：算术确定；"是否故意按 32 头口径"属解释空间，但原文未声明，且与 16 MiB 的比较口径不一致。

### M-04 ｜ `triton` 的 Triton 内核示例缺少 `import torch`，调用 `add()` 即 NameError

- **位置**：`data/infrastructure.json` › 课程 `triton` › `implementation`（第 1 个 Python 块）
- **证据（原文代码）**：

  ```python
  import triton
  import triton.language as tl
  ...
  def add(x, y, BLOCK=1024):
      out = torch.empty_like(x)
      grid = (triton.cdiv(x.numel(), BLOCK),)
  ```

  正文称"可读可运行：向量加法内核""预期结果：……输出与逐元素加法逐项相等"。
- **复现**：代码块未 `import torch`；该块定义 `add` 后未调用所以仅静态未暴露，调用 `add(torch.ones(4000), torch.ones(4000))` 时在 `torch.empty_like` 处抛 `NameError: name 'torch' is not defined`（本机无 triton/GPU，按语义判定）。整份 `infrastructure.json` 中不存在 `import torch`。
- **影响**：给出的"可运行"内核无法按原样运行（即使环境已装 triton + CUDA），属于示例代码缺陷。
- **修复建议**：块首补 `import torch`；如希望示例被完整验证，可顺带补两句调用/校验（如 `x = torch.ones(4000, device="cuda")` 与 `torch.allclose(add(x,y), x+y)`），或明确标注"仅内核定义，需自行 `import torch` 并保证张量在 CUDA 上"。
- **责任 Agent**：Agent 6（AI Infrastructure）。
- **确定性**：确定（静态语义）。

### M-05 ｜ `data/bundle.js` 与当前 JSON 不同步：`file://` 离线模式仍展示已修复前的 3 张截断表格

- **位置**：`data/bundle.js`（生成时间 `2026-12-16T20:33:14.040Z`，即本地 04:33:14） vs `data/llm-fundamentals.json`（mtime 04:37:58）
- **证据（vm 求值 `window.__ALX_BUNDLE__` 与 8 个 JSON 深比较）**：

  ```text
  bundle vs json diffs: 3 [ 'llm-fundamentals/embeddings differs',
    'llm-fundamentals/logits-and-softmax differs',
    'llm-fundamentals/autoregressive-generation differs' ]
  ```

  Agent 1 在 04:37:58 修订了这 3 门课 `tradeoffs` 表格中含裸竖线 `|V|` 的行（改为 `∣V∣`，已复核修复正确，见 §10 已关闭）。但 bundle 仍是 04:33:14 的旧快照：直接双击 `index.html`（`source: 'bundle'`）的用户仍会看到旧的有缺陷表格（渲染为 `["计算","查表 O(d)，比稠密乘省","嵌入矩阵占"]`，单元格后半截丢失）。
- **影响**：直接违反架构 4.5"bundle 是离线回退副本、修改课程 JSON 后（file:// 使用前）需重新生成"的交付一致性；离线验收看到的不是最终内容。
- **修复建议**：主 Agent 在全部内容修订冻结后重新运行 `node scripts/build-bundle.mjs`，再用 vm 深比较（或重跑 e2e 的 file:// 用例）确认 0 差异；将"重建 bundle + 同步校验"列入发布清单。
- **责任 Agent**：Agent 0 / Orchestrator（主 Agent）。
- **确定性**：确定（当前文件实测）。

---

## 5. 次要问题 / 建议（可选修复）

| ID | 位置（课程 › 章节） | 证据 / 复现 | 影响与修复建议 | 责任 Agent |
|---|---|---|---|---|
| S-01 | `performance.json` › `flops-and-roofline`（flagship）› `interview` 问题一回答 | 原文含 `…I* = π/β；I < I* 时带宽受限…`。渲染器斜体正则（行首或非星号 + 单个星号 + 至少一个非星号字符 + 单个星号 + 非星号）把同一行两个 `I*` 之间的内容配成斜体：浏览器实测输出 `<em> = π/β；I &lt; I</em>`，两个星号丢失 | 面试参考答案首行显示错乱。修复：把行内 `I*` 写成反引号 `\`I*\``（或该行全部公式改用行内代码/改写为 `I_ridge`）。全库扫描：其余 28 处 `*…*` 均为有意的英文书名/期刊标题斜体或 `*欠训练*`，仅此 1 处误匹配 | Agent 7 |
| S-02 | `assets/js/search.js` `highlight()` | 先 `esc(text)` 再对转义后的 HTML 做关键词替换。实测：`highlight('R&D 与 A<B 与 "q"', ['&'])` → `R<mark>&</mark>amp;D 与 A<mark>&</mark>lt;B 与 <mark>&</mark>quot;q<mark>&</mark>quot;`；`highlight('R&amp;D', ['amp'])` → `R&<mark>amp</mark>;<mark>amp</mark>;D`。搜索 `amp`/`lt`/`gt`/`quot`/`#39` 或含 `& < > " '` 的词会命中/打断 HTML 实体，片段显示乱码（无 XSS，`<mark>` 仍由自身生成） | 修复：对**原始文本**用 `terms` 构造正则 `split` 成片段，逐段 `esc()` 后再用 `<mark>` 包裹命中片段（不要对已转义字符串做替换） | Agent 9 |
| S-03 | `assets/css/responsive.css` + `views.js` 移动端抽屉 | 390px 视口、抽屉关闭（无 `is-open`）时：`document.querySelector('.sidebar-link').focus()` 成功，`document.activeElement === link` 为 true，侧栏 `visibility: visible`、链接位于 `left:-290, right:-35`（仅 `transform: translateX(-102%)` 移出屏幕） | 键盘 Tab 会把焦点移入不可见的抽屉链接，读屏也会读到；建议关闭态加 `visibility: hidden`（配合过渡）或 `inert`/`aria-hidden`，打开时移除 | Agent 9 |
| S-04 | 6 个模块共 39 门课 | 独立扫描与 `validate-content.mjs` 一致：正文 `course:` 链接集合 ⊋ `related_courses`（仅多出、无缺失；`related` 章节链接与 `related_courses` 在 120/120 门课完全一致）。分布：inference-optimization 5、agent-engineering 12、rag 5、infrastructure 5、performance 9、ai-research 3。例：`kv-cache` 正文 `overview/principles/applications` 链接 `self-attention` 但未列入 `related_courses`；`docker`/`ttft`/`latent` 等同理 | 这是校验器 warning 而非 error；按 `content-schema.md` §6 字面（"`sections.related` 中 `course:` 链接一致"）当前全部合规。建议二选一：① 把正文其它章节额外链接的课程补入 `related_courses`（≤5 个上限内）；② 或明确校验器规则只约束 `related` 章节并在 schema 写明"正文其它章节可自由链接"，消除 39 条噪声警告，使最终校验输出为 0 warning | Agent 0/1/2/3/4/6/7/8 或主 Agent 放宽规则 |
| S-05 | `infrastructure.json` › `nccl` › `implementation`（C++） | `int rank = atoi(argv[1]), nRanks = atoi(argv[2]);` 但未 `#include <cstdlib>`；`ncclUniqueId id;` 仅 rank 0 填值，其它 rank 的 `id` 未初始化即传入 `ncclCommInitRank`（注释已承认"实际工程中需通过 MPI 或文件把 id 分发给所有 rank"） | 补 `#include <cstdlib>`；把"非 0 rank 的 id 分发"写成显式伪代码/注释更醒目（如 `// TODO(工程): MPI_Bcast(&id, sizeof(id), MPI_BYTE, 0, MPI_COMM_WORLD);`），避免读者直接编译运行多卡挂起 | Agent 6 |
| S-06 | `llm-fundamentals.json` › `attention-mechanism` › `implementation` | 正文"预期结果：……A 上三角最大值接近 0（约 1e-9 量级，因为 −1e9 使 exp 下溢到 0）"；实际运行输出 `upper triangle max: 0.0` | 括号里的解释（下溢到 0）正确，数值写成"约 1e-9 量级"不准确；建议改为"为 0.0（−1e9 使 exp 下溢到 0；断言阈值 1e-12 远大于 0）" | Agent 1 |
| S-07 | `ai-research.json` › `reasoning-models`（flagship）› `principles` 第 14 行 math 围栏 | 单行 109 字符：`J(theta) = E[ (1/G) * SUM_i min( rho_i * A_i, clip(rho_i, 1-`… 超出规范建议的 ≤90 字符 | 窄屏/移动端公式卡可能横向滚动；建议在逗号或 min 内换行拆成两行 | Agent 8 |
| S-08 | `docs/course-id-registry.md` 先修关系（注册表级） | 按 manifest 模块顺序展平的全局次序中：`flash-attention`（inference-optimization，第 23 门）先修含 `gpu-architecture`（infrastructure，第 78 门）；`tensor-parallelism`（第 28 门）先修含 `distributed-systems`（第 82 门）。二者来自注册表，课程 JSON 与注册表一致、无环 | 按 01→08 顺序学习的学习者会在模块 02 遇到模块 06 才讲的前置概念。建议在首页学习路径、模块 02 概览或这两门课的 overview 中显式提示"建议先修 GPU 架构/分布式系统基础，或先了解带宽/集合通信概念"；注册表本身不必改 | Agent 0（主 Agent）/ 可选 Agent 2 |
| S-09 | 注册表/课程元数据 | 27 门课的 `related_courses` 全部为同模块课程（如 tool-use、model-context-protocol、agent-loop、planning、vector-databases、semantic-search、hybrid-search、sft、dpo、python-for-ai、docker、kubernetes、benchmarking、capacity-planning 等） | Schema 要求"优先跨模块关联"（偏好而非硬性）。可读性上问题不大，正文中多有跨模块 `course:` 链接；可在后续迭代各补 1–2 个跨模块关联，不必阻塞交付 | 各课程 Agent（低优先） |
| S-10 | `inference-optimization.json` 全部 16 门课 › `interview` | 章节标题已是 "Interview Questions · 面试问题"，正文首行又有一个 `### 面试问题`，再跟 4 个 `### 问题一…`（该模块 h3=5，其它模块为 3–4） | 纯排版冗余，目录里会多一项同名子标题；删除首行 `### 面试问题` 即可 | Agent 2 |

---

## 6. 已复核关闭的问题（审核期间已被修订）

### C-01 ｜ 3 门课 `tradeoffs` 表格行内裸竖线 `|V|` 导致渲染单元格被截断 —— **当前已修复**

- **涉及**：`embeddings`、`logits-and-softmax`、`autoregressive-generation`（均在 `data/llm-fundamentals.json` › `tradeoffs`）。
- **修复前（04:31 版本，已复现）**：
  - `embeddings`：`| 计算 | 查表 O(d)，比稠密乘省 | 嵌入矩阵占 |V|×d 参数与显存 |` → 渲染 3 列为 `["计算","查表 O(d)，比稠密乘省","嵌入矩阵占"]`（丢 `V|×d 参数与显存`）。
  - `logits-and-softmax`：`| logits | 无约束、可微、与 CE 组合干净 | 需 |V|×d_model 的大投影，每步都要算 |` → 第三列只剩 `需 `。
  - `autoregressive-generation`：`| 分解 | 把 |V|^T 搜索变成 T 次局部决策 | 严格串行，T 步不可并行 |` → 三列变成 `["分解","把","V"]`。
  - 根因：`markdown.js` `splitRow()` 按 `|` 切分且 `table()` 只取前 `head.length` 个单元格，多余列被静默丢弃。
- **当前状态（04:41 复核）**：Agent 1 已于 04:37:58 把三处改为全角分隔竖线 `∣V∣`；静态渲染与 `tradeoffs` 表格列数检查为 0 异常，渲染结果分别为 `嵌入矩阵占 ∣V∣×d 参数与显存`、`需 ∣V∣×d_model 的大投影，每步都要算`、`把 ∣V∣^T 搜索变成 T 次局部决策`，内容完整。
- **遗留动作**：离线 bundle 仍是旧版，需按 M-05 重建。可选加固（不阻塞）：`splitRow` 支持 `\|` 转义或按"未转义竖线"切分，并在列数与表头不一致时保留/告警，避免同类内容静默丢失。
- **责任 Agent**：Agent 1（已修复）；Agent 0 重建 bundle；Agent 9 可选加固渲染器。

---

## 7. 按模块审核结果

统计口径：中文字符数为各课 11 节正文汉字数之和（来源：审核脚本对当前 JSON 统计；`llm-fundamentals` 修订未改变字数）。所有模块均满足：11 节 id/title/顺序精确、元数据与注册表一致、每课 architecture 含 diagram、implementation 含代码、引用数量/类型合规、无死链、无跨课重复。

| 模块 | 课程/旗舰 | 中文字符（模块/最小课/旗舰最小） | 机器检查 | 人工抽读课程 | 发现 |
|---|---|---|---|---|---|
| 01 LLM Fundamentals | 16 / 4 | 42,837 / 2,149 / 2,994 | 通过 | 旗舰 4 门全文核心节 + `tokenization`/`positional-encoding`/`logits-and-softmax` principles | **B-01**（softmax 数值错）、**M-02**（top-p T=2 结论错）、C-01（已修复）、S-06。已验证正确：self-attention 置换等变推导与实现、transformer 参数/算力账本（2.01e8、6.57e9、13.1 GB、0.889）、positional-encoding 频率/RoPE 旋转性质、logits 数值与熵 11.76、tokenization 嵌入参数 1.31e8、temperature 两组 p 与熵 |
| 02 Inference Optimization | 16 / 5 | 41,865 / 2,324 / 2,677 | 通过 | 旗舰 5 门 principles（`prefill-and-decode`/`kv-cache` 另读 overview） | **M-01**（online softmax 递推，与 flash-attention 共两处）、**M-03**（Flash IO 数量级）。已验证正确：KV/token 131072 B=128 KiB、4096→512 MiB、batch64→32 GiB、h_kv 32→2 GiB；prefill 72 ms / decode 7 ms / ridge 50；kv-cache 2560/118 万≈0.002；continuous-batching 320 Token/s；paged-attention 块表/碎片上界；KV 口径两课一致。S-10 |
| 03 AI Agent Engineering | 16 / 5 | 48,491 / 2,534 / 2,943 | 通过（代码按节合并 100% 运行通过；引用真实） | 未人工逐读 | 仅 S-04（12 门课 related 警告）；无其它确认缺陷 |
| 04 RAG & Knowledge Retrieval | 12 / 5 | 35,137 / 2,458 / 2,772 | 通过（代码全部运行通过；引用真实） | 未人工逐读 | 仅 S-04（5 门） |
| 05 Model Training & Alignment | 15 / 6 | 56,692 / 3,292 / 3,526 | 通过（代码全部运行通过；引用真实） | 旗舰 `ppo`、`dpo` principles | 未发现技术错误。已验证：PPO clip/GAE 公式与 0.371 数值例；DPO 闭式解/隐式奖励/Δ=0.15、σ=0.537、loss≈0.622 与 0.35/0.587/0.533 数值例、梯度式。`post-training` 有一处同课程内重复的 sigmoid 辅助函数（无影响） |
| 06 AI Infrastructure | 16 / 4 | 39,180 / 2,097 / 2,682 | 通过（116/120 节组运行通过；4 个例外见 §8） | 旗舰仅读 `nccl` 代码块；`docker`/`triton`/`linux-performance` implementation；C++ 3 块逐行 | **B-02**（docker TypeError）、**M-04**（triton 缺 import torch）、S-05（nccl include/未初始化 id）。cuda-basics、cuda-programming 两段 C++ 经逐行核对算法与预期输出（3 3；512）正确；triton 标准库 tiles 脚本输出 grid=4/valid 1024,1024,1024,96 正确；linux-performance 依赖 Linux `/proc`（正文如注明在 Linux/WSL 运行即可）；distributed-training 依赖多卡 NCCL 环境（合理） |
| 07 Performance & Cost Optimization | 15 / 4 | 42,380 / 2,585 / 2,879 | 通过（代码全部运行通过；引用真实） | 未人工逐读 | **S-01**（`flops-and-roofline` interview 斜体误匹配）。S-04（9 门） |
| 08 AI Industry & Research | 14 / 4 | 43,608 / 2,739 / 3,630 | 通过（代码全部运行通过；引用真实；研究状态 callout 125 处覆盖 72 门课） | 未人工逐读 | 仅 S-07（`reasoning-models` 一行公式 109 字符）、S-04（3 门）。未对"行业结论时点/数字"做逐条外部事实核查（见局限） |

---

## 8. 代码与公式审核专项

- **Python 代码**：157 块。逐块单独运行 149/157 通过；8 个失败中 4 个是同一节第二段依赖第一段定义的类/函数/导入（`model-context-protocol`、`agent-loop`、`ttft`、`flops-and-roofline`——属"同节两段连续演示"写法，按节合并后通过），其余 4 个见下。**按"同课同节合并"运行：120 个节组，116 个退出码 0**；4 个非 0：
  1. `docker/implementation` → **B-02 真实缺陷**（TypeError）。
  2. `linux-performance/implementation` → `FileNotFoundError: '/proc/self/status'`（Windows 环境；代码依赖 Linux procfs 与 `os.sched_getaffinity`/`os.pread`，符合课程主题，建议正文显式注明"需在 Linux/WSL 运行"）。
  3. `triton/implementation` → `ModuleNotFoundError: triton`（需 triton + GPU 环境，正文已注明"若本机没有 GPU，可跳过并用后面的标准库脚本复现语义"；该节第二段标准库脚本通过，但第一段另有 **M-04** 缺 import）。
  4. `distributed-training/implementation` → 需多卡 + NCCL 后端（当前环境为无 NCCL 的 Windows torch）。代码本身为 `dist.init_process_group('nccl')` + `DistributedDataParallel` 标准骨架，阻塞在环境而非逻辑。
- **C++ 代码**：3 块人工审阅。`cuda-basics`（1D vec_add，grid=4/block=256 覆盖 n=1000，越界保护正确）、`cuda-programming`（16×16 共享内存分块 matmul，A/B 装载边界、两次 `__syncthreads()`、结果 512 均正确）无问题；`nccl` 见 S-05。
- **text 块**：Dockerfile / Kubernetes Job（`nvidia.com/gpu: 2` 为 limits 写法正确）/ proto3 流式 RPC 定义均正确。
- **公式数值复核**：见 §7 各模块"已验证正确"清单。数值错误仅 **B-01**、**M-02**、**M-03** 及递推公式 **M-01**。未对模块 03/04/06–08 的全部 math 围栏（共 221 个）逐条做量纲/数量级复算——只验证了它们均被渲染、以及对应 Python 脚本可运行输出与正文数字大体一致。

---

## 9. 前端与交互专项审核结果

### 9.1 安全（XSS / 链接白名单）—— 未发现可执行脚本注入

- **代码审查**：`markdown.js` 行内先暂存行内代码/链接为 `\u0000N\u0000` 占位符，其余文本 `escapeHtml` 后再还原白名单 HTML；外部链接仅接受 `^https?://[^\s<>"']+$` 且 `href` 经 `esc`；`course:` 链接校验 `byId.has`，失效则退化为纯文本；围栏内容 `esc`，语言标签白名单化；表格/标题/列表/callout 文本均走 `inline()`。`views.js` 中所有数据字段、`notFound` 的 `route.path`、`accentStyle` 颜色正则、`ref.url` 的 `^https?:` 判断、笔记 `<textarea>` 均转义；`icon()` 名称净化；`applyTheme` 的 `innerHTML` 只写入固定图标名。
- **实测**（VM + 浏览器）：`<img src=x onerror>`、`<script>`、`javascript:`、带引号属性逃逸的 URL、围栏语言 `py" onload="x`、标题内 HTML → 全部被转义或降级为纯文本；笔记写入 `<img …><script>…` 后刷新无脚本执行、无 `img` 元素、原文完整回显（75 字符回环一致）；搜索框输入 XSS 载荷无执行（空结果态）；`#/course/<img …>` 404 视图文本转义、无执行。三次浏览器测试 `pageerror/console.error` 均为 0。

### 9.2 状态、搜索、路由、主题、离线

- **状态模型**：唯一键 `alx:v1:state`，`sanitize` 清洗损坏结构；`completed` 只通过 `validCompletedCount` 计入已知课程；`recent` 去重/截断 12；`bookmarks` 渲染时按 `byId` 过滤；笔记 600ms 防抖 + 切路由 `flushNote`；存储不可用/写入失败降级内存并 Toast。与架构 4.3 一致。
- **搜索**：多词 AND 实测（`kv cache`→仅含两词课程；`kv paged`→另一门）；大小写不敏感；特殊字符 `c++`、`(`、`[` 不抛异常（`escapeRegex`）；空查询返回空数组；`snippet` 定位首个命中词；权重字段符合文档。**唯一问题 S-02（高亮实体破坏）**。
- **路由与目录锚点**：`data-toc` 点击统一 `preventDefault` + `scrollIntoView`，不会写入 hash 触发 404；`router.go` 对同 hash 手动派发 `hashchange`；未知路由/未知 ID 均渲染 404 视图；浏览器返回/前进、上/下一课、首尾边界正常（e2e 报告亦覆盖）。`data-toc` 仅锚点链接，未见冲突。
- **主题**：`index.html` 头部内联脚本在样式表前解析 `preferences.theme` 设置 `data-theme` 避免闪烁；三态循环 `system→light→dark` 并持久化；`matchMedia` 变化监听仅在 system 下生效。
- **离线与降级**：`fetch` 优先（`cache:'no-store'`），manifest 500 时实测自动回退 bundle（`source=bundle`，0 控制台错误）；manifest 与 bundle 同时失败进入友好错误页（标题"数据加载失败"、含指引与"重新加载"）；解除故障后点击"重新加载"实测恢复 `source=fetch`、8 张模块卡、单次导航只渲染 1 次（`router.start` 仅在成功后调用一次，不存在重复监听器）。**遗留 M-05：bundle 文件本身是旧快照**。
- **无障碍/响应式（审查 + 针对性实测）**：语义 landmark、skip link、`aria-label`/`aria-pressed`/`aria-current`、`role="progressbar"`、modal `role="dialog" aria-modal="true"` 与 Tab 焦点循环、焦点恢复到触发元素、`prefers-reduced-motion`、四个断点（1179/899/600/420）与 40px+ 控件、`.toc-toggle` 仅 <1180 显示。**问题 S-03（关闭抽屉仍可聚焦）**。另可留意 `<main aria-live="polite">` 在每次路由/重渲染会朗读整块视图，读屏体验偏吵（未列入问题清单，可选优化）。
- **无外网依赖**：`grep` 确认 CSS/JS/HTML 无 `@import`、无 `url(http…)`、无第三方脚本/字体/CDN（仅 SVG 命名空间字符串）；资源全为本地文件；`bundle.js` 内联于 `window.__ALX_BUNDLE__` 且 `</` 已转义。
- **构建脚本**：`build-bundle.mjs` 校验 manifest/modules/file、防路径穿越、失败即退出不写坏产物；当前 `data/bundle.js` 深比较结果仅 3 门课差异（M-05）。

---

## 10. 引用核验专项

- **规模**：497 条引用（paper 344、docs 115、engineering 31、book 7），唯一 URL 261（去重后 arXiv 165+1 个 info 页、其它 95）。所有 URL 为 `https://`；无同 URL 的 kind 冲突；仅 1 个 URL 在两个课程中标题有微小差异（`1909.08053`：一处写 "Megatron-LM: Training Multi-Billion Parameter Models Using Model Parallelism"，少了 "Language" 一词；arXiv 实际标题为 "…Multi-Billion Parameter Language Models…"，属无害的标题不完全一致，建议统一为官方标题）。
- **arXiv（165/165）**：全部经 arXiv API 核验存在，条目返回 165/165，标题归一化匹配全部通过（0 缺失、0 不匹配）；全部标注为 `paper`。编号示例抽查：1706.03762、2309.06180、2205.14135、2305.18290、2408.03314、2501.12948、2410.05779 均存在且标题相符。未发现把预印本/工程博客误标为 `paper` 的情况。
- **非 arXiv（95 个）**：90 个 HTTP 200 且抓取的页面标题与引用标题一致（含 PyTorch 文档、NVIDIA CUDA/NCCL/Nsight 文档、Hugging Face 文档、Kubernetes、Docker、gRPC、Protobuf、Elasticsearch、Lucene、vLLM、Anthropic、OpenAI、Temporal、LangGraph、kernel.org、man7 等）；5 个 403（`dl.acm.org` 3 条、`doi.org` 2 条，出版商反爬）经 **Crossref DOI 元数据**核验，标题、期刊/会议与年份全部匹配：
  - `10.1145/3315508.3329973` → Triton: an intermediate language and compiler…（MAPS 2019）
  - `10.1145/359545.359563` → Time, clocks, and the ordering of events in a distributed system（CACM 1978）
  - `10.1145/2408776.2408794` → The tail at scale（CACM 2013）
  - `10.1145/1498765.1498785` → Roofline（CACM 2009）
  - `10.1093/mind/LIX.236.433` → Computing Machinery and Intelligence（Mind 1950）
- **重定向/变更**：`https://github.com/modelcontextprotocol/specification` 现 200 重定向至 `modelcontextprotocol/modelcontextprotocol`（仓库更名，链接仍可用，引用标题"Model Context Protocol Specification"合理）；`pytorch.org/docs/stable/*` 多个页面返回"Redirecting…"但 200 且可到达；`langchain-ai.github.io/langgraph/` 重定向至官方文档；`learn.microsoft.com/…/hybrid-search-ranking` 标题变为 "Hybrid Search Scoring (RRF) - Foundry IQ (Azure AI Search)"，内容一致。`cdn.openai.com/.../language_models_are_unsupervised_multitask_learners.pdf`（GPT-2 论文 PDF）、`nlp.seas.harvard.edu/annotated-transformer/`、`raft.github.io/raft.pdf` 返回 200（PDF/无 title 标签），未逐页解析 PDF 正文，但 URL 路径与引用标题与公开常识一致。
- **相关性与过度引用（抽查）**：引用被复用得较多的是 `anthropic.com/research/building-effective-agents`（11 次，集中在 agent-engineering）、`usenix.org/.../orca`（10 次，集中在推理/性能）、`docs.vllm.ai`（多次）；从课程主题看均属切题。未逐门课审阅"每条引用是否与 note 的描述完全对应"，未发现明显无关引用。
- **结论**：**未发现虚假、编造或错标类型的引用**。

---

## 11. 重复与知识体系专项

- **重复**：
  - 跨课程重复段落（归一化 ≥25 字）：**0**；跨课程重复代码块（≥60 字符）：**0**；跨课程 44 字符中文滑窗：**0 组**（120 门 35 万字正文无共享长片段）。
  - 同课程内部重复段落：仅 1 处（`post-training/implementation` 两个代码块中重复出现同一个 `def sigmoid(z)` 辅助函数，属多段独立示例的正常重复，无影响）。
  - 句级高频（≥5 门课完全相同的句子）：除表格分隔行 `|---|---|---|` 外，仅 9 条表头（如 `| 维度 | 优势 | 代价 / 边界 |`，31 次）与 1 条"不需要 GPU 或付费 API"（5 次，动手实践提示）。结构性引导语（"常见误用"152 次/119 门、"考察点/回答要点"各 480 次/120 门、"预期结果/预期输出"、"逐符号解释"73 次）是统一的教学脚手架，未构成凑字数或模板套话。
  - 占位词扫描：正则命中 3 处均为技术名词误报（`tokenization`"特殊 token 占位"、`benchmark-contamination`"数字可替换为占位符/NUM 占位符"），**无真实占位/TODO/省略**。
- **知识体系覆盖**：8 模块合计 120 门，与注册表和 manifest 逐项一致（模块课程数 16/16/16/12/15/16/15/14，旗舰 4/5/5/5/6/4/4/4）；各模块主题覆盖注册表全部知识点，未发现模块级或旗舰级主题缺失、未发现重复讲授同一主题的课程对（重叠均以 `course:` 链接指向负责课程）。先修图无环、所有先修 ID 存在；**2 条先修边跨模块逆序**（S-08，来自注册表设计）。27 门课 related_courses 全部同模块（S-09，偏好项）。
- **深度标准**：总中文 350,190 字；旗舰 37 门最少 2,677 字（要求 ≈2600、硬下限 2200），standard 83 门最少 2,097 字（要求 ≈1100、硬下限 900），全库最少课 2,097、最多 4,555、中位 2,761。所有课程恰好 11 节、id/title 精确；全部 120 门 `architecture` 含 diagram、`implementation` 含代码/公式、至少 1 个 math 围栏、至少 1 个代码围栏；flagship 全部含 ≥2 段代码/公式且至少 1 段可执行代码。11 节内容最短节多数出现在 `related`/`further-reading`（约 110–280 字），未见空节或明显敷衍节（逐节人工评估仅覆盖 §2.3 所列课程）。

---

## 12. 已确认无问题的方面与审核局限

### 12.1 已确认无问题（有证据）

- 120 门课程元数据与注册表 120/120 一致，顺序、层级、先修、时长全部精确；0 死链、0 自引用、0 环。`validate-content.mjs` 结果 errors 0、warnings 39（均属 S-04 同一类）。
- 引用：495/495 可核验条目（165 arXiv + 90 页面 + 5 DOI + 其余重定向/PDF）真实存在且标题匹配；无虚假引用。
- 无跨课程重复内容、无占位、无凑字数模板段。
- Python 示例 116/120 节组实际运行通过，其余 4 个均有明确环境或缺陷归因（B-02 为缺陷）。
- 前端：Markdown 渲染器与视图层未发现可执行 XSS；搜索 AND 与特殊字符健壮；目录锚点不破坏路由；主题首屏无闪烁；bundle 回退、致命错误页与重试均可用；零外网依赖；CSS 断点/减弱动效/隐藏属性规则齐全。
- 全部 120 门课经真实渲染器静态渲染无残留原始 Markdown 标记（`**`、`](`、`###`、反引号）。

### 12.2 审核局限（如实声明）

1. **技术准确性人工阅读仅覆盖 §2.3 所列课程与章节**（模块 01、02 的旗舰核心章节，模块 05 的 ppo/dpo principles，模块 06 的 3 个失败代码上下文）。模块 03（Agent Engineering）、04（RAG）、06–08 其余课程**未逐字人工审读**；这些模块的公式推导细节、行业研究结论时点/数字（如 `open-source-models`、`closed-source-models`、`reasoning-models`、`test-time-compute`、`model-collapse` 等文中的具体日期、性能数字、模型能力断言）**未做外部事实核查**，可能仍有语义/时点错误未被发现。
2. **引用核验**为"存在性 + 标题/DOI 元数据匹配 + 少量相关性抽看"，未逐篇核对 note 中"重点读第几节/某个数字"的细节是否与论文内容精确对应；PDF 链接（GPT-2、Raft）未解析正文。
3. **代码运行**在 Windows + Python 3.12.4 环境；CUDA/C++、triton、多卡 NCCL、Linux procfs 类示例无法在本机真实执行，仅做逐行语义审阅。Python 块"通过"仅表示可运行、无异常；"运行输出与正文预期数字逐项一致"的核对以人工抽读的课程为主，未对 157 个块的全部打印数字做自动断言比对。
4. **未重新运行 `scripts/e2e.mjs`**（避免覆盖主 Agent 生成的 `docs/e2e-report.json` 与 `docs/screenshots/`）；采用临时目录中的独立 playwright 脚本与 VM 测试替代，覆盖了关键安全/边界路径；主 Agent 报告中 29/29 通过仅作参考未经我复跑。未做真实读屏软件与真机移动端测试（仅 390px 视口 + 代码审查）。
5. **并发修订**：审核期间 `ai-research.json`（04:32:44）、`llm-fundamentals.json`（04:37:58）被修订，`bundle.js` 未随之重建。本报告所有未关闭项均在 04:41–04:44 的最新文件上复核；若之后还有修订，需重新运行 `node scripts/validate-content.mjs`、重建 bundle 并复验本报告列出的课程。

---

## 13. 建议修复顺序（交主 Agent 分派）

1. `attention-mechanism` principles 数值（B-01，Agent 1）与 `docker` implementation 代码（B-02，Agent 6）——改后本地运行/计算确认。
2. `paged-attention`、`flash-attention` online softmax 递推统一口径（M-01，Agent 2）；`sampling-and-decoding` overview top-p 句（M-02，Agent 1）；`flash-attention` IO 例子（M-03，Agent 2）；`triton` 补 `import torch`（M-04，Agent 6）。
3. 主 Agent 重新生成 `data/bundle.js` 并校验与 JSON 0 差异（M-05）。
4. 按需处理次要项：S-01（`flops-and-roofline` 行内 `I*` 用反引号）、S-02（`search.highlight` 改为原文分段转义）、S-03（关闭抽屉 `visibility/inert`）、S-04（related_courses 警告清零或放宽规则）、S-05/S-06/S-07/S-10（文本级修订）、S-08/S-09（学习路径提示与关联优化）。
5. 回归：`node scripts/validate-content.mjs`（期望 errors 0、warnings 按 S-04 决策收敛）、重建 bundle、`node scripts/e2e.mjs`，并复查本报告 B-01/B-02/M-01～M-05 对应页面。
---

## 14. 复审记录（修复后）

> 复审者：Agent 10 / Independent Reviewer（未参与本轮修复，仅按分派更新本报告）
> 复审时间：2026-12-17 04:53–05:05（本地时间）；以下“当前”均指该时段磁盘上的文件。
> 方法：亲自读取实际文件并独立写临时脚本核验（脚本全部在系统临时目录 `/tmp/rereview-10`，未写入项目）；未改动课程数据、前端、脚本、README、known-issues 或其它 docs。测试环境：Windows 11、Node v23.9.0、Python 3.12.4、本机 Chrome（playwright-core 1.65.1）。
> 范围说明：本轮是**针对修订的复审与回归**，不是对 120 门课的第二次全文人工审读。

### 14.1 复审结论与计数表

**最终结论：PASS WITH MINOR NOTES（通过，附非阻塞小注）。**

上轮 2 项阻塞与 5 项主要全部**验证关闭**；S-01、S-02、S-03、S-04、S-05、S-06、S-07、S-10 均**验证关闭**；S-08 已由 README 学习路径提示处置、S-09 已记入 `docs/known-issues.md` 作为后续迭代，均不阻塞交付。修订本身只新引入 1 项**非阻塞的次要文本不一致 N-01**（`docker` 段落的反事实说明与代码不符，见 §14.4），不影响示例运行与交付。另有 3 条可选的润色观察（§14.5），不计为 finding。

| 严重级别 | 上轮未关闭 | 本轮验证关闭 | 已处置/接受（不阻塞） | 本轮新增未关闭 | **复审后未关闭** | 是否阻塞交付 |
|---|---|---|---|---|---|---|
| **阻塞** | 2 | 2（B-01、B-02 核心缺陷） | 0 | 0 | **0** | 否 |
| **主要** | 5 | 5（M-01～M-05） | 0 | 0 | **0** | 否 |
| **次要 / 建议** | 10（S-01～S-10） | 8（S-01/02/03/04/05/06/07/10） | 2（S-08 已加提示；S-09 记录为后续） | 1（N-01） | **1（N-01，非阻塞）** | 否 |

### 14.2 阻塞与主要问题逐项复核

| ID | 复核方式与关键证据（本轮实测） | 结论 |
|---|---|---|
| **B-01** | 读取 `attention-mechanism` › `principles`：现为“softmax 约为 {0.039, 0.175, 0.786}”。NumPy 独立计算 `softmax([0,1.5,3]) = [0.039113, 0.175290, 0.785597]`，保留三位小数吻合。全库扫描旧串 `0.081, 0.362, 0.557` 命中 0 处 | **已验证关闭** |
| **B-02** | 读取 `docker` › `implementation`：改为按内容摘要建 `{digest: size_MB}` 字典，`image_size` 求 `sum(layers.values())`，`disk_usage` 加 `containers × writable_mb`；实际运行第 2 个 Python 块退出码 0，输出 `image_MB = 2568`、`unique_MB = 2568 dup_MB = 2568`、`4 containers MB = 2968`，与正文预期逐项一致；旧 `dict.fromkeys(layers).values()` 全库 0 处。全量重跑 120 个“按节合并”Python 节组：**117 通过**（上轮 116），docker 已通过；仅剩 3 个环境依赖项（`linux-performance` 缺 `/proc/self/status`、`triton` 缺 triton 库、`distributed-training` 需多卡/环境变量）。**核心缺陷关闭**；同段新增的措辞不一致另列 N-01（次要、非阻塞） | **已验证关闭**（附新次要 N-01） |
| **M-01** | `paged-attention` › `principles` 现定义块内归一化输出 `o_c = [Σ exp(s_c − m_c)·v_c] / ℓ_c`，递推 `o_new = [exp(m_old−m_new)·ℓ_old·o_old + exp(m_c−m_new)·ℓ_c·o_c] / ℓ_new`、`output = o_new`；`flash-attention` › `principles` 现定义 `O_c = (P_ij·V_j)/ℓ_c`、`O_new = [exp(m_old−m_new)⊙ℓ_old⊙O_old + exp(m_c−m_new)⊙ℓ_c⊙O_c] / ℓ_new`，并写明“结束时 output 直接等于 O_new，无需再做一次除法”；两课的符号解释、architecture、implementation 注释、interview 回答（“再除以新的指数和重新归一化”）均与之一致；旧“未归一化输出”表述全库 0 处。**数值自洽**：独立 NumPy 实现（单查询、6 键值、dv=4，块大小 B=6/3/2/1）全部与真值 `p@V` 一致，最大差 ≤ 8.9e-16；作为对照，上轮旧写法给出明显错误值（[-1.956,…,3.287] vs 真值 [-1.912,…,3.141]）。实际运行课程代码：paged 第二段 `full=0.761999838 paged=0.761999838 diff=1.110e-16`；flash 第一段 `max_abs_diff=2.220e-16`；两课第二段均正常输出 | **已验证关闭** |
| **M-02** | `sampling-and-decoding` › `overview` 现写“top-p=0.9 在 T=0.5 时累计 0.867→0.984，只保留概率最高的 2 类（截掉第 1 类），而在 T=2 时累计 0.507→0.814→1.000，保留全部 3 类”。独立计算：T=0.5 降序累计 [0.8668, 0.9841, 1.0]，保留 z=3、z=2 共 2 类（截掉 z=1）；T=2 累计 [0.5065, 0.8137, 1.0]，首次 ≥0.9 需含全部 3 类。旧错误结论句全库 0 处；`logits-and-softmax` 中同组 p 值与熵仍一致 | **已验证关闭** |
| **M-03** | `flash-attention` › `principles` 现按单头 FP16：n=4096、d=128、M 折合 B_c=256 → T_c=16，Flash 重复扫描 Q 为 16×4096×128×2 B = 16 MiB；标准实现 S、P 各 4096²×2 B = 32 MiB，写 S/读 S/写 P/读 P 共 4 趟约 128 MiB；二者约 8 倍（不到一个数量级）；h 个头两边同乘 h、比值不变。独立算术核对全部成立；`4·B_c/d = 4×256/128 = 8` 与例子一致。实际运行第二段脚本：n=4096 时 `standard=131.0MiB flash=19.0MiB ratio=6.9x`（脚本模型另含 Q/K/V/O 低阶项），n=16384 时 `2060.0MiB / 268.1MiB / 7.7x`，与正文“约 16 vs 约 128 MiB、约 8×”的口径说明一致。旧表述“数 GiB”“两到三个数量级”全库 0 处 | **已验证关闭**（可选措辞润色见 O-1） |
| **M-04** | `triton` › `implementation` 第 1 个 Python 块首行现为 `import torch`，随后 `import triton` / `import triton.language as tl`；`add()` 传入 `(x, y, out, n, BLOCK=BLOCK, num_warps=4)` 语义正确；块末新增带 `device='cuda'` 的 `torch.ones` + `torch.allclose` 注释示例，正文补充了“需在同一 CUDA 设备”的说明。本机仍无 triton（运行报 `ModuleNotFoundError: No module named 'triton'`，与正文“无 GPU 可跳过”一致），故为静态语义复核；同节标准库脚本运行输出 `grid = 4`、`valid 1024,1024,1024,928` 与预期一致 | **已验证关闭**（GPU 环境限制仍适用） |
| **M-05** | 独立在 Node `vm` 中求值 `data/bundle.js`（`generatedAt = 2026-12-16T20:50:16.265Z`），经 JSON 归一化后与 `manifest.json` 及 8 个模块 JSON 深比较：**0 差异**、manifest 一致、`__generated === true`、含 120 门课；关键修复文本（`0.039, 0.175, 0.786`、top-p 新句、`import torch`、`#include <cstdlib>`、“每步重归一化”、“约 128 MiB”、`` `I*` `` 等）在 bundle 与 JSON 中同步存在。运行新增的 `node scripts/verify-bundle.mjs` → `diffs: 0`、退出码 0；脚本本身已审阅（检查 `__generated`、manifest、8 模块、多余模块，失败非零退出）。`node scripts/validate-content.mjs` → 120 课、37 旗舰 / 83 标准、350,725 中文字、**errors 0 / warnings 0** | **已验证关闭** |

### 14.3 次要项逐项复核

| ID | 复核方式与关键证据（本轮实测） | 结论 |
|---|---|---|
| **S-01** | `flops-and-roofline` › `interview` 问题一中 3 处 `I*` 已改为行内代码。用项目真实 `util.js` + `markdown.js` 在 VM 渲染：输出 `<code>I*</code>`，无 `<em>`，纯文本为“I* = π/β；I < I* 时带宽受限”。真实 Chrome 课程页：interview 区块 `emCount=0`、`I*` 行内代码 3 个、段落文本显示正常。全库 120 门课真实渲染扫描：残留 `<em>` 全部为有意标注的论文/书名/报告标题或 `*欠训练*`，无其它误匹配 | **已验证关闭** |
| **S-02** | `assets/js/search.js` `highlight()` 已改为：在**原始文本**上用转义后的词项正则 `split`，逐段 `esc()`，仅对命中片段包裹 `<mark>`。VM 实测：`'R&D 与 A<B 与 "q"'` 搜 `&` → `R<mark>&amp;</mark>D 与 A&lt;B 与 &quot;q&quot;`；`'R&amp;D'` 搜 `amp` → `R&amp;<mark>amp</mark>;D`；`lt`/`quot`/`#39`/多词/`c++`/`(x)`/`[y]`/`a.b` 正则元字符/XSS 载荷全部正确；3000 组随机字符串+词项（含 `& < > " ' # ; amp lt quot`）性质测试 0 失败（去掉 `<mark>` 后恒等于 `escapeHtml(原文)`）。真实 Chrome 搜索：搜 `&` 首个片段为 `…(Disaggregated Prefill <mark>&amp;</mark> Decode)…`，textContent 显示“&”；搜 `amp` 命中片段 `<mark>amp</mark>`，无“实体被截断”类 `<mark>amp</mark>;` 现象 | **已验证关闭** |
| **S-03** | `assets/css/responsive.css` 关闭态 `.course-sidebar` 增加 `visibility: hidden` 与 `transition: transform var(--dur), visibility 0s linear var(--dur)`；`.is-open` 设 `visibility: visible` 且 `transition: transform var(--dur), visibility 0s`。真实 Chrome 390×844 实测：**关闭态** `visibility=hidden`、`link.focus()` 失败（`activeElement` 仍为 BODY、`aria-expanded=false`）；**点击打开**后立即 `visibility=visible`，300ms 后 `transform=none`、链接可聚焦（`activeElement===link`）、菜单 `aria-expanded=true`；**Esc 关闭**后 class 移除，0/60ms 时 `visibility` 仍为 visible（延迟过渡，配合滑出动画，属预期），350ms 过渡结束后 `visibility=hidden`、`transform=matrix(-306)`、链接再次不可聚焦；**再次打开**仍可聚焦。桌面 1440px：侧栏 `visibility=visible`、链接可聚焦未受影响；全程控制台/页面错误 0 | **已验证关闭** |
| **S-04** | `scripts/validate-content.mjs` 第 131–136 行已收敛为仅比较 `sections.related` 中的 `course:` 链接与 `related_courses`（双向）。当前运行 0 errors / 0 warnings。在临时副本做变异测试：① 在 `kv-cache` 正文 `practice` 节额外加 `course:docker` 链接 → 仍 0 warnings（符合“正文其它章节可自由链接”）；② 在 `related` 节额外加 `course:docker` → 1 warning“related 章节链接未列入 related_courses: docker”；③ 移除 `related` 节中的 `paged-attention` 链接 → 1 warning“related_courses 未在 related 章节链接: paged-attention”。规则与 `docs/content-schema.md` 第 137 行既有字面一致，不再误报；原有 39 条警告消除 | **已验证关闭** |
| **S-05** | `nccl` › `implementation` 的 C++ 骨架已加 `#include <cstdlib>`（注释 `// atoi`）；在 `ncclUniqueId id;` 与 `ncclCommInitRank` 之间新增“非 0 rank 的 id 尚未初始化，直接调用会挂起”的醒目工程说明，并给出 `MPI_Bcast(&id, sizeof(id), MPI_BYTE, 0, MPI_COMM_WORLD)`（需 `#include <mpi.h>`）或共享文件分发两种做法；预期结果段再次强调运行前必须分发，否则非 0 rank 挂起。静态复核通过；本机无 CUDA/NCCL 仍不可实际编译运行（原局限保留） | **已验证关闭** |
| **S-06** | `attention-mechanism` › `implementation` 预期结果已改为“A 上三角最大值为 0.0（因为 −1e9 使 exp 下溢到 0；断言阈值 1e-12 远大于 0）”。实际运行该 Python 块：`row sums: [1. 1. 1. 1. 1. 1.]`、`upper triangle max: 0.0`、`output shape: (6, 32)`，退出码 0，与正文一致 | **已验证关闭** |
| **S-07** | `reasoning-models` › `principles` 的 GRPO 目标公式由单行 109 字符拆为 3 行（行宽 45 / 63 / 49 字符），数学含义不变：`J(theta) = E[ (1/G) * SUM_i min( rho_i * A_i, clip(rho_i, 1-c, 1+c) * A_i ) - beta * KL(pi_theta || pi_ref) ]`；扫描全库所有 `math` 围栏，已无任何超过 90 字符的行 | **已验证关闭** |
| **S-10** | 逐课检查 `inference-optimization.json` 全部 16 门课的 `interview` 章节：均不再包含重复的 `### 面试问题` 标题，首行直接为 `### 问题一…`；章节标题本身仍为注册表规定的 “Interview Questions · 面试问题”，校验通过 | **已验证关闭** |

### 14.4 本轮新发现

#### N-01 ｜ `docker` 改写后的反事实说明“unique_MB 会下降而 dup_MB 不变”与代码行为不符（次要，非阻塞）

- **位置**：`data/infrastructure.json` › `docker` › `implementation`（第 2 个 Python 块及其后的“预期输出”段）。
- **原文**：“若把 `raw` 中某一层的摘要改成与另一层相同，按摘要建字典时只保留一条记录，`unique_MB` 会下降而 `dup_MB` 不变，这就是内容寻址复用的账本。”
- **复现**：代码中 `dup_MB = sum(base_layers.values())` 与 `unique_MB = image_size(base_layers)` 取自**同一个已去重字典**。按原文把 `deps` 的摘要改成 `sha256:base` 后实际运行：`image_MB = 520`、`unique_MB = 520 dup_MB = 520`、`4 containers MB = 920`——`dup_MB` 同样下降，而非“不变”。（`raw` 三条记录的原始大小之和才是不变的 2568，但代码没有这样算。）
- **影响**：仅影响该段末尾的追加思考练习，默认示例输出 2568/2568/2568/2968 仍正确，不阻塞交付。
- **修复建议（任选其一）**：① 把 `dup_MB` 改为来自 `raw` 的朴素总和（如 `sum(mb for _, _, mb in raw)`，重复摘要时为 2568，与 `unique_MB=520` 形成“去重前/去重后”对照）；② 或保留代码，把正文改为“`unique_MB` 与 `dup_MB` 会同步下降（本示例两者均为去重后口径）”。改后重跑并重建 bundle（当前 bundle 与现 JSON 同步，故该文案也已进入离线包）。
- **责任**：Agent 6 / 主 Agent；**确定性**：确定（实际运行复核）；**性质**：B-02 改写时新引入的次要文案不一致。

### 14.5 其它核查与可选观察（均非阻塞、不计入 finding）

- **远端/其它 infra 自查修复抽查（通过）**：
  - `nccl` 环形归约 Python 模拟：默认 `N=4, S=8` 输出 `sent elems per rank = [12, 12, 12, 12]`、`theory = 12 all_reduced = True`。额外用非均匀随机梯度做块级校验：N=4/S=8、N=4/S=7、N=2/S=5 时每卡持有的每个 chunk 值均等于真实全局分块和（mismatch=0）。**观察 O-2**：非整除输入 N=3、S=11 时 `sent=[16,16,16]`（按补齐后的 chunk=4 计数）而脚本理论式打印 14；文档示例本身整除且正确，正文也说明“真实库还需处理非整除 chunk”，属简化模型的边界，可选在正文加一句“仅对 S 可被 N 整除时 sent 与理论式严格相等”。
  - `kubernetes` 调度脚本：输出 `[6,4] scheduled=True placed_on=[0,0,0,1] free=[0,2]`、`[8,0] → [0,0,0,0]`、`[4,4] → [0,0,1,1]`，与正文逐句一致；将 `job_gpus` 改 10、`nodes` 改 `[2,2,2,2]` 时 5 个 Pod 会跨 3 个节点逐 Pod 放置成功，支持正文“资源可行不等于拓扑合理”的说法。
  - `high-performance-computing` 扩展曲线脚本：输出 `N=8 S=5.93 E=0.741`、`N=64 S=15.42 E=0.241`、`N=256 S=18.62 E=0.073`、`gustafson@64 = 60.85`、`iso W=N: [0.91, 7.27, 58.18]`、`fixed W=8: [0.99, 7.27, 35.56]`，与正文/预期输出及 Amdahl/Gustafson 公式全部一致。
- **O-1（`flash-attention` 措辞精度，可选）**：IO 段“同一块配置下它是常数，但当……n 增长……相对优势都会放大”略有张力。按同段公式比值 4·B_c/d 为常数；脚本中 n=1024/4096/16384 的比值 5.0×→6.9×→7.7× 是从下方**趋近** 8×（低阶的 Q/K/V/O 项占比下降），而绝对节省按 n² 增长。数值例子本身正确，建议把“相对优势都会放大”改为“绝对节省按 n² 增长，相对比值从下方趋近 4·B_c/d（更大 n 时约 8×）”，可选不改。
- **O-3（文档排版，可选）**：`docs/known-issues.md` 中有 3 处把节号写成了反引号（如“README `2 已加入…”“审核报告 `14”“`2.3 / `12.2”），疑为 `§` 转义丢失；仅影响阅读，不影响内容或校验，建议主 Agent 顺手改为“§2”“§14”“§2.3 / §12.2”（该文件不在本人本轮允许编辑范围）。
- **回归与文档**：
  - `docs/frontend.md` 已更新且与实现一致：第 96 行表格按最大列数渲染（多余列保留、缺列补空）、第 100 行 `highlight()` 原文分段转义、第 109 行抽屉关闭态 `visibility: hidden` 与延迟过渡。
  - 表格渲染加固：用真实 `markdown.js` 重渲染全部 120 门课的 122 张表格，列数与表头不一致者 **0**；原 3 门课 `tradeoffs` 行仍完整（`嵌入矩阵占 ∣V∣×d 参数与显存`、`需 ∣V∣×d_model 的大投影，每步都要算`、`把 ∣V∣^T 搜索变成 T 次局部决策`）。单元测试“表头 2 列 + 数据行 3 列 / 1 列”：渲染为 3 列、多余单元格 `3` 保留、缺列补 `<td></td>`，不再静默丢失。全库渲染后代码块外残留 Markdown 标记扫描为 0。
  - **E2E（真实 Chrome）**：为避免覆盖项目 `docs/e2e-report.json` 与 `docs/screenshots/`，将项目整体复制到临时目录后运行 `node scripts/e2e.mjs`：**29 通过 / 0 失败**（临时报告 `generatedAt = 2026-12-16T20:55:44.773Z`）；项目内原 `docs/e2e-report.json`（mtime 04:50:40）与 `docs/screenshots/` 未被改动。
  - `README.md` 模块统计合计已更新为 350,725 中文字，与校验器输出一致。
- **S-08 处置**：`README.md` 第 57 行新增“学习路径提示”，明确 `flash-attention` 先修含 `gpu-architecture`、`tensor-parallelism` 先修含 `distributed-systems`（均在模块 06），建议未接触 GPU 架构/分布式基础者先浏览这两门或先理解显存带宽与集合通信；注册表与先修数据未改。按约定视为已处置；剩余可选的“模块 02 概览页内提示”留在 known-issues 后续清单，不阻塞。
- **S-09 处置**：`docs/known-issues.md` §1 已记录“27 门课 `related_courses` 全为同模块”为已知非阻塞项，并给出后续各补 1–2 个跨模块关联的计划；校验器 0 warning，按约定接受为后续迭代，不阻塞交付。

### 14.6 复审局限（如实声明，原审核局限仍然适用）

1. 原审核 §2.3 / §12.2 的人工覆盖局限**仍然成立**：本轮只针对修订点与回归做复核，**未**对模块 03（Agent）、04（RAG）、06–08 及其余课程逐字人工重读；这些模块的技术内容仍依赖首轮的全量机器检查（结构/渲染/代码执行/引用核验）与抽样阅读，不能排除语义层面的残留错误。
2. 行业研究与性能课程中的具体模型版本、日期、性能数字、硬件规格等时点信息**未做逐条外部事实核查**；本轮未重新联网核验 497 条引用（引用核验结论沿用首轮 2026-12-17 早些时候的核验结果）。
3. 硬件/系统相关示例仍无法在本机真实执行：`triton` 内核（无 triton/GPU）、CUDA C++ 块、`nccl` C++ 骨架（无 NCCL/多卡）为逐行静态复核；`linux-performance` 依赖 Linux `/proc`；`distributed-training` 需多卡 NCCL 环境。全量 Python 节组运行结果为 117/120 通过，未通过的 3 项均归因于上述环境依赖。
4. 本轮 E2E 在临时副本运行，未做真机移动端与读屏软件实测（浏览器验证基于本机 Chrome 桌面/390px 视口）。
5. 复审快照为 2026-12-17 04:53–05:05 本地时间；若此后仍有课程 JSON、前端或文档改动，需重新运行 `node scripts/validate-content.mjs`、必要时 `node scripts/build-bundle.mjs` 并重跑 `node scripts/verify-bundle.mjs` 与 `node scripts/e2e.mjs`。

**复审最终结论：PASS WITH MINOR NOTES** —— 阻塞 0、主要 0；未关闭次要仅 N-01（`docker` 追加说明与代码口径不一致，非阻塞，建议顺手修正）；S-08 已以 README 提示处置、S-09 记录为后续迭代。交付不因上述任何一项受阻。

---

### 14.7 终检补记（N-01 / O-1 / O-2 / O-3）

> 终检者：Agent 10 / Independent Reviewer；终检时间：2026-12-17 05:05 后（本地时间）。范围仅为 §14.1–§14.6 之后主 Agent 的收尾修订，未做全量重扫；§14.1–§14.6 原文保留。

| 项 | 终检方式与实测证据 | 结论 |
|---|---|---|
| **N-01**（§14 唯一未关闭次要） | 读取 `data/infrastructure.json` › `docker` › `implementation`：`naive_mb = sum(mb for _, _, mb in raw)`，`dup_MB` 直接输出该朴素总和；说明文字改为“`dup_MB` 是对 `raw` 逐层直接累加的朴素总和，不做去重”。**实际运行**该 Python 块（Python 3.12，退出码 0）：默认输出 `image_MB = 2568`、`unique_MB = 2568 dup_MB = 2568`、`4 containers MB = 2968`；把 `base` 摘要改为 `sha256:deps` 的变体输出 `image_MB = 520`、`unique_MB = 520 dup_MB = 2568`、`4 containers MB = 920`，与正文“unique_MB 下降而 dup_MB 保持 2568”及“2048 MB 差值”完全一致 | **已验证关闭** |
| **O-1**（flash-attention IO 措辞） | 读取 `data/inference-optimization.json` › `flash-attention` › `principles`：现表述为“n 增长时，Flash 的绝对节省按 n² 增长；而相对比值在本配置下从下方趋近 4·B_c/d ≈ 8×，不会越过这一上限……n=1024、4096、16384 时比值依次为 5.0×→6.9×→7.7×，趋近本配置的 4·256/128 ≈ 8×”。数学上标准主导项 4n² 元素、Flash 主导项 T_c·n·d ≈ n²·d/B_c，比值 4·B_c/d 为常数上界；低阶项占比随 n 下降，故比值单调从下方趋近上界。实际运行同节第二段脚本：`n=1024 … ratio=5.0x`、`n=4096 … ratio=6.9x`、`n=16384 … ratio=7.7x`，与文字逐项吻合；第一段脚本仍输出 `max_abs_diff=2.220e-16` | **已核实**（观察关闭） |
| **O-2**（nccl sent/theory 口径） | 读取 `data/infrastructure.json` › `nccl` › `implementation`：代码 `chunk = (size + n - 1) // n`（向上取整），`sent[r] += chunk` 在两阶段各累加一次；`theory = 2 * (len(grads) - 1) * len(grads[0]) // len(grads)` 即 `2(N−1)S/N`。新增说明“`sent` 按补齐后的 `chunk = ceil(S/N)` 计数，而 `theory` 按实际元素数 `S` 计算，二者仅在 `S` 能被 `N` 整除时严格相等；当 `S` 不被 `N` 整除时，`sent` 统计的是补齐后的块大小，会大于理论式”，与代码逻辑及算术一致（S=12、N=4 时二者同为 12；S 非整除时 `sent = 2(N−1)ceil(S/N) ≥ 2(N−1)S/N`） | **已核实**（观察关闭） |
| **O-3**（文档排版与统计） | 读取 `docs/known-issues.md` 与 `docs/agent-assignments.md`：反引号误写节号已改为“README 第 2 节”“第 14 节”“§2.3 / §12.2”；统计同步为合计 350,897 中文字，模块 02 = 42,190、模块 06 = 39,544，与主 Agent 修订后 `validate-content.mjs` 输出一致 | **已核实**（观察关闭） |

**回归与同步核验（读取主 Agent 修订后产物）**：

- `node scripts/validate-content.mjs`：主 Agent 修订后运行结果为 120 课 / 37 flagship / 83 standard / 350,897 中文字 / errors 0 / warnings 0（与 O-3 文档统计一致；本终检未重复全量运行）。
- `data/bundle.js`：大小 2,011,031 bytes，`generatedAt = 2026-12-16T21:02:55.866Z`；独立运行 `node scripts/verify-bundle.mjs`（退出码 0）输出 `bundleGeneratedAt = 2026-12-16T21:02:55.866Z`、`modules: 8`、`syncedCourses: 120`、`diffs: 0`，bundle 与全部 JSON 完全同步。
- `docs/e2e-report.json`：`generatedAt = 2026-12-16T21:03:14.651Z`，`total 29 / passed 29 / failed 0`，非 pass 结果 0 条；报告生成晚于 bundle 生成，与主 Agent 修订后运行 `e2e.mjs`（29/29）一致。按分派未重跑浏览器 E2E。

**终检计数与结论**：

| 严重级别 | §14.1 复审后未关闭 | 本次终检关闭 | **终检后未关闭** | 是否阻塞交付 |
|---|---|---|---|---|
| **阻塞** | 0 | 0 | **0** | 否 |
| **主要** | 0 | 0 | **0** | 否 |
| **次要 / 建议** | 1（N-01） | 1（N-01） | **0** | 否 |

O-1、O-2、O-3 三条可选观察均已由主 Agent 落实并经本人读取/运行核实，不计为 finding；S-08 仍按 README 学习路径提示“已处置”、S-09 仍按 `docs/known-issues.md`“后续迭代”处理，二者均不阻塞交付。本次终检未发现新问题。

**终检结论：PASS** —— 阻塞 0、主要 0、未关闭次要 0；N-01 已验证关闭，S-08/S-09 按已处置/后续迭代。§12.2 与原审核局限（模块 03、04、06–08 其余课程未逐字人工复读，行业时点数据未外部核查，GPU/CUDA/NCCL/Linux 环境相关示例未实机运行，未做真机移动端/读屏实测，E2E 未由审核者复跑）仍然适用，不因本次终检而改变。

