# AILearn-X

> 从第一性原理，到生产级 AI 系统。

面向具有 C++、算法基础和一定软件开发经验的学习者的个人 AI 技术学习平台。它不是静态知识目录，而是一套**原生 HTML / CSS / JavaScript、无后端、无外网依赖、可离线运行、可持续扩充**的交互式课程系统。

- **8 大知识模块 · 120 门课程**（37 门 Flagship 深度示范课 + 83 门 Standard 完整标准课）
- **约 35.1 万中文字符**的真实课程正文，每门课 11 节；配套 **667 段代码、221 个公式卡、120 张流程图**、**497 条已核验引用**（261 个唯一 URL）
- 全量 120 门课程在真实 Chrome 中完成渲染验收；端到端验收 **29 / 29 通过**，控制台错误 0、外部网络请求 0
- 课程数据与 UI 完全分离：完善一门课只需修改对应的 `data/<module>.json`，无需改前端代码

---

## 1. 快速开始

### 方式 A：本地静态服务器（推荐）

在项目根目录运行任一静态服务器：

```bash
cd AILearn-X
python -m http.server 4173
# 浏览器打开 http://localhost:4173/
```

此时前端通过 `fetch` 直接读取 `data/manifest.json` 与 8 个 `data/*.json`（页脚显示“数据来源：独立 JSON 文件”）。修改课程 JSON 后刷新页面即可生效，无需重新构建。

### 方式 B：直接双击打开 `index.html`

也可以直接通过 `file://` 打开 `index.html`。浏览器在 `file://` 下会使用生成的离线副本 `data/bundle.js`（页脚显示“数据来源：离线 bundle.js”），所有课程、搜索、笔记、进度、主题功能均可用。

> 修改任意课程 JSON 后，如需继续用 `file://` 方式打开，请先运行 `node scripts/build-bundle.mjs` 重新生成 bundle，并用 `node scripts/verify-bundle.mjs` 确认与 JSON 同步。

### 环境要求

- 现代浏览器（Chrome / Edge / Firefox / Safari）；不联网也可使用。
- 可选：Node.js 20+（仅校验、构建 bundle、端到端测试需要，网站本身不需要构建）。

---

## 2. 课程体系

| # | 模块 | 课程数 | Flagship | 中文正文 | 建议先学的深度课 | 学完能做什么 |
|---|---|---:|---:|---:|---|---|
| 01 | LLM Fundamentals · 大语言模型基础 | 16 | 4 | 42,855 | Attention Mechanism、Self-Attention、Transformer Architecture、Sampling & Decoding | 手推缩放点积注意力与多头注意力，解释一次自回归生成全过程 |
| 02 | Inference Optimization · 推理优化 | 16 | 5 | 42,190 | Prefill & Decode、KV Cache、PagedAttention、Continuous Batching、FlashAttention | 为给定 SLA 选择缓存、批处理、量化与并行方案并估算收益 |
| 03 | AI Agent Engineering · 智能体工程 | 16 | 5 | 48,491 | Tool Use、Model Context Protocol、Agent Loop、Context Engineering、Harness Engineering | 设计带工具、记忆、评估与错误恢复的 Agent，说明失效边界 |
| 04 | RAG & Knowledge Retrieval · RAG 与知识检索 | 12 | 5 | 35,137 | Hybrid Search、Rerankers、RAG Architecture、Advanced RAG、Retrieval Evaluation | 搭建混合检索与重排流水线，用 Recall、MRR、nDCG 定位问题 |
| 05 | Model Training & Alignment · 模型训练与对齐 | 15 | 6 | 56,692 | Pre-training、Post-training、RLHF、PPO、DPO、LoRA | 解释训练阶段的数据、目标函数与算力取舍，选择微调方案 |
| 06 | AI Infrastructure · AI 基础设施 | 16 | 4 | 39,544 | PyTorch Internals、CUDA Programming、NCCL、Distributed Training | 分析 GPU Kernel、集合通信与分布式训练/推理的关键路径 |
| 07 | Performance & Cost Optimization · 性能与成本优化 | 15 | 4 | 42,380 | TTFT、FLOPS & Roofline、LLM Benchmarking、Bottleneck Analysis | 设计可复现压测、读懂 Profiling、建立延迟—吞吐—成本模型 |
| 08 | AI Industry & Research · AI 行业与前沿研究 | 14 | 4 | 43,608 | Scaling Laws、Reasoning Models、Test-Time Compute、Benchmark Contamination | 辨别成熟技术与研究前沿，独立阅读论文并评估证据强度 |
| | **合计** | **120** | **37** | **350,897** | | |

每门课程按统一 Schema 组织（概述、动机、核心原理、架构与流程、工程实现、实际应用、优缺点、关联知识、动手实践、面试问题、延伸阅读），不同领域按自身特点采用不同教学方式：Attention 强调公式与张量形状，KV Cache/PagedAttention 强调显存账本，CUDA/NCCL 强调线程模型、内存层级与通信原语，RAG/Agent 强调流水线、失败模式与评估。

> **学习路径提示**：按 01 → 08 顺序学习时，模块 02 的 `flash-attention` 先修包含模块 06 的 `gpu-architecture`，`tensor-parallelism` 先修包含 `distributed-systems`。如果尚未接触 GPU 架构与分布式基础，建议先浏览这两门课（或先理解显存带宽、集合通信概念）再回到模块 02。

### 课程数据统计

| 指标 | 数值 |
|---|---:|
| 模块 / 课程 | 8 / 120 |
| Flagship / Standard | 37 / 83 |
| 中文字符总数 | 350,897 |
| 全库单课中文字符范围 | 2,097 – 4,555 |
| 代码围栏（python / cpp / text 等） | 667 |
| 公式围栏 `math` | 221 |
| 流程图 `diagram` | 120（每课至少 1 张） |
| 内部课程链接 `course:<id>` | 926 |
| 参考文献条目 | 497（paper 344 / docs 115 / engineering 31 / book 7） |
| 去重引用 URL | 261（165 个 arXiv 编号 + 95 个非 arXiv 页面/DOI + 1 个 info 页） |

---

## 3. 功能清单

- **首页**：编辑式欢迎区、总体学习进度、8 个模块卡片（课程数、已完成数、进度条）、最近学习、我的收藏、搜索入口。
- **模块页**：模块定位与学习成果、课程列表（难度、时长、Flagship 标识、先修信息、完成/收藏状态）。
- **课程页**：桌面三栏（左侧课程导航树 / 中间正文 / 右侧目录与阅读进度）；平板隐藏右栏并折叠目录；移动端单栏 + 左侧抽屉 + 可展开目录。
- **正文渲染**：受限 Markdown 子集——三级标题、段落、粗斜体、行内代码、`$...$` 行内公式、列表、引用 callout、表格、外部链接、`course:<id>` 内部链接、带语言标签的代码块（复制按钮）、由本地 KaTeX 渲染的 `math` 公式卡、`diagram` 流程卡。全部先转义后解析；禁止原始 HTML。
- **搜索**：`Ctrl/Cmd + K` 或 `/` 打开；中英文、大小写不敏感、多关键词 AND、字段权重、命中高亮（基于原文分段转义，不破坏 HTML 实体）、空查询推荐、无结果空态；方向键选择，Enter 跳转，Esc 关闭。
- **收藏与学习进度**：课程页一键收藏 / 标记已学习；首页、模块页、进度页、侧栏即时联动；总进度分母来自实际数据。
- **阅读进度**：滚动计算 0–100%，右侧目录随滚动高亮当前章节，节流更新并记录到最近学习。
- **个人笔记**：按课程自动保存（600ms 防抖 + 切课 flush），显示“保存中/已保存”，刷新与切课不丢；内容仅保存在本地。
- **深色模式**：跟随系统 / 浅色 / 深色三态循环，首屏内联脚本防主题闪烁，手动选择持久化。
- **数据持久化**：唯一 LocalStorage 键 `alx:v1:state`；损坏 JSON、存储不可用或配额失败时安全降级为内存状态，不阻塞浏览。
- **错误处理**：`fetch` 失败或 `file://` 自动回退 `bundle.js`；bundle 与 manifest 均不可用时显示带“重新加载”的致命错误页；未知路由/课程显示 404 视图。
- **无障碍与响应式**：语义 landmark、skip link、可见 focus-visible、aria 状态、搜索弹窗焦点圈定、移动端关闭态抽屉不可聚焦、`prefers-reduced-motion`；1440 / 1024 / 768 / 390px 实测无横向溢出。
- **零外网依赖**：无 CDN、无外部字体、无远程图片；所有资源本地化（含内联 SVG 图标与 favicon），KaTeX 公式渲染库亦本地化于 `assets/vendor/katex/`，不产生外部请求。

---

## 4. 目录结构

```text
AILearn-X/
├── index.html                     # SPA 外壳（无课程正文硬编码）
├── assets/
│   ├── css/                       # base.css / layout.css / responsive.css
│   ├── js/                        # util / data / store / markdown / search / router / views / app
│   └── images/favicon.svg
├── data/
│   ├── manifest.json              # 站点信息、模块顺序、数据文件索引
│   ├── bundle.js                  # 由脚本生成的 file:// 离线回退数据（勿手改）
│   ├── llm-fundamentals.json      # 01 模块：16 门课
│   ├── inference-optimization.json# 02 模块：16 门课
│   ├── agent-engineering.json     # 03 模块：16 门课
│   ├── rag.json                   # 04 模块：12 门课
│   ├── model-training.json        # 05 模块：15 门课
│   ├── infrastructure.json        # 06 模块：16 门课
│   ├── performance.json           # 07 模块：15 门课
│   └── ai-research.json           # 08 模块：14 门课
├── scripts/
│   ├── validate-content.mjs       # 结构、元数据、深度、链接、引用、表格、重复段落校验
│   ├── build-bundle.mjs           # 生成 data/bundle.js
│   ├── verify-bundle.mjs          # 校验 bundle 与 JSON 完全同步
│   └── e2e.mjs                    # Playwright + 本机 Chrome 端到端验收
├── docs/
│   ├── architecture.md            # 技术架构、加载接口、状态模型、视觉规范
│   ├── content-schema.md          # 课程数据规范 v1.0
│   ├── course-id-registry.md      # 120 个课程 ID、顺序、层级、先修关系
│   ├── frontend.md                # 前端模块接口、状态与渲染说明
│   ├── review-report.md           # 独立审核报告（含复审记录）
│   ├── agent-assignments.md       # Agent 分工、实际执行/恢复过程与交付摘要
│   ├── known-issues.md            # 已知问题、限制与后续扩展建议
│   ├── e2e-report.json            # 最新端到端验收原始结果
│   └── screenshots/               # 桌面/深色/移动/平板/离线验收截图
└── README.md
```

---

## 5. 如何继续完善课程（单课更新机制）

课程文件彼此独立，Schema 稳定，课程 ID 为稳定主键。典型场景：“请完善 Inference Optimization 模块中的 PagedAttention 课程。”

1. 在 `data/inference-optimization.json` 中找到 `"id": "paged-attention"` 的对象，编辑对应 `sections[].content`、`references`、`related_courses` 等字段；**保持 `id` 不变**（收藏、进度、笔记都以 ID 关联）。
2. 运行：
   `node scripts/validate-content.mjs`
   校验会检查：模块/课程顺序与元数据是否与注册表一致、11 节 id/title、中文字符下限、代码/公式/流程图围栏、引用数量与 URL、`related` 章节链接与 `related_courses` 一致性、被反引号包裹的失效链接、表格列数不一致、占位词、跨课程重复长段落、先修环等。
3. 用静态服务器运行时刷新即可生效；若需要 `file://` 直接打开，再运行：
   `node scripts/build-bundle.mjs` 与 `node scripts/verify-bundle.mjs`。
4. 不需要修改 `index.html`、CSS 或 JS。新增课程时，先在 `docs/course-id-registry.md` 分配全局唯一 kebab-case ID，再把课程对象追加到对应模块 JSON 的 `courses` 数组；前端不依赖固定课程数量。
5. 新增模块时，在 `manifest.json` 的 `modules` 增加条目并创建对应 JSON 文件；图标键使用已有集合（`layers / zap / bot / search / sliders / server / gauge / compass`）或前端回退图标。

详细字段、章节、Markdown 子集与深度标准见 [docs/content-schema.md](docs/content-schema.md)；架构、加载接口与状态模型见 [docs/architecture.md](docs/architecture.md)；前端模块说明见 [docs/frontend.md](docs/frontend.md)。

---

## 6. 测试与验收

在项目根目录依次运行：

```bash
node scripts/validate-content.mjs   # 期望 errors 0 / warnings 0，120 门课
node scripts/build-bundle.mjs       # 生成 data/bundle.js
node scripts/verify-bundle.mjs      # 期望 diffs 0
node scripts/e2e.mjs                # 真实 Chrome 端到端，期望 29 通过 / 0 失败
```

- `scripts/e2e.mjs` 会自行启动随机端口的本地静态服务器（127.0.0.1），通过 `playwright-core` 驱动本机 Chrome；如未自动找到，可设置环境变量 `CHROME_PATH`，或在含 `playwright-core` 的目录运行。验收结果写入 `docs/e2e-report.json`，截图写入 `docs/screenshots/`。
- 端到端覆盖：首页展示、模块与课程跳转、11 节正文/代码/公式/流程图渲染、TOC 与 skip-link 不破坏 hash 路由、搜索（快捷键、多关键词 AND、中文、空态、高亮、Enter 跳转）、收藏、标记已学习、首页联动、个人笔记自动保存/转义/刷新/切课不丢、深色模式与持久化、上一课/下一课首尾边界、学习进度页、**全部 120 门课程渲染**、模块页与 404、390px 移动端（无溢出、抽屉、Esc、目录定位）、1024/768px 平板、`file://` 离线 bundle 回退与搜索、全程控制台/资源错误与外部网络请求检查。
- 最近一次验收记录（2026-12-17）：内容校验 **errors 0 / warnings 0**；bundle 与 JSON **diffs 0**；E2E **29 通过 / 0 失败**；独立审核复审结论见 `docs/review-report.md`。

---

## 7. Agent 协作与独立审核

本项目由主 Agent（Orchestrator，Agent 0）规划架构、制定 Schema 与任务边界，并委派 8 个领域课程 Agent（Agent 1–8）、Frontend Engineer（Agent 9）与 Independent Reviewer（Agent 10）独立完成；审核发现的问题回传原作者修订，主 Agent 负责集成与验收。期间经历一次意外中断，恢复过程、各 Agent 实际状态、修订与复审记录完整保存在 [docs/agent-assignments.md](docs/agent-assignments.md)。

独立审核覆盖：全量结构/元数据/渲染/代码运行/引用核验/重复扫描、前端源码逐行审查与独立浏览器测试，以及模块 01/02 旗舰核心章节等人工深度抽读；未逐字人工审读全部 120 门课与行业时点数字，审核局限已在 [docs/review-report.md](docs/review-report.md) 中如实声明。审核发现的技术错误（softmax 数值、top-p 结论、online softmax 递推、Flash IO 口径、Docker/Triton 代码、表格竖线、星号误斜体、搜索高亮实体破坏、抽屉焦点等）均已由原作者修复，并经审核 Agent 两轮复审与终检核实。**最终独立审核结论：PASS（阻塞 0 / 主要 0 / 未关闭次要 0；S-08 以 README 学习路径提示处置、S-09 记入后续迭代）。**

---

## 8. 已知问题与限制

见 [docs/known-issues.md](docs/known-issues.md)。主要包括：静态站点无云端同步（进度仅存当前浏览器与来源）、`file://` 与 `localhost` 属于不同 LocalStorage 来源、修改 JSON 后 `file://` 需重建 bundle、`playwright-core` 未随项目打包、部分进阶主题（Agent/RAG/Infra 其余课程）仅经机器全量检查与抽读而非逐字人工审读、部分跨模块先修出现在后续模块等。

---

## 9. 数据与引用说明

- 每门课程的参考文献均为真实可核验的论文、官方文档、权威教材或工程资料；涉及模型版本、硬件规格、价格等易变信息以数量级、公式或带时点声明的方式呈现，请以官方最新资料为准。
- 尚未定论的前沿内容（如 AGI 定义、模型崩溃边界、新兴架构、test-time compute 适用范围等）在正文中以“研究状态/证据边界”提示标注。
- 课程正文为中文，英文技术名保留原文；正文不含付费 API 依赖，动手实践均可离线复现或使用标准库/常见开源库。
