# AILearn-X 课程写作与改写指南

> 更新日期：2026-12-17 ｜ 适用范围：模块 01 起的全库课程润色与后续新增课程

## 1. 核心目标（北极星）

让一个**会写 C++、有基本算法思维、但完全不懂 AI 的高中生**，能够从零开始真正理解现代 AI 是怎么工作的。

不是把内容改浅、也不是把 `overview` 写成枯燥的大学教材，而是做到两件事同时成立：
- **好懂、有画面感**：用读者已经熟悉的东西搭桥（函数、数组、`if/else`、循环、调试、旋钮、查表、矩阵乘、复杂度）。
- **准确、不学歪**：知识点、公式、边界条件和数量级必须严谨；如果为了建立直觉用了简化，顺手点一句“严格来说……”。

## 2. 写作五条铁律

1. **先挂钩，再命名**
   每引入一个新概念，先讲“它要解决什么问题 / 像你已经会的东西里的什么”，再给出正式术语。禁止用 5 个还没解释的新词去解释 1 个新词。
2. **控制单段新词配额**
   `overview` 一段话尽量只吃透 1–2 个新核心词。顺带提到的配角名词（如 TF-IDF、逻辑回归）用半句白话点清用途即可，或留到真正讲它的小节再展开。
3. **保留定量锚点与工程代价**
   数量级（如 $10^9 \sim 10^{11}$ 参数、$10^{12}$ token）、张量形状、复杂度和显存/带宽代价一个不丢，但每次出现都顺手翻译成物理或工程直觉。
4. **类比必须“站得住”，别偷换概念**
   - 例如：**「可微」**不要类比成“调试定位哪一行出错”，而要讲清“参数微调一点点，误差平滑变化，而且能算出往哪边调、变多少（斜率/导数）”。
   - 例如：**「正则化」**不要说成“防作弊”，而要讲清“偏好更简单、不那么抖的函数，用一点训练误差换对新数据的稳定性（泛化）”。
   - 例如：**「非线性」**不能只说“没有它会塌缩”，还要讲清正面作用：“把直线空间折弯/分段，原本一刀切不开的数据（如 XOR）才能分开”。
   - 例如：**「反向传播」**不要只甩一句“动态规划复用”，第一次出现时配一个 2 行标量链式法则手算（如 $z = wx,\; L=(z-y)^2$）。
5. **保持原有课程分工，不把 `overview` 改成教科书**
   - `overview`：建立直觉、边界与前后文位置。
   - `motivation`：用具体失败例子讲清“痛点 → 新思路 → 新代价”。
   - `principles`：核心公式、逐符号解释、小数字手算。
   - `architecture` / `implementation` / `practice` / `interview`：保留并强化“看图 → 跑代码 → 改参数观察 → 闭卷自检”的学习闭环。

## 3. 跨课呼应习惯

- 在讲新课开头，用 1–2 句话显式呼应上一课已经立住的概念（例如 `neural-networks` 开头衔接 `ai-ml-dl-foundations` 的 `f(x; θ)`）。
- 遇到后面课程才展开的词，只需轻点一句“后面哪一课会拆开看”，消除读者“我是不是漏了前置知识”的焦虑。
- 优先使用可点击的 `[中文名](course:id)` 内部链接，避免把课程 ID 写成纯反引号文本。

## 4. 改写后自检清单

- [ ] 一个没学过 AI、但会写 C++ 的高中生，第一遍读 `overview` 不会卡在术语墙上吗？
- [ ] 所有比喻是否准确，有没有可能把核心机制带偏？
- [ ] 公式、张量形状、数值例子、数量级是否完全正确且可复核？
- [ ] 原有的 11 节 `id`/`title`、`diagram`、可运行代码、`references` 和 `course:` 链接是否全部保留完好？
- [ ] 改完 JSON 后是否运行了 `node scripts/validate-content.mjs`、`node scripts/build-bundle.mjs`、`node scripts/verify-bundle.mjs`？

## 5. 模块 01（`llm-fundamentals`）改写进度

- [x] 01 `ai-ml-dl-foundations`（已完成初改 + 按 GPT 意见修正 4 处技术表达）
- [x] 02 `neural-networks`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 03 `tokenization`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 04 `embeddings`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 05 `attention-mechanism` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 06 `self-attention` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 07 `multi-head-attention`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 08 `positional-encoding`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 09 `transformer-architecture` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 10 `context-window`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 11 `logits-and-softmax`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 12 `sampling-and-decoding` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 13 `autoregressive-generation`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 14 `encoder-decoder-architectures`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 15 `decoder-only-architecture`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 16 `residual-and-normalization`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）

## 6. 模块 02（`inference-optimization`）改写进度

- [x] 01 `inference-pipeline`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 02 `prefill-and-decode` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 03 `kv-cache` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 04 `prompt-caching`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 05 `prefix-caching`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 06 `paged-attention` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 07 `continuous-batching` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 08 `flash-attention`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 09 `speculative-decoding`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 10 `quantization`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 11 `weight-only-quantization`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 12 `activation-quantization`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 13 `tensor-parallelism`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 14 `pipeline-parallelism`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 15 `context-parallelism`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 16 `disaggregated-prefill-decode`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）

## 7. 模块 03（`agent-engineering`）改写进度

- [x] 01 `agent-fundamentals`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 02 `function-calling`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 03 `tool-use` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 04 `model-context-protocol` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 05 `agent-loop` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 06 `planning`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 07 `reflection`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 08 `multi-agent-systems`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 09 `agent-memory`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 10 `context-engineering` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 11 `context-compression`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 12 `harness-engineering` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 13 `agent-evaluation`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 14 `agent-reliability`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 15 `workflow-orchestration`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 16 `error-recovery`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）

## 8. 模块 04（`rag`）改写进度

- [x] 01 `rag-embeddings`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 02 `vector-databases`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 03 `chunking`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 04 `semantic-search`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 05 `keyword-search`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 06 `hybrid-search` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 07 `rerankers` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 08 `retrieval-pipeline`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 09 `rag-architecture` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 10 `advanced-rag` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 11 `graph-rag`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 12 `retrieval-evaluation` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）

## 9. 模块 05（`model-training`）改写进度

- [x] 01 `training-data`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 02 `data-cleaning`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 03 `pretraining` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 04 `sft`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 05 `post-training` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 06 `rlhf` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 07 `reward-models`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 08 `ppo` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 09 `dpo` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 10 `grpo`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 11 `lora` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 12 `qlora`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 13 `fine-tuning`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 14 `knowledge-distillation`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 15 `mixture-of-experts`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）

## 10. 模块 06（`infrastructure`）改写进度

- [x] 01 `python-for-ai`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 02 `pytorch-internals` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 03 `linux-performance`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 04 `gpu-architecture`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 05 `cuda-basics`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 06 `cuda-programming` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 07 `triton`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 08 `distributed-systems`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 09 `nccl` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 10 `rdma`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 11 `distributed-training` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 12 `distributed-inference`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 13 `docker`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 14 `kubernetes`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 15 `grpc`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 16 `high-performance-computing`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）

## 11. 模块 07（`performance`）改写进度

- [x] 01 `latency`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 02 `ttft`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 03 `tpot`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 04 `tps`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 05 `throughput`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 06 `cache-hit-rate`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 07 `gpu-utilization`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 08 `vram-usage`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 09 `memory-bandwidth`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 10 `flops-and-roofline` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 11 `benchmarking` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 12 `profiling`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 13 `bottleneck-analysis` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 14 `cost-per-token`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 15 `capacity-planning`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）

## 12. 模块 08（`ai-research`）改写进度
- [x] 01 `scaling-laws` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 02 `agi`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 03 `open-source-models`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 04 `closed-source-models`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 05 `multimodal-models`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 06 `vision-language-models`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 07 `reasoning-models` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 08 `test-time-compute` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 09 `synthetic-data`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 10 `ai-safety`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 11 `model-collapse`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 12 `benchmark-contamination` (flagship)（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 13 `emerging-architectures`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
- [x] 14 `paper-reading-method`（已完成 `overview` / `motivation` / `principles` / `architecture` 改写）
