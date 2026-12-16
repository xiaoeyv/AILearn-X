# 前端实现说明（Frontend v1.0）

> 维护者：Agent 9 / Frontend Engineer ｜ 更新日期：2026-12-17
> 契约来源：`docs/architecture.md`、`docs/content-schema.md`、`data/manifest.json`。

## 1. 交付文件

| 文件 | 作用 |
|---|---|
| `index.html` | 单页应用外壳、内联 SVG 图标 symbol、首屏主题脚本、脚本加载顺序 |
| `assets/css/base.css` | 设计令牌（浅/深色）、reset、通用控件、进度条、状态盒、Toast |
| `assets/css/layout.css` | 顶栏、首页、模块页、课程页三栏、进度总览、搜索弹窗、Markdown 排版 |
| `assets/css/responsive.css` | ≥1180 / 900–1179 / <900 / <600 断点、深色细节 |
| `assets/images/favicon.svg` | 本地 SVG favicon |
| `assets/js/util.js` | 转义、图标、防抖、日期/时长/难度格式化、Toast |
| `assets/js/data.js` | `Academy.data.load()`，fetch 优先 + bundle 回退 + 归一化索引 |
| `assets/js/store.js` | `Academy.store`，LocalStorage 状态与内存降级 |
| `assets/js/markdown.js` | `Academy.markdown`，受限 Markdown 子集渲染器 |
| `assets/vendor/katex/` | 本地化的 KaTeX 0.16.11（CSS / JS / 字体），渲染 `math` 围栏 |
| `assets/js/search.js` | `Academy.search`，本地索引、多关键词 AND、权重排序、高亮 |
| `assets/js/router.js` | `Academy.router`，hash 路由解析与分发 |
| `assets/js/views.js` | `Academy.views`，首页/模块/课程/进度/404/加载/错误视图 |
| `assets/js/app.js` | `Academy.app`，初始化、渲染、阅读进度、笔记、搜索弹窗、事件委托 |
| `scripts/build-bundle.mjs` | 生成 `data/bundle.js` |
| `docs/frontend.md` | 本文件 |

脚本全部为**经典脚本**（非 ES module），按依赖顺序加载并挂载到 `window.Academy`，因此 `file://` 直接打开不会因为模块 CORS 失败。

## 2. `window.Academy` 命名空间

```text
Academy.util       escapeHtml / escapeRegex / icon / clamp / debounce / formatWhen / formatMinutes / difficultyLabel / toast / qs / qsa
Academy.data       load() / reset() / normalize(manifest, moduleMap, source)
Academy.store      init / get / subscribe / applyTheme / cycleTheme / isCompleted / toggleComplete / completionCount /
                   bookmarks / isBookmarked / toggleBookmark / getNote / setNote / noteCount / recent / progressOf / touchRecent
Academy.markdown   render(content, idPrefix, byId) -> { html, headings } / inline(text) / escapeHtml
Academy.search     build(data) / query(index, q, limit) / highlight(text, terms) / stripMarkdown(s)
Academy.router     parse() / go(path) / start(handler)
Academy.views      home / module / course / progress / notFound / loading / fatal -> { html, title, toc? }
Academy.app        init / render(route, preserveScroll) / openSearch / closeSearch / getData
```

## 3. 数据加载契约

`Academy.data.load()` 返回（并缓存）符合架构 4.1 的对象：

```js
const data = await Academy.data.load();
// { manifest, modules, courses, byId: Map, moduleById: Map, source: 'fetch' | 'bundle' }
```

- `modules`：`manifest.modules` 的副本，附加 `courses` 与 `courseCount`，按 `order` 排序。
- `courses`：按模块顺序与模块内顺序展平；每门课附加 `_module`（模块对象引用）、`moduleTitle`、`moduleTitleZh`、`moduleAccent`、`orderInModule`，供搜索与视图使用，不改动原始 JSON 字段。
- `byId` / `moduleById` 为 `Map`。

加载策略：

1. `location.protocol !== 'file:'` 时先 `fetch('data/manifest.json')`，再并行 `fetch(m.file)`；全部 `res.ok` 且 JSON 合法、每个模块都有 `courses` 数组才算成功（`source: 'fetch'`）。
2. 任一请求失败、解析失败、结构不完整，或 `file:` 协议，则动态插入 `<script src="data/bundle.js">` 并读取 `window.__ALX_BUNDLE__`（`source: 'bundle'`）。
3. bundle 不存在或无效时抛出 `code === 'NO_DATA'` 的错误，由 `views.fatal()` 展示带操作指引的错误态，不白屏；提供「重新加载」按钮。

页脚显示当前数据来源（独立 JSON / 离线 bundle.js）。

## 4. 路由

| Hash | 视图 |
|---|---|
| `#/`（或空） | 首页 |
| `#/module/:moduleId` | 模块概览 |
| `#/course/:courseId` | 三栏课程页 |
| `#/progress` | 全部课程进度总览 |
| 其他 / 未知 ID | 友好 404（附模块入口与搜索入口） |

`hashchange` 驱动重渲染；目录锚点使用 `data-toc` + `preventDefault()` + `scrollIntoView`，不会污染路由 hash。

## 5. 状态模型

唯一键 `alx:v1:state`，结构见架构 4.3。实现要点：

- `init()` 先探测 LocalStorage 可用性并清洗/合并解析结果；损坏或不可用时降级为内存状态并通过 Toast 提示，不阻塞浏览；写入抛错（配额等）同样降级。
- `completed` 以 ISO 时间记值，取消时删除键；总进度分母取自 `data.courses.length`，首页/进度页只统计存在于 `byId` 的 ID。
- `bookmarks`、`recent` 渲染时过滤未知 ID；`recent` 去重、倒序、最多 12 条。
- `notes` 为 `{ text, updatedAt }`；输入 600ms 防抖保存并显示「保存中… / 已保存」，切换路由前 flush，空笔记不计入统计。
- `preferences.theme` 为 `system | light | dark`；`document.documentElement.dataset.theme` 始终是解析后的 `light|dark`。`index.html` 头部内联脚本在样式加载前确定主题，避免首屏闪烁；系统主题变化会实时跟随。
- 所有用户输入（搜索词、笔记）渲染前一律 `escapeHtml`；课程 JSON 按可信本地内容处理，但视图字段与 Markdown 文本仍全部转义。

## 6. Markdown 子集渲染器

`Academy.markdown.render(content, idPrefix, byId)` 按行分块解析，返回 `{ html, headings }`，`headings` 供右侧目录使用。

支持：`###` 小标题、段落（空行分隔，段内换行渲染为 `<br>`）、`- ` / `1. ` 列表、GFM 管道表格（含分隔行）、`> ` 引用 callout、`**粗体**`、`*斜体*`、行内代码、`$...$` 行内公式（KaTeX）、外部链接、`course:id` 课程链接，以及 `python/cpp/bash/json/text/math/diagram` 三反引号围栏。

安全约定：

- 先 `escapeHtml` 再解析；行内代码与链接先转为占位符，主体转义后再恢复为已生成的白名单 HTML，不会执行内联脚本或事件属性。
- 链接仅允许 `https?://` 与 `course:` 两种形式；课程 ID 会与 `data.byId` 核对，失效则退化为纯文本；外部链接统一 `target="_blank" rel="noopener noreferrer"`。
- 代码块带语言标签与复制按钮（`navigator.clipboard`，失败时回退 `execCommand`）；`math` 围栏的 LaTeX 交给本地 KaTeX 以 `displayMode` 渲染为公式卡片（解析失败时回退为原文 `<pre>`）；正文中的 `$...$` 行内 LaTeX 在 `inline()` 中以行内模式渲染（解析失败时回退为行内代码）；`diagram` 渲染为等宽流程图卡片，两者均不执行代码高亮。表格按表头与数据行的最大列数渲染，多余列保留、缺列补空单元格。

## 7. 搜索

`Academy.search.build(data)` 建立每门课的加权字段索引：标题中英（12）、tags（7）、模块中英名（6）、summary（5）、学习目标与章节标题（4）、章节正文纯文本（1）。`query(index, q, limit)` 对多关键词做 AND、按累计权重排序（长正文每词最多计一次，避免刷分），`highlight()` 对原始文本按命中词分段，逐段转义后仅用 `<mark>` 包裹命中片段（不破坏 HTML 实体，搜索 &、<、>、amp、quot 安全，且不会误命中转义产生的实体文本）。

交互：`Ctrl/Cmd + K` 或 `/` 打开、`Esc` 关闭、`↑↓` 选择、`Enter` 跳转；弹窗 `role="dialog" aria-modal="true"`，带焦点恢复与 Tab 焦点循环；空查询展示推荐课程与全部模块入口；无结果展示空态。

## 8. 视觉、响应式与无障碍

- 暖白纸面 + 墨色文字 + 细边框 + 低饱和模块强调色，无外部字体/图标/CDN；系统字体栈与本地内联 SVG symbol。
- ≥1180px：顶栏 60px，课程页 `260px / 自适应正文（≤780px）/ 240px`，右侧目录 sticky。
- 900–1179px：隐藏右侧栏，目录折叠为文章顶部 `<details>` 弹出层；保留左侧导航。
- <900px：左侧导航改为带遮罩的抽屉（Esc / 遮罩关闭；关闭态 `visibility: hidden` 在过渡结束后生效，隐藏链接不可 Tab 聚焦；打开时立即可见），课程页单栏，交互目标 ≥40px。
- 语义化 landmark、skip link、`focus-visible`、按钮 `aria-label` / `aria-pressed`、`aria-current`、进度条 `role="progressbar"`、Toast `aria-live`、`prefers-reduced-motion`；动效仅 180ms 状态过渡。

## 9. 课程页交互

左侧导航树展开当前模块全部课程并标记当前/已完成；正文含课程头、学习目标、11 节正文、上一课/下一课、个人笔记、参考资料；右侧含目录、阅读进度与快捷键提示。

阅读进度基于 `#article-body` 的几何位置计算（0–1），滚动时以 rAF 节流更新进度条并高亮当前目录项，700ms 防抖写入 `recent[].progress`，离开页面时补写一次。

## 10. 运行与扩展

```bash
# 静态服务器（优先读取独立 JSON，改课程 JSON 后刷新即生效）
python -m http.server 4173
# 或任意静态服务器，访问 /index.html

# 需要 file:// 双击打开时，先生成离线回退数据
node scripts/build-bundle.mjs
```

`build-bundle.mjs` 读取 `data/manifest.json` 与 `modules[].file` 指向的全部模块 JSON，输出 `window.__ALX_BUNDLE__ = { __generated, generatedAt, manifest, modules }`；任一文件缺失即报错退出且不写坏产物。`data/bundle.js` 是生成物，不是手写内容源。

新增模块只需在 manifest 增加条目并补齐 JSON，前端代码无需修改：模块数、课程数、计数、导航树与图标（未知 icon 回退 `folder`）全部数据驱动。修改课程时保持 `id` 不变即可保留收藏、进度与笔记关联。

## 11. 自检清单

- [x] `node --check` 通过全部 `assets/js/*.js` 与 `scripts/build-bundle.mjs`。
- [x] 临时脚本校验：Markdown 渲染器的转义、链接白名单、表格/围栏/列表/引用；`data.normalize` 展平与 Map 索引；`search.query` 多关键词 AND 与高亮；`router.parse` 各路由；`store` 状态读写与降级。
- [x] 无框架、无 CDN、无外部字体、无构建步骤；经典脚本可在 `file://` 运行。
