# AILearn-X · 架构说明

> 版本：1.0 ｜ 维护者：Agent 0 / Orchestrator ｜ 更新日期：2026-12-17

## 1. 目标与约束

AILearn-X 是一个**零后端、零外网依赖、可离线运行**的个人 AI 技术学习系统。面向具备 C++、算法和软件工程经验的学习者，强调第一性原理、工程实现和可验证的评估。

设计约束：

- 仅使用原生 HTML、CSS、JavaScript（无 React/Vue、无构建步骤、无第三方 CDN、无外部字体）。
- 课程数据与 UI 完全分离：新增或完善一门课程只需编辑 `data/<module>.json`，必要时重新生成离线 bundle。
- 课程数量不写死在前端：所有模块、课程、计数均由数据驱动。
- 所有学习状态保存在浏览器 LocalStorage，不上传任何数据。
- 站点既能通过静态服务器运行，也能直接双击 `index.html` 通过 `file://` 运行。

## 2. 目录与文件所有权

```text
AILearn-X/
├── index.html                     # Frontend Engineer：单页应用外壳
├── assets/
│   ├── css/                       # Frontend Engineer：设计令牌、布局、课程排版、响应式
│   ├── js/                        # Frontend Engineer：数据加载、路由、渲染、状态、搜索、Markdown
│   └── images/                    # Frontend Engineer：SVG favicon / 品牌图形（本地资源）
├── data/
│   ├── manifest.json              # Orchestrator：站点信息、模块顺序、难度、文件索引
│   ├── bundle.js                  # Orchestrator：由脚本从 JSON 生成的 file:// 离线回退数据
│   ├── llm-fundamentals.json      # Agent 1 独有
│   ├── inference-optimization.json# Agent 2 独有
│   ├── agent-engineering.json     # Agent 3 独有
│   ├── rag.json                   # Agent 4 独有
│   ├── model-training.json        # Agent 5 独有
│   ├── infrastructure.json        # Agent 6 独有
│   ├── performance.json           # Agent 7 独有
│   └── ai-research.json           # Agent 8 独有
├── scripts/
│   ├── build-bundle.mjs           # Frontend Engineer：生成 data/bundle.js
│   ├── validate-content.mjs       # Orchestrator：内容与引用完整性校验
│   └── e2e.mjs                    # Orchestrator：浏览器端到端验收
├── docs/
│   ├── architecture.md            # 本文件（Orchestrator）
│   ├── content-schema.md          # 课程数据规范（Orchestrator + Frontend 接口契约）
│   ├── course-id-registry.md      # 120 个课程 ID 与顺序（Orchestrator）
│   ├── frontend.md                # Frontend Engineer：前端实现与加载接口说明
│   ├── review-report.md           # Agent 10 / Independent Reviewer：独立审核报告
│   ├── agent-assignments.md       # Orchestrator：Agent 分工、边界与交付摘要
│   └── known-issues.md            # Orchestrator：已知问题与后续扩展说明
└── README.md                      # Orchestrator
```

**并发写规则**：每个文件同一时间只允许一个 Agent 写入。课程 Agent 只写自己的模块 JSON；审核 Agent 只写 `docs/review-report.md`；主 Agent 负责集成、脚本、交付文档。发现问题由主 Agent 回传原作者修订。

## 3. Agent 团队与职责

| Agent | 角色 | 写入范围 | 交付 |
|---|---|---|---|
| Agent 0 | Orchestrator | manifest、docs（除 frontend/review）、scripts、README | 架构、集成、验收 |
| Agent 1 | LLM Fundamentals | `data/llm-fundamentals.json` | 16 门课程（4 flagship） |
| Agent 2 | Inference Optimization | `data/inference-optimization.json` | 16 门课程（5 flagship） |
| Agent 3 | AI Agent Engineering | `data/agent-engineering.json` | 16 门课程（5 flagship） |
| Agent 4 | RAG & Knowledge Retrieval | `data/rag.json` | 12 门课程（5 flagship） |
| Agent 5 | Model Training & Alignment | `data/model-training.json` | 15 门课程（6 flagship） |
| Agent 6 | AI Infrastructure | `data/infrastructure.json` | 16 门课程（4 flagship） |
| Agent 7 | Performance & Cost Optimization | `data/performance.json` | 15 门课程（4 flagship） |
| Agent 8 | AI Industry & Research | `data/ai-research.json` | 14 门课程（4 flagship） |
| Agent 9 | Frontend Engineer | `index.html`、`assets/**`、`scripts/build-bundle.mjs`、`docs/frontend.md` | 完整离线 SPA |
| Agent 10 | Independent Reviewer | `docs/review-report.md` | 独立审核报告与问题清单 |

课程 Agent 的上下文彼此独立，只向主 Agent 返回简短交付摘要（课程数、flagship 列表、自检结果、遗留问题），不把课程正文回传主 Agent。审核 Agent 不直接重写课程，只提交问题清单；主 Agent 将问题分派给原作者修订并复验。

## 4. 数据流

```text
manifest.json ──▶ AcademyData.load() ──▶ 归一化课程索引（id → course, course → module）
                              │
        fetch(data/manifest.json) + fetch(data/<module>.json)
                              │ 失败（如 file:// 或缺失）时整体回退
                              ▼
                 data/bundle.js → window.__ALX_BUNDLE__
                              │
                              ▼
  Router (#/ , #/module/:id , #/course/:id) ──▶ Views ──▶ MarkdownRenderer
                              │
                              ▼
            LearningStore（LocalStorage: alx:v1:state）
```

### 4.1 加载接口（前端实现契约）

```js
// 全局命名空间：window.Academy
const data = await Academy.data.load();
// data = {
//   manifest,                         // manifest.json 对象
//   modules: [ { ...manifestModule, courses: [course...], courseCount } ],
//   courses: [course...],             // 按 manifest 模块顺序 + 模块内顺序展平
//   byId: Map<courseId, course>,
//   moduleById: Map<moduleId, module>,
//   source: 'fetch' | 'bundle'
// }
```

加载策略：先尝试 `fetch('data/manifest.json')`，再并行 `fetch(module.file)`；全部成功则使用网络/本地服务器数据（`source: 'fetch'`）。任一请求失败、JSON 解析失败或 `location.protocol === 'file:'` 时，改为注入 `data/bundle.js` 并读取 `window.__ALX_BUNDLE__`（`source: 'bundle'`）。bundle 不存在或无效时展示带操作指引的错误态，不得白屏。

### 4.2 路由

- `#/`：首页（欢迎、总进度、八大模块、最近学习、收藏、搜索入口）
- `#/module/:moduleId`：模块概览（模块目标、课程列表、模块进度）
- `#/course/:courseId`：三栏课程页（左侧导航树、中间正文、右侧目录与阅读进度）
- `#/progress`：全部课程进度总览（可选实现，若实现须可用）
- 未知路由或未知 ID：友好的 404 视图，提供返回首页入口；不得抛未捕获异常。

### 4.3 状态模型（LocalStorage）

- 键：`alx:v1:state`（唯一状态键）；主题也可镜像到 `document.documentElement.dataset.theme`。
- 结构：

```json
{
  "version": 1,
  "completed": { "kv-cache": "2026-12-17T08:00:00.000Z" },
  "bookmarks": ["kv-cache"],
  "notes": { "kv-cache": { "text": "...", "updatedAt": "2026-12-17T08:01:00.000Z" } },
  "recent": [{ "courseId": "kv-cache", "visitedAt": "2026-12-17T08:02:00.000Z", "progress": 0.42 }],
  "preferences": { "theme": "system" }
}
```

- `completed`：已学习标记；取消标记时删除键。总进度 = 已完成课程数 / 总课程数（分母来自数据，不写死）。
- `recent`：按最近访问倒序、去重，最多保留 12 条；`progress` 为 0–1 的正文滚动阅读进度。
- `notes`：按课程保存个人笔记；输入防抖保存，提供保存状态提示（如“已保存”），空笔记可保留但不计入统计。
- `bookmarks`：收藏课程 ID 列表；渲染时过滤未知 ID。
- LocalStorage 不存在、损坏、超出配额时：降级为内存状态并提示用户，不阻塞浏览。
- 所有用户输入（搜索词、笔记）渲染时必须转义；课程 JSON 按可信本地内容处理，但 Markdown 渲染器仍不得执行内联脚本或事件属性。

### 4.4 搜索

本地即时搜索，数据来自加载后的课程索引，不依赖外部服务。检索字段：`title`、`title_zh`、`summary`、`tags`、`module` 中英文名、`sections[].title` 与正文纯文本。支持中英文、大小写不敏感、多关键词 AND，结果按字段权重排序并高亮命中词，标注所属模块。支持键盘：`Ctrl/Cmd + K` 或 `/` 打开，`Esc` 关闭，方向键选择，`Enter` 跳转。空查询展示全部模块入口或推荐课程；无结果展示空态。

### 4.5 离线运行与 bundle

`node scripts/build-bundle.mjs` 读取 `data/manifest.json` 及所有模块 JSON，生成 `data/bundle.js`：

```js
window.__ALX_BUNDLE__ = { "__generated": true, "generatedAt": "...", "manifest": {...}, "modules": { "llm-fundamentals": {...}, ... } };
```

bundle.js 是生成的离线回退副本，**不是**手写内容源；用静态服务器（如 `python -m http.server 4173`）运行时优先读取独立 JSON，修改课程 JSON 后无需重建即可生效；直接双击 `index.html` 时需要重新生成 bundle。

## 5. 视觉与交互系统

- 风格：参考 Linear / Vercel / Notion / Stripe Dashboard 的克制编辑感——暖白纸面背景、墨色文字、细边框、低饱和模块强调色、极少阴影、无廉价渐变。
- 字体：系统无衬线字体栈（Inter 不可用时回退 Segoe UI / PingFang SC / Microsoft YaHei）；代码用 ui-monospace / Cascadia Code / Consolas。公式、代码、图表均在本地渲染。
- 浅色与深色主题：通过 `data-theme="light|dark"` 切换 CSS 令牌；默认跟随系统，可手动切换并持久化；首屏避免主题闪烁。
- 桌面端（≥ 1180px）：顶部栏高 60px；课程页三栏为 260px / 自适应正文（最大约 780px）/ 240px；右侧目录 sticky。
- 平板（900–1179px）：隐藏右侧栏或折叠为顶部“目录”弹出层；保留左侧导航（可折叠抽屉）。
- 移动端（< 900px）：左侧导航改为抽屉（带遮罩与 Esc 关闭）；课程页单栏；底部或文章顶部提供“目录”按钮；所有交互目标 ≥ 40px。
- 图标：本地内联 SVG symbol，不引入图标库。
- 动效：仅用于状态过渡（150–220ms），尊重 `prefers-reduced-motion`。
- 无障碍：语义化 landmark、skip link、可见 focus-visible、按钮 aria-label / aria-pressed、搜索弹窗 `role="dialog" aria-modal="true"` 与焦点管理、深色对比度满足 WCAG AA。

## 6. 内容渲染约定

课程正文是受限 Markdown 子集（详见 `docs/content-schema.md`）：标题（###）、段落、列表、表格、引用、代码围栏（python/cpp/bash/json/text 等）、公式围栏（math，LaTeX，由本地 KaTeX 渲染）、流程图围栏（diagram）、行内代码、粗体、斜体、链接。渲染器必须先转义 HTML，再解析；禁止 `innerHTML` 注入未经转义的文本。链接统一 `target="_blank" rel="noopener noreferrer"`。代码块提供复制按钮（可选）和语言标签。

## 7. 维护与扩展流程

1. 修改 `data/<module>.json` 中目标课程；保持 `id` 不变（避免破坏收藏、进度、笔记关联）。
2. 新增课程：先在注册表分配全局唯一 ID 并追加到对应模块 JSON；在 `manifest` 无需登记课程（计数自动计算）；关联 ID 必须存在。
3. 运行 `node scripts/validate-content.mjs` 检查结构、ID、引用。
4. 通过静态服务器运行时立即生效；需要 `file://` 直接打开时运行 `node scripts/build-bundle.mjs`。
5. 添加新模块时在 `manifest.json` 的 `modules` 增加条目并保证文件存在，前端无需改代码（图标键使用已有集合或回退图标）。
