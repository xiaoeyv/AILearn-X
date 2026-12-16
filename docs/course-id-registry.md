# 课程 ID 注册表（Canonical Registry v1.0）

> 本文件由主 Agent（Orchestrator）维护，是课程 ID、归属模块、层级与先修关系的唯一事实来源。课程 Agent 不得新增、删除或改写 ID；如发现知识体系缺漏，在最终交付摘要中报告，由主 Agent 统一处理。

- 模块：8 个
- 课程：120 门
- flagship（深度示范课）：37 门；standard（完整标准课）：83 门

## 学习顺序与字段约定

- 每个模块 JSON 中的 courses 数组必须严格按本表的模块内顺序排列。
- `prerequisites` 必须与本表完全一致（可含跨模块 ID）。
- `related_courses` 选 3–5 个其他课程 ID（不得包含自身，优先跨模块关联；不得重复）。
- flagship 课程需要更深的推导、工程细节、可运行代码与更丰富的引用；standard 课程也必须完整、独立、可学习，禁止占位或重复套话。
- 课程 ID 全局唯一，kebab-case；课程文件内不要重复定义 module_id 以外的模块元数据。

## 01. LLM Fundamentals / 大语言模型基础

- 模块 ID：`llm-fundamentals`；目标文件：`data/llm-fundamentals.json`；课程数：16；flagship：4

| # | ID | Title | 中文名 | 层级 | 难度 | 预计分钟 | 先修 IDs |
|---|---|---|---|---|---|---|---|
| 01 | `ai-ml-dl-foundations` | AI / ML / DL Foundations | AI、机器学习与深度学习 | standard | beginner | 20 | — |
| 02 | `neural-networks` | Neural Networks | 神经网络 | standard | beginner | 30 | `ai-ml-dl-foundations` |
| 03 | `tokenization` | Tokenization | 分词与 Tokenizer | standard | beginner | 30 | `ai-ml-dl-foundations` |
| 04 | `embeddings` | Embeddings | 嵌入表示 | standard | beginner | 30 | `tokenization` |
| 05 | `attention-mechanism` | Attention Mechanism | 注意力机制 | flagship | intermediate | 45 | `embeddings` |
| 06 | `self-attention` | Self-Attention | 自注意力 | flagship | intermediate | 35 | `attention-mechanism` |
| 07 | `multi-head-attention` | Multi-Head Attention | 多头注意力 | standard | intermediate | 30 | `self-attention` |
| 08 | `positional-encoding` | Positional Encoding | 位置编码 | standard | intermediate | 30 | `self-attention` |
| 09 | `transformer-architecture` | Transformer Architecture | Transformer 架构 | flagship | intermediate | 50 | `self-attention`, `multi-head-attention`, `positional-encoding` |
| 10 | `context-window` | Context Window | 上下文窗口 | standard | beginner | 20 | `transformer-architecture` |
| 11 | `logits-and-softmax` | Logits & Softmax | Logits 与 Softmax | standard | beginner | 25 | `transformer-architecture` |
| 12 | `sampling-and-decoding` | Sampling & Decoding | 采样与解码策略 | flagship | intermediate | 40 | `logits-and-softmax` |
| 13 | `autoregressive-generation` | Autoregressive Generation | 自回归生成 | standard | beginner | 25 | `sampling-and-decoding` |
| 14 | `encoder-decoder-architectures` | Encoder-Decoder Architectures | 编码器-解码器架构 | standard | intermediate | 30 | `transformer-architecture` |
| 15 | `decoder-only-architecture` | Decoder-only Architecture | 仅解码器架构 | standard | intermediate | 30 | `transformer-architecture`, `autoregressive-generation` |
| 16 | `residual-and-normalization` | Residual Connections & Normalization | 残差连接与归一化 | standard | intermediate | 25 | `transformer-architecture` |

## 02. Inference Optimization / 推理优化

- 模块 ID：`inference-optimization`；目标文件：`data/inference-optimization.json`；课程数：16；flagship：5

| # | ID | Title | 中文名 | 层级 | 难度 | 预计分钟 | 先修 IDs |
|---|---|---|---|---|---|---|---|
| 01 | `inference-pipeline` | Inference Pipeline | 推理流水线 | standard | beginner | 25 | `decoder-only-architecture`, `autoregressive-generation` |
| 02 | `prefill-and-decode` | Prefill & Decode | 预填充与解码 | flagship | intermediate | 35 | `inference-pipeline` |
| 03 | `kv-cache` | KV Cache | KV 缓存 | flagship | intermediate | 40 | `prefill-and-decode` |
| 04 | `prompt-caching` | Prompt Caching | 提示词缓存 | standard | intermediate | 25 | `kv-cache` |
| 05 | `prefix-caching` | Prefix Caching | 前缀缓存 | standard | advanced | 30 | `prompt-caching`, `kv-cache` |
| 06 | `paged-attention` | PagedAttention | 分页注意力 | flagship | advanced | 45 | `kv-cache` |
| 07 | `continuous-batching` | Continuous Batching | 连续批处理 | flagship | advanced | 40 | `prefill-and-decode` |
| 08 | `flash-attention` | FlashAttention | FlashAttention | flagship | advanced | 45 | `self-attention`, `gpu-architecture` |
| 09 | `speculative-decoding` | Speculative Decoding | 投机解码 | standard | advanced | 35 | `autoregressive-generation`, `sampling-and-decoding` |
| 10 | `quantization` | Quantization | 量化总览 | standard | intermediate | 30 | `neural-networks` |
| 11 | `weight-only-quantization` | Weight-only Quantization | 仅权重量化 | standard | intermediate | 35 | `quantization` |
| 12 | `activation-quantization` | Activation Quantization | 激活量化 | standard | advanced | 35 | `quantization` |
| 13 | `tensor-parallelism` | Tensor Parallelism | 张量并行 | standard | advanced | 40 | `transformer-architecture`, `distributed-systems` |
| 14 | `pipeline-parallelism` | Pipeline Parallelism | 流水线并行 | standard | advanced | 35 | `tensor-parallelism` |
| 15 | `context-parallelism` | Context Parallelism | 上下文并行 | standard | advanced | 35 | `tensor-parallelism`, `flash-attention` |
| 16 | `disaggregated-prefill-decode` | Disaggregated Prefill & Decode | 预填充解码分离 | standard | advanced | 35 | `prefill-and-decode`, `kv-cache` |

## 03. AI Agent Engineering / 智能体工程

- 模块 ID：`agent-engineering`；目标文件：`data/agent-engineering.json`；课程数：16；flagship：5

| # | ID | Title | 中文名 | 层级 | 难度 | 预计分钟 | 先修 IDs |
|---|---|---|---|---|---|---|---|
| 01 | `agent-fundamentals` | Agent Fundamentals | 智能体基础 | standard | beginner | 25 | — |
| 02 | `function-calling` | Function Calling | 函数调用 | standard | intermediate | 30 | `agent-fundamentals` |
| 03 | `tool-use` | Tool Use | 工具使用 | flagship | intermediate | 35 | `function-calling` |
| 04 | `model-context-protocol` | Model Context Protocol (MCP) | 模型上下文协议 | flagship | intermediate | 40 | `tool-use` |
| 05 | `agent-loop` | Agent Loop | 智能体循环 | flagship | intermediate | 40 | `agent-fundamentals`, `function-calling` |
| 06 | `planning` | Planning | 规划 | standard | intermediate | 35 | `agent-loop` |
| 07 | `reflection` | Reflection | 反思与自我修正 | standard | intermediate | 30 | `agent-loop` |
| 08 | `multi-agent-systems` | Multi-Agent Systems | 多智能体系统 | standard | advanced | 40 | `agent-loop`, `planning` |
| 09 | `agent-memory` | Agent Memory | 智能体记忆 | standard | intermediate | 35 | `agent-loop` |
| 10 | `context-engineering` | Context Engineering | 上下文工程 | flagship | intermediate | 45 | `context-window`, `agent-loop` |
| 11 | `context-compression` | Context Compression | 上下文压缩 | standard | advanced | 35 | `context-engineering` |
| 12 | `harness-engineering` | Harness Engineering | Harness 工程 | flagship | advanced | 45 | `agent-loop`, `context-engineering` |
| 13 | `agent-evaluation` | Agent Evaluation | 智能体评估 | standard | intermediate | 35 | `agent-loop` |
| 14 | `agent-reliability` | Agent Reliability | 智能体可靠性 | standard | advanced | 40 | `agent-evaluation`, `tool-use` |
| 15 | `workflow-orchestration` | Workflow Orchestration | 工作流编排 | standard | intermediate | 35 | `agent-loop` |
| 16 | `error-recovery` | Error Recovery | 错误恢复 | standard | intermediate | 30 | `agent-loop`, `tool-use` |

## 04. RAG & Knowledge Retrieval / RAG 与知识检索

- 模块 ID：`rag`；目标文件：`data/rag.json`；课程数：12；flagship：5

| # | ID | Title | 中文名 | 层级 | 难度 | 预计分钟 | 先修 IDs |
|---|---|---|---|---|---|---|---|
| 01 | `rag-embeddings` | Embeddings for Retrieval | 检索嵌入 | standard | beginner | 30 | `embeddings` |
| 02 | `vector-databases` | Vector Databases | 向量数据库 | standard | intermediate | 35 | `rag-embeddings` |
| 03 | `chunking` | Chunking | 文档切分 | standard | beginner | 30 | `rag-embeddings` |
| 04 | `semantic-search` | Semantic Search | 语义检索 | standard | intermediate | 30 | `rag-embeddings`, `vector-databases` |
| 05 | `keyword-search` | Keyword Search | 关键词检索 | standard | beginner | 30 | — |
| 06 | `hybrid-search` | Hybrid Search | 混合检索 | flagship | intermediate | 35 | `semantic-search`, `keyword-search` |
| 07 | `rerankers` | Rerankers | 重排模型 | flagship | intermediate | 35 | `rag-embeddings` |
| 08 | `retrieval-pipeline` | Retrieval Pipeline | 检索流水线 | standard | intermediate | 35 | `chunking`, `hybrid-search`, `rerankers` |
| 09 | `rag-architecture` | RAG Architecture | RAG 架构 | flagship | intermediate | 50 | `retrieval-pipeline`, `context-window` |
| 10 | `advanced-rag` | Advanced RAG | 高级 RAG | flagship | advanced | 45 | `rag-architecture` |
| 11 | `graph-rag` | GraphRAG | GraphRAG | standard | advanced | 40 | `rag-architecture`, `advanced-rag` |
| 12 | `retrieval-evaluation` | Retrieval Evaluation | 检索评估 | flagship | intermediate | 40 | `retrieval-pipeline` |

## 05. Model Training & Alignment / 模型训练与对齐

- 模块 ID：`model-training`；目标文件：`data/model-training.json`；课程数：15；flagship：6

| # | ID | Title | 中文名 | 层级 | 难度 | 预计分钟 | 先修 IDs |
|---|---|---|---|---|---|---|---|
| 01 | `training-data` | Training Data | 训练数据 | standard | beginner | 30 | — |
| 02 | `data-cleaning` | Data Cleaning | 数据清洗 | standard | beginner | 30 | `training-data` |
| 03 | `pretraining` | Pre-training | 预训练 | flagship | intermediate | 45 | `data-cleaning`, `transformer-architecture` |
| 04 | `sft` | Supervised Fine-Tuning (SFT) | 监督微调 | standard | intermediate | 35 | `pretraining` |
| 05 | `post-training` | Post-training | 后训练总览 | flagship | intermediate | 35 | `pretraining`, `sft` |
| 06 | `rlhf` | RLHF | 基于人类反馈的强化学习 | flagship | advanced | 40 | `post-training` |
| 07 | `reward-models` | Reward Models | 奖励模型 | standard | advanced | 35 | `rlhf` |
| 08 | `ppo` | Proximal Policy Optimization (PPO) | 近端策略优化 | flagship | advanced | 45 | `rlhf` |
| 09 | `dpo` | Direct Preference Optimization (DPO) | 直接偏好优化 | flagship | advanced | 40 | `post-training`, `rlhf` |
| 10 | `grpo` | Group Relative Policy Optimization (GRPO) | 组相对策略优化 | standard | advanced | 40 | `ppo` |
| 11 | `lora` | LoRA | 低秩适配 | flagship | intermediate | 40 | `sft` |
| 12 | `qlora` | QLoRA | 量化低秩适配 | standard | advanced | 35 | `lora`, `weight-only-quantization` |
| 13 | `fine-tuning` | Fine-tuning Strategy | 微调策略与选型 | standard | intermediate | 30 | `sft`, `lora` |
| 14 | `knowledge-distillation` | Knowledge Distillation | 知识蒸馏 | standard | intermediate | 35 | `fine-tuning` |
| 15 | `mixture-of-experts` | Mixture of Experts (MoE) | 混合专家模型 | standard | advanced | 40 | `transformer-architecture`, `pretraining` |

## 06. AI Infrastructure / AI 基础设施

- 模块 ID：`infrastructure`；目标文件：`data/infrastructure.json`；课程数：16；flagship：4

| # | ID | Title | 中文名 | 层级 | 难度 | 预计分钟 | 先修 IDs |
|---|---|---|---|---|---|---|---|
| 01 | `python-for-ai` | Python for AI Engineering | AI 工程中的 Python | standard | beginner | 25 | — |
| 02 | `pytorch-internals` | PyTorch Internals | PyTorch 内部机制 | flagship | intermediate | 40 | `python-for-ai` |
| 03 | `linux-performance` | Linux for AI Systems | Linux 系统与性能基础 | standard | beginner | 30 | — |
| 04 | `gpu-architecture` | GPU Architecture | GPU 架构 | standard | beginner | 35 | `linux-performance` |
| 05 | `cuda-basics` | CUDA Basics | CUDA 基础 | standard | intermediate | 35 | `gpu-architecture` |
| 06 | `cuda-programming` | CUDA Programming | CUDA 编程 | flagship | intermediate | 50 | `cuda-basics` |
| 07 | `triton` | Triton | Triton 编程 | standard | intermediate | 35 | `cuda-programming` |
| 08 | `distributed-systems` | Distributed Systems | 分布式系统基础 | standard | intermediate | 35 | — |
| 09 | `nccl` | NCCL | NCCL 集合通信 | flagship | advanced | 40 | `gpu-architecture`, `distributed-systems` |
| 10 | `rdma` | RDMA | RDMA 网络 | standard | advanced | 35 | `nccl` |
| 11 | `distributed-training` | Distributed Training | 分布式训练 | flagship | advanced | 45 | `pytorch-internals`, `nccl`, `distributed-systems` |
| 12 | `distributed-inference` | Distributed Inference | 分布式推理 | standard | advanced | 40 | `tensor-parallelism`, `pipeline-parallelism`, `distributed-systems` |
| 13 | `docker` | Docker | 容器化 | standard | beginner | 25 | `linux-performance` |
| 14 | `kubernetes` | Kubernetes for AI | Kubernetes 与 AI 集群 | standard | intermediate | 40 | `docker` |
| 15 | `grpc` | gRPC | gRPC 服务通信 | standard | intermediate | 30 | `distributed-systems` |
| 16 | `high-performance-computing` | High Performance Computing | 高性能计算 | standard | advanced | 35 | `gpu-architecture`, `rdma` |

## 07. Performance & Cost Optimization / 性能与成本优化

- 模块 ID：`performance`；目标文件：`data/performance.json`；课程数：15；flagship：4

| # | ID | Title | 中文名 | 层级 | 难度 | 预计分钟 | 先修 IDs |
|---|---|---|---|---|---|---|---|
| 01 | `latency` | Latency | 延迟 | standard | beginner | 25 | `inference-pipeline` |
| 02 | `ttft` | Time to First Token (TTFT) | 首 Token 延迟 | flagship | intermediate | 35 | `latency`, `prefill-and-decode` |
| 03 | `tpot` | Time per Output Token (TPOT) | 每输出 Token 时间 | standard | intermediate | 30 | `ttft`, `kv-cache` |
| 04 | `tps` | Tokens per Second (TPS) | 每秒 Token 数 | standard | beginner | 25 | `latency` |
| 05 | `throughput` | Throughput | 吞吐量 | standard | intermediate | 35 | `tps`, `continuous-batching` |
| 06 | `cache-hit-rate` | Cache Hit Rate | 缓存命中率 | standard | intermediate | 30 | `kv-cache`, `prompt-caching` |
| 07 | `gpu-utilization` | GPU Utilization | GPU 利用率 | standard | intermediate | 35 | `gpu-architecture` |
| 08 | `vram-usage` | VRAM Usage | 显存占用 | standard | intermediate | 35 | `kv-cache`, `gpu-architecture` |
| 09 | `memory-bandwidth` | Memory Bandwidth | 显存带宽 | standard | intermediate | 35 | `vram-usage`, `gpu-architecture` |
| 10 | `flops-and-roofline` | FLOPS & Roofline Model | 算力与 Roofline 模型 | flagship | advanced | 45 | `memory-bandwidth`, `gpu-architecture` |
| 11 | `benchmarking` | LLM Benchmarking | 推理性能压测 | flagship | intermediate | 35 | `throughput`, `ttft` |
| 12 | `profiling` | Profiling | 性能剖析 | standard | intermediate | 40 | `pytorch-internals`, `benchmarking` |
| 13 | `bottleneck-analysis` | Bottleneck Analysis | 瓶颈分析 | flagship | advanced | 40 | `profiling`, `flops-and-roofline` |
| 14 | `cost-per-token` | Cost per Token | 每 Token 成本 | standard | intermediate | 35 | `latency`, `throughput` |
| 15 | `capacity-planning` | Capacity Planning | 容量规划 | standard | advanced | 45 | `throughput`, `cost-per-token` |

## 08. AI Industry & Research / AI 行业与前沿研究

- 模块 ID：`ai-research`；目标文件：`data/ai-research.json`；课程数：14；flagship：4

| # | ID | Title | 中文名 | 层级 | 难度 | 预计分钟 | 先修 IDs |
|---|---|---|---|---|---|---|---|
| 01 | `scaling-laws` | Scaling Laws | 缩放定律 | flagship | intermediate | 40 | `pretraining` |
| 02 | `agi` | AGI | 通用人工智能 | standard | beginner | 25 | — |
| 03 | `open-source-models` | Open Source Models | 开源模型生态 | standard | beginner | 25 | — |
| 04 | `closed-source-models` | Closed Source Models | 闭源模型与 API 生态 | standard | beginner | 25 | — |
| 05 | `multimodal-models` | Multimodal Models | 多模态模型 | standard | intermediate | 35 | `transformer-architecture` |
| 06 | `vision-language-models` | Vision-Language Models | 视觉语言模型 | standard | intermediate | 40 | `multimodal-models` |
| 07 | `reasoning-models` | Reasoning Models | 推理模型 | flagship | advanced | 45 | `post-training`, `autoregressive-generation` |
| 08 | `test-time-compute` | Test-Time Compute | 测试时计算 | flagship | advanced | 40 | `reasoning-models` |
| 09 | `synthetic-data` | Synthetic Data | 合成数据 | standard | intermediate | 35 | `training-data` |
| 10 | `ai-safety` | AI Safety | AI 安全与对齐 | standard | intermediate | 40 | `post-training`, `rlhf` |
| 11 | `model-collapse` | Model Collapse | 模型崩溃 | standard | advanced | 35 | `synthetic-data` |
| 12 | `benchmark-contamination` | Benchmark Contamination | 基准污染 | flagship | advanced | 30 | `benchmarking` |
| 13 | `emerging-architectures` | Emerging Architectures | 新兴架构 | standard | advanced | 40 | `transformer-architecture`, `flash-attention`, `mixture-of-experts` |
| 14 | `paper-reading-method` | Research Paper Reading | 论文阅读方法 | standard | beginner | 25 | — |
