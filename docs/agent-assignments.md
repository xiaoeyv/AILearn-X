# Agent 分工、实际执行与恢复记录

> 维护者：Agent 0 / Orchestrator ｜ 最后更新：2026-12-17
> 相关文档：[README](../README.md) · [架构说明](architecture.md) · [课程数据规范](content-schema.md) · [独立审核报告](review-report.md)

## 1. 协作模型

- **Agent 0（Orchestrator，主 Agent）**：整体架构、manifest、课程 ID 注册表、Schema、任务拆分、工具脚本、集成、最终验收与交付文档；不撰写课程正文、不实现前端页面。
- **Agent 1–8（领域课程 Agent）**：每位只写自己的模块 JSON，彼此上下文独立；只向主 Agent 返回交付摘要，不把课程正文回传主 Agent。
- **Agent 9（Frontend Engineer）**：只写 `index.html`、`assets/**`、`scripts/build-bundle.mjs`、`docs/frontend.md`，不写课程数据，不在 HTML 中硬编码课程内容。
- **Agent 10（Independent Reviewer）**：不参与编写与前端开发，只写 `docs/review-report.md`；问题清单回传原作者修订，不直接重写课程或前端。
- **文件所有权**：同一文件任何时候只有一个写入者。主 Agent 额外拥有 `scripts/validate-content.mjs`、`scripts/verify-bundle.mjs`、`scripts/e2e.mjs`、`docs/agent-assignments.md`、`docs/known-issues.md`、`README.md`，并运行脚本生成 `data/bundle.js`。

## 2. 实际执行时间线（2026-12-17，本地时间）

| 时间 | 事件 |
|---|---|
| 03:36–03:39 | 主 Agent 完成 Phase 1：`data/manifest.json`、`docs/architecture.md`、`docs/content-schema.md`、`docs/course-id-registry.md` 与 5 个阶段任务；创建 8 个课程 Agent 与 Frontend Agent 并行执行 |
| 03:41 左右 | **意外中断**：9 个子 Agent 的后台任务/团队通道消失。日志核查确认它们只完成规范阅读、规划、引用/环境探测，**没有发生任何课程或前端文件写入**；工作区仅有 Phase 1 的 4 个文件 |
| 03:45–03:49 | 按用户要求执行状态恢复：核对磁盘内容、任务记录、会话日志与旧 taskId；用 `Agent({ resume: 旧ID })` 探测 9 个旧上下文，A1–A8 上下文可读回，A9 仅有初始任务分配；随后恢复 9 个 Agent 继续原任务（不重做 Phase 1、不覆盖已有文件） |
| 03:50–04:00 | 主 Agent 编写校验/测试脚本；A6、A7 一度误入日志排查，被主 Agent 明确纠偏回课程撰写；A9 发现并修复自写模板字符串导致的正则反斜杠丢失（markdown/search/router 语法错误、skip-link 路由冲突） |
| 04:02–04:29 | 8 个课程模块依次落盘：LLM 04:06（A1 后续微调）、Infrastructure 04:08、Research 04:10、Performance 04:16、Model Training 04:16、Inference 04:17、RAG 04:23、Agent Engineering 04:29 |
| 04:30–04:45 | 主 Agent 启动独立审核 Agent 10；主 Agent 同时集成：发现 AI Research 全部 71 个 `course:` 链接被反引号包裹（回传 A8 修复）、表格中裸竖线 `|V|` 破坏列（回传 A1 修复）、移动端菜单按钮缺失图标 / 首课空态类名 / 390px Hero 按钮挤压 / 遮罩层级问题（回传 A9 修复）；04:33 首次全量 E2E 25/29，修复后 29/29；04:43 独立审核报告生成（PASS WITH FIXES：2 阻塞、5 主要、10 次要） |
| 04:45–04:50 | 主 Agent 将审核问题分派给原作者：A1（B-01/M-02/S-06）、A2（M-01/M-03/S-10）、A6（B-02/M-04/S-05 及自查输出修正）、A7（S-01）、A8（S-07）、A9（S-02/S-03 与表格加固）；主 Agent 收敛 S-04 校验规则、新增 `verify-bundle.mjs`、重建 bundle |
| 04:50–04:52 | 主 Agent 完成修订后回归：内容校验 120 课 / errors 0 / warnings 0；bundle 与 JSON diffs 0；E2E 29/29 通过；A10 同步进行独立复审并更新审核报告（见第 14 节） |
| 05:00–05:06 | 复审（PASS WITH MINOR NOTES，仅 N-01 非阻塞）后：A6 修 N-01/O-2、A2 润色 O-1、主 Agent 修正 O-3 文档节号并同步统计；最终 validate 0 errors / 0 warnings、bundle diffs 0、E2E 29/29；A10 于 §14.7 终检确认 **PASS（阻塞 0 / 主要 0 / 未关闭次要 0）** |

### 恢复阶段对旧子 Agent 的探测结果（据日志与 resume 回复）

| Agent | 中断时真实进度 | 是否有文件落盘 | 恢复方式 |
|---|---|---|---|
| A1 LLM | 读完规范/manifest，完成 16 课规划 | 否 | resume 旧上下文继续 |
| A2 Inference | 读完规范，环境探测，16 课规划 | 否 | resume 旧上下文继续 |
| A3 Agents | 读完规范，规划与引用批量核验准备 | 否 | resume 旧上下文继续 |
| A4 RAG | 读完规范，41K 字符详细规划、引用候选准备、建立临时目录 | 否 | resume 旧上下文继续 |
| A5 Training | 读完规范、manifest，测试引用/环境连通性 | 否 | resume 旧上下文继续 |
| A6 Infra | 读完规范与环境检查 | 否 | resume 旧上下文继续 |
| A7 Perf | 读完规范，15 课规划 | 否 | resume 旧上下文继续 |
| A8 Research | 仅读完 content-schema | 否 | resume 旧上下文继续（重新读余下规范） |
| A9 Frontend | 仅一条准备读文档的推理记录 | 否 | resume 初始任务分配上下文继续 |

> 说明：恢复时 9 个旧 taskId 的 `TaskOutput` 均返回 `Task not found`，团队 roster 为 0，原 `SendMessage` 通道不存在；通过会话日志与 `resume` 恢复上下文。`resume` 探测期间未写入任何文件，随后才正式恢复开发。A8 在修复阶段另新建 `agent-08-research-fix` 会话完成链接修复；A10 复审使用独立的 `agent-10-reviewer-rereview` 会话。

## 3. 各 Agent 最终交付状态

| Agent | 角色 | 最终交付文件 | 课程/产物 | 实际状态 |
|---|---|---|---|---|
| Agent 0 | Orchestrator | manifest、3 份规范文档、校验/同步/E2E 脚本、bundle、README、本记录、known-issues | 架构、集成、验收 | 已完成 |
| Agent 1 | LLM Fundamentals | `data/llm-fundamentals.json` | 16 课（4 flagship），42,855 中文字，63 refs | 已完成；含审核修订 B-01/M-02/S-06 与表格修复 |
| Agent 2 | Inference Optimization | `data/inference-optimization.json` | 16 课（5 flagship），42,190 中文字，64 refs | 已完成；含审核修订 M-01/M-03/S-10 |
| Agent 3 | AI Agent Engineering | `data/agent-engineering.json` | 16 课（5 flagship），48,491 中文字，69 refs | 已完成；16 段 Python 实跑通过 |
| Agent 4 | RAG & Knowledge Retrieval | `data/rag.json` | 12 课（5 flagship），35,137 中文字，50 refs | 已完成；17 段 Python 实跑通过 |
| Agent 5 | Model Training & Alignment | `data/model-training.json` | 15 课（6 flagship），56,692 中文字，69 refs | 已完成；21 段 Python 实跑通过 |
| Agent 6 | AI Infrastructure | `data/infrastructure.json` | 16 课（4 flagship），39,544 中文字，67 refs | 已完成；含审核修订 B-02/M-04/S-05 及额外输出核对修正 |
| Agent 7 | Performance & Cost Optimization | `data/performance.json` | 15 课（4 flagship），42,380 中文字，62 refs | 已完成；含审核修订 S-01 |
| Agent 8 | AI Industry & Research | `data/ai-research.json` | 14 课（4 flagship），43,608 中文字，53 refs | 已完成；含链接反引号修复（71 处）与 S-07 |
| Agent 9 | Frontend Engineer | `index.html`、`assets/css/*`、`assets/js/*`、`assets/images/favicon.svg`、`scripts/build-bundle.mjs`、`docs/frontend.md` | 完整离线 SPA（8 个 JS 模块） | 已完成；含正则转义、skip-link、菜单图标/遮罩/空态、390px Hero、S-02/S-03 与表格加固 |
| Agent 10 | Independent Reviewer | `docs/review-report.md` | 独立审核报告（原报告 + 复审记录） | 已完成初审与复审（结论见报告第 14 节） |

### 课程内容交付统计（修订后）

| 模块 | 课程 | Flagship | 中文字符 | 引用 | 代码围栏 | 公式围栏 | 流程图 | 课程链接 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 01 LLM Fundamentals | 16 | 4 | 42,855 | 63 | 75 | 19 | 16 | 64 |
| 02 Inference Optimization | 16 | 5 | 42,190 | 64 | 92 | 32 | 16 | 152 |
| 03 AI Agent Engineering | 16 | 5 | 48,491 | 69 | 87 | 29 | 16 | 192 |
| 04 RAG & Knowledge Retrieval | 12 | 5 | 35,137 | 50 | 60 | 14 | 12 | 97 |
| 05 Model Training & Alignment | 15 | 6 | 56,692 | 69 | 92 | 35 | 15 | 60 |
| 06 AI Infrastructure | 16 | 4 | 39,544 | 67 | 96 | 32 | 16 | 137 |
| 07 Performance & Cost Optimization | 15 | 4 | 42,380 | 62 | 82 | 29 | 15 | 153 |
| 08 AI Industry & Research | 14 | 4 | 43,608 | 53 | 83 | 31 | 14 | 71 |
| **合计** | **120** | **37** | **350,897** | **497** | **667** | **221** | **120** | **926** |

- 主 Agent 未直接修改任何课程正文或前端实现；所有内容/前端问题均回传原作者 Agent 修订。
- 8 个课程 Agent 的临时构建脚本均放在系统临时目录，交付目录未留下其临时文件；审核 Agent 的临时脚本同样只在系统临时目录。

## 4. 独立审核与修订闭环

独立审核报告（`docs/review-report.md`）原始结论为 **PASS WITH FIXES**：2 项阻塞、5 项主要、10 项次要，另有 1 项审核期间已关闭。主 Agent 将全部阻塞/主要项与可执行的次要项分派修订：

| 编号 | 级别 | 问题摘要 | 责任 Agent | 主 Agent 回归结果 |
|---|---|---|---|---|
| B-01 | 阻塞 | attention-mechanism softmax 数值例错误 | Agent 1 | 已修正为 0.039/0.175/0.786，校验通过 |
| B-02 | 阻塞 | docker image_size TypeError 与预期输出矛盾 | Agent 6 | 已重写并实跑输出 2568/2568/2568/2968 |
| M-01 | 主要 | paged-attention / flash-attention online softmax 递推口径不一致 | Agent 2 | 已统一为每步归一化口径，NumPy 验证与标准 attention 一致 |
| M-02 | 主要 | sampling-and-decoding top-p 在 T=2 的结论与概率矛盾 | Agent 1 | 已改为 T=0.5 保留 2 类、T=2 保留 3 类 |
| M-03 | 主要 | flash-attention IO 数值例口径不一致（“数 GiB/两三个数量级”） | Agent 2 | 已改为同口径约 16 MiB vs 约 128 MiB（约 8×），并说明扩展趋势 |
| M-04 | 主要 | triton 示例缺 import torch | Agent 6 | 已补 import torch、用法与校验注释，并修正第二段 valid=928 |
| M-05 | 主要 | bundle.js 落后于修订后的 JSON | Agent 0 | 已重建，`verify-bundle.mjs` 报告 diffs 0 |
| S-01 | 次要 | flops-and-roofline 面试答案 I* 被斜体误匹配 | Agent 7 | 已改为行内代码（共 13 处同类记号），真实渲染验证通过 |
| S-02 | 次要 | search.highlight 先转义后替换破坏 HTML 实体 | Agent 9 | 已改为原文 split + 逐段转义，17 项单测 + 浏览器验证通过 |
| S-03 | 次要 | 移动端关闭抽屉链接仍可聚焦 | Agent 9 | 已加 visibility:hidden 延迟过渡，390px 验证不可聚焦 |
| S-04 | 次要 | 39 条 related_courses 警告噪声 | Agent 0 | 校验规则收敛为只比较 related 章节与 related_courses；现 0 warning |
| S-05 | 次要 | nccl C++ 缺 cstdlib、非 0 rank id 未初始化说明 | Agent 6 | 已补 include 与分发注释 |
| S-06 | 次要 | attention 预期结果“约 1e-9”实际为 0.0 | Agent 1 | 已改为 0.0 并说明下溢 |
| S-07 | 次要 | reasoning-models 公式行 109 字符 | Agent 8 | 已拆为 3 行，最长 63 字符 |
| S-08 | 次要 | 注册表两条先修跨模块逆序 | Agent 0 | 已写入 README 学习路径提示；注册表保持稳定 |
| S-09 | 次要 | 27 门课 related_courses 全部同模块 | 各课程 Agent（后续迭代） | 记录为已知限制；不影响校验与学习，后续可补充跨模块关联 |
| S-10 | 次要 | inference 模块 16 门 interview 重复###面试问题标题 | Agent 2 | 已删除重复首行，保留 4 个问题小标题 |
| — | 审核期间 | ai-research 71 处 course: 链接被反引号包裹（主 Agent E2E 发现） | Agent 8 | 已全部去除反引号，71 个链接有效 |
| — | 审核期间 | 表格裸竖线 `|V|` 截断（3 门课） | Agent 1 | 已改为 `∣V∣`；校验器新增表格列数检查 |
| — | 主 Agent E2E | 移动端菜单按钮空图标、首课空态缺 prev 类、遮罩盖住顶栏、390px Hero 按钮竖排破版 | Agent 9 | 已修复，E2E 29/29 与截图复核通过 |
| N-01 | 次要（复审新增） | docker 说明“unique_MB 下降而 dup_MB 不变”与代码不符 | Agent 6 | 已改为 dup_MB 取 raw 朴素总和；默认 2568/2568/2568/2968、重复摘要 520/520/2568/920，终检关闭 |
| O-1 | 观察（不计 finding） | flash-attention IO “相对优势放大”措辞不精确 | Agent 2 | 已改为绝对节省按 n² 增长、相对比值从下方趋近 4·B_c/d≈8×，终检核实 |
| O-2 | 观察（不计 finding） | nccl sent 与 theory 在非整除输入时口径差异未说明 | Agent 6 | 已补“仅 S 被 N 整除时严格相等、非整除按补齐 chunk 计数”，终检核实 |
| O-3 | 观察（不计 finding） | 文档节号排版与统计数字同步 | Agent 0 | 已修正节号并同步 350,897 / 42,190 / 39,544，终检核实 |

复审的逐项验证结果与最终结论见 [docs/review-report.md](review-report.md) 第 14 节。**终检结论（§14.7）：PASS —— 阻塞 0 / 主要 0 / 未关闭次要 0**；N-01 与 O-1/O-2/O-3 均已关闭，S-08 按 README 学习路径提示处置，S-09 记录为后续迭代，不阻塞交付；原审核局限（模块 03/04/06–08 未逐字人工复读、行业时点数字未外部核查、硬件相关示例未实机运行、未做真机/读屏实测）仍在 `docs/known-issues.md` 中如实保留。

## 5. 任务板状态与验证记录

- 任务 #1 Phase 1：completed
- 任务 #2 Phase 2 并行内容与前端开发：completed（120 课 + 完整 SPA 落盘）
- 任务 #3 Phase 3 独立技术审核：completed（初审 + 复审记录写入报告）
- 任务 #4 Phase 4 集成与静态校验：completed（校验 0 errors / 0 warnings；bundle diffs 0）
- 任务 #5 Phase 5 浏览器验收与交付：completed（E2E 29/29；README / 分工记录 / 已知问题 / 审核报告齐全）

最终回归命令与结果见 [README 第 6 节](../README.md) 与 `docs/e2e-report.json`。
