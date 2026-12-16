#!/usr/bin/env node
/* AILearn-X 端到端验收：真实 Chrome + 本地静态服务器 + 移动/平板/离线 file:// */
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = path.join(ROOT, 'docs', 'screenshots');
await fs.mkdir(SHOTS, { recursive: true });

function loadPlaywright() {
  const bases = [path.join(ROOT, 'package.json'), 'C:/Users/24910/package.json', path.join(process.cwd(), 'package.json')];
  for (const b of bases) {
    try { return createRequire(b)('playwright-core'); } catch (e) { /* try next */ }
  }
  throw new Error('未找到 playwright-core；请设置 PLAYWRIGHT_CORE_PATH 或在含 playwright-core 的环境中运行。');
}
const { chromium } = loadPlaywright();
async function chromePath() {
  const candidates = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].filter(Boolean);
  for (const p of candidates) { try { await fs.access(p); return p; } catch (e) { /* next */ } }
  return undefined;
}

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.md': 'text/markdown; charset=utf-8' };
const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    let rel = decodeURIComponent(u.pathname);
    if (rel === '/' || rel === '') rel = '/index.html';
    const file = path.resolve(ROOT, '.' + rel);
    if (!file.startsWith(ROOT)) { res.writeHead(403); res.end('forbidden'); return; }
    const buf = await fs.readFile(file);
    res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(buf);
  } catch (e) { res.writeHead(404, { 'content-type': 'text/plain' }); res.end('not found'); }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const BASE = 'http://127.0.0.1:' + server.address().port;

const results = [];
let currentErrors = [];
let externalRequests = [];
function attachWatch(page, originPrefix) {
  page.on('pageerror', (err) => currentErrors.push('pageerror: ' + err.message));
  page.on('console', (msg) => { if (msg.type() === 'error') currentErrors.push('console: ' + msg.text()); });
  page.on('request', (req) => { const u = req.url(); if (!u.startsWith(originPrefix) && !u.startsWith('data:') && !u.startsWith('blob:')) externalRequests.push(u); });
  page.on('requestfailed', (req) => currentErrors.push('requestfailed: ' + req.url() + ' ' + (req.failure() ? req.failure().errorText : '')));
}
function assert(cond, msg) { if (!cond) throw new Error(msg); }
async function check(name, fn) {
  currentErrors = [];
  try { await fn(); results.push({ name, status: 'pass' }); console.log('PASS  ' + name); }
  catch (e) { results.push({ name, status: 'fail', error: e.message }); console.log('FAIL  ' + name + ' :: ' + e.message); }
  if (currentErrors.length) {
    const errs = [...new Set(currentErrors)];
    results.push({ name: name + ' / 控制台与资源错误', status: 'fail', error: errs.join(' | ') });
    console.log('FAIL  ' + name + ' / 控制台与资源错误 :: ' + errs.slice(0, 3).join(' | '));
    currentErrors = [];
  } else results.push({ name: name + ' / 无控制台错误', status: 'pass' });
}
async function waitReady(page) {
  await page.waitForFunction(() => !!(window.Academy && window.Academy.app && window.Academy.app.getData && window.Academy.app.getData()), null, { timeout: 15000 });
}
async function goCourse(page, id, titleZh) {
  await page.evaluate((cid) => { location.hash = '#/course/' + cid; }, id);
  await page.waitForFunction((arg) => { const t = document.querySelector('.course-title'); return location.hash === '#/course/' + arg.id && t && t.textContent.trim() === arg.title && document.querySelectorAll('.section-block').length === 11; }, { id, title: titleZh }, { timeout: 8000 });
}
async function openSearch(page, query) {
  await page.keyboard.press('Control+k');
  await page.waitForFunction(() => { const m = document.getElementById('search-modal'); return m && !m.hidden; });
  await page.fill('#search-input', query);
  await page.waitForTimeout(80);
}

const browser = await chromium.launch({ executablePath: await chromePath(), headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: 'light' });
const page = await ctx.newPage();
attachWatch(page, BASE);
await page.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
await waitReady(page);

await check('首页展示：标题、欢迎区、8 个模块、总进度、数据加载', async () => {
  await page.waitForSelector('.hero');
  assert((await page.title()).includes('AILearn-X'), '页面标题缺失');
  assert((await page.locator('.hero h1').innerText()).length > 4, '首页主标题为空');
  assert((await page.locator('.module-card').count()) === 8, '模块卡片不是 8 个');
  const overall = await page.locator('.overall strong').innerText();
  assert(overall.includes('0%') && overall.includes('0 / 120'), '初始总进度应为 0% · 0 / 120，实际: ' + overall);
  const info = await page.evaluate(() => { const d = Academy.app.getData(); return { source: d.source, courses: d.courses.length, modules: d.modules.length, footer: document.getElementById('footer-source').textContent }; });
  assert(info.source === 'fetch', '静态服务器应使用 fetch 数据源，实际: ' + info.source);
  assert(info.courses === 120 && info.modules === 8, '课程/模块数量不正确');
  assert(info.footer.includes('独立 JSON'), '页脚数据来源提示缺失');
  assert(await page.locator('.list-empty').count() >= 2, '最近学习/收藏空态缺失');
  await page.screenshot({ path: path.join(SHOTS, 'home-desktop.png'), fullPage: true });
});

await check('模块导航：首页 → 模块页 → 课程页', async () => {
  await page.evaluate(() => { location.hash = '#/'; });
  await page.waitForSelector('.module-card');
  await page.locator('.module-card').first().click();
  await page.waitForSelector('.module-hero');
  assert(page.url().endsWith('#/module/llm-fundamentals'), '未跳到 llm-fundamentals 模块页');
  assert((await page.locator('.module-hero h1').innerText()).includes('大语言模型基础'), '模块页标题错误');
  assert((await page.locator('.course-row').count()) === 16, 'LLM 模块应展示 16 门课程');
  assert((await page.locator('.module-facts').innerText()).includes('16'), '模块事实区缺少课程数');
  await page.locator('.course-row a[href="#/course/attention-mechanism"]').first().click();
  await page.waitForSelector('.course-layout');
  assert(page.url().endsWith('#/course/attention-mechanism'), '未跳到 attention-mechanism 课程页');
  assert((await page.locator('.course-title').innerText()).trim() === '注意力机制', '课程标题错误');
  assert((await page.locator('.section-block').count()) === 11, '课程正文应有 11 节');
  assert((await page.locator('.course-sidebar .sidebar-link').count()) === 16, '左侧课程导航树应显示 16 门课');
  assert((await page.locator('.course-toc .toc-link').count()) >= 11, '右侧目录项不足');
  assert((await page.locator('.code-block').count()) >= 1, '缺少代码块渲染');
  assert((await page.locator('.diagram-card').count()) >= 1, '缺少流程图卡片渲染');
  assert((await page.locator('.math-card').count()) >= 1, '缺少公式卡片渲染');
  assert((await page.locator('.course-link').count()) >= 3, '缺少内部课程链接');
  assert((await page.locator('.refs .ref-item').count()) >= 4, '参考资料条目不足');
  assert((await page.locator('.objectives li').count()) >= 3, '学习目标不足');
});

await check('课程目录定位与无障碍跳转不破坏 hash 路由', async () => {
  await goCourse(page, 'kv-cache', 'KV 缓存');
  await page.locator('.course-toc .toc-link[data-toc="sec-5"]').click();
  await page.waitForTimeout(700);
  assert(page.url().endsWith('#/course/kv-cache'), '点击目录后路由被破坏: ' + page.url());
  const pos = await page.evaluate(() => ({ y: window.scrollY, top: document.getElementById('sec-5').getBoundingClientRect().top }));
  assert(pos.y > 100, '点击目录后页面未滚动');
  assert(Math.abs(pos.top) < 260, '目录目标章节未进入视口，top=' + Math.round(pos.top));
  await page.evaluate(() => document.querySelector('.skip-link').click());
  await page.waitForTimeout(120);
  assert(page.url().endsWith('#/course/kv-cache'), '点击 skip-link 后路由被破坏: ' + page.url());
  assert((await page.locator('.section-block').count()) === 11, 'skip-link 导致课程视图丢失');
});

await check('搜索：快捷键、多关键词 AND、中文、空态、键盘 Enter', async () => {
  await goCourse(page, 'kv-cache', 'KV 缓存');
  await openSearch(page, 'transformer attention');
  let n = await page.locator('.search-result').count();
  assert(n > 0, '多关键词 "transformer attention" 无结果');
  assert((await page.locator('.search-result mark').count()) > 0, '搜索结果缺少命中高亮');
  let allText = await page.locator('#search-results').innerText();
  assert(allText.includes('注意力') || allText.includes('Transformer'), '多关键词结果不相关');
  await page.fill('#search-input', '分页 注意力');
  await page.waitForTimeout(80);
  allText = await page.locator('#search-results').innerText();
  assert(allText.includes('PagedAttention') || allText.includes('分页注意力'), '中文多关键词未命中 PagedAttention: ' + allText.slice(0, 80));
  await page.fill('#search-input', 'zzzz-no-such-course-999');
  await page.waitForTimeout(80);
  assert((await page.locator('.search-empty').count()) === 1, '无结果空态缺失');
  await page.fill('#search-input', 'kv cache');
  await page.waitForTimeout(80);
  const first = await page.locator('.search-result').first().innerText();
  assert(first.includes('KV Cache') || first.includes('KV 缓存'), '搜索 "kv cache" 首项不是 KV Cache: ' + first.slice(0, 60));
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => location.hash === '#/course/kv-cache' && !!document.querySelector('.course-title'));
  assert((await page.locator('.course-title').innerText()).trim() === 'KV 缓存', 'Enter 跳转课程错误');
  await openSearch(page, '');
  assert((await page.locator('.search-result').count()) >= 6, '空查询推荐课程不足');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.getElementById('search-modal').hidden);
});

await check('收藏、标记已学习与首页联动', async () => {
  await goCourse(page, 'kv-cache', 'KV 缓存');
  const bm = page.locator('[data-action="bookmark"][data-id="kv-cache"]');
  if ((await bm.getAttribute('aria-pressed')) !== 'true') await bm.click();
  await page.waitForFunction(() => { const b = document.querySelector('[data-action="bookmark"][data-id="kv-cache"]'); return b && b.getAttribute('aria-pressed') === 'true'; });
  const cp = page.locator('[data-action="complete"][data-id="kv-cache"]');
  if ((await cp.getAttribute('aria-pressed')) !== 'true') await cp.click();
  await page.waitForFunction(() => { const b = document.querySelector('[data-action="complete"][data-id="kv-cache"]'); return b && b.getAttribute('aria-pressed') === 'true'; });
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem('alx:v1:state')));
  assert(st.bookmarks.includes('kv-cache'), '收藏未写入 LocalStorage');
  assert(!!st.completed['kv-cache'], '完成状态未写入 LocalStorage');
  await page.locator('a.brand').click();
  await page.waitForSelector('.hero');
  const overall = await page.locator('.overall strong').innerText();
  assert(overall.includes('1 / 120'), '首页总进度未更新为 1 / 120: ' + overall);
  const text = await page.locator('.two-col').innerText();
  assert(text.includes('KV 缓存'), '首页最近学习/收藏未出现 KV 缓存');
  assert((await page.locator('.list-row[href="#/course/kv-cache"]').count()) >= 2, '最近学习与收藏应各含一条 KV 缓存');
});

await check('个人笔记：自动保存、HTML 转义安全、刷新恢复、切课不丢', async () => {
  await goCourse(page, 'kv-cache', 'KV 缓存');
  const payload = '笔记：KV 显存 = 2 × layers × heads × dim × bytes <script>window.__xss=1</script> & "引号"';
  await page.fill('#note-input', payload);
  await page.waitForFunction(() => document.getElementById('notes-status').textContent.includes('已保存'), null, { timeout: 3000 });
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('alx:v1:state')).notes['kv-cache']);
  assert(saved && saved.text === payload, '笔记内容未按原文保存');
  assert((await page.evaluate(() => window.__xss)) === undefined, '笔记中脚本被执行（XSS）');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitReady(page);
  await page.waitForSelector('.course-title');
  assert((await page.inputValue('#note-input')) === payload, '刷新后笔记未恢复');
  const appended = payload + ' ｜ 第二轮补充';
  await page.fill('#note-input', appended);
  await page.locator('.pager-link.next').click();
  await page.waitForFunction(() => location.hash === '#/course/prompt-caching' && !!document.querySelector('.course-title'));
  await goCourse(page, 'kv-cache', 'KV 缓存');
  assert((await page.inputValue('#note-input')) === appended, '切课后笔记修改丢失');
});

await check('深色模式：切换、刷新持久化、浅色恢复', async () => {
  await goCourse(page, 'kv-cache', 'KV 缓存');
  for (let i = 0; i < 3; i++) {
    if ((await page.evaluate(() => document.documentElement.dataset.theme)) === 'dark') break;
    await page.locator('#theme-btn').click();
    await page.waitForTimeout(120);
  }
  assert((await page.evaluate(() => document.documentElement.dataset.theme)) === 'dark', '未能切换到深色模式');
  assert((await page.evaluate(() => JSON.parse(localStorage.getItem('alx:v1:state')).preferences.theme)) === 'dark', '深色偏好未持久化');
  const bgDark = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.screenshot({ path: path.join(SHOTS, 'course-dark-desktop.png'), fullPage: false });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitReady(page);
  await page.waitForSelector('.course-title');
  assert((await page.evaluate(() => document.documentElement.dataset.theme)) === 'dark', '刷新后深色模式丢失');
  for (let i = 0; i < 3; i++) {
    if ((await page.evaluate(() => document.documentElement.dataset.theme)) === 'light') break;
    await page.locator('#theme-btn').click();
    await page.waitForTimeout(120);
  }
  const bgLight = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  assert(bgDark !== bgLight, '深浅主题背景色相同: ' + bgDark);
  assert((await page.evaluate(() => document.documentElement.dataset.theme)) === 'light', '未能切回浅色');
  await page.screenshot({ path: path.join(SHOTS, 'course-light-desktop.png'), fullPage: false });
});

await check('上一课 / 下一课与首尾边界', async () => {
  await goCourse(page, 'kv-cache', 'KV 缓存');
  await page.locator('a.pager-link.next').click();
  await page.waitForFunction(() => location.hash === '#/course/prompt-caching' && (document.querySelector('.course-title') || {}).textContent === '提示词缓存');
  await page.locator('a.pager-link.prev').click();
  await page.waitForFunction(() => location.hash === '#/course/kv-cache' && (document.querySelector('.course-title') || {}).textContent === 'KV 缓存');
  await goCourse(page, 'ai-ml-dl-foundations', 'AI、机器学习与深度学习');
  assert((await page.locator('.pager-link.prev.pager-empty').count()) === 1, '第一门课缺少上一课空态');
  await goCourse(page, 'paper-reading-method', '论文阅读方法');
  assert((await page.locator('.pager-link.next.pager-empty').count()) === 1, '最后一门课缺少下一课空态');
});

await check('学习进度页与持久化恢复', async () => {
  await page.evaluate(() => { location.hash = '#/progress'; });
  await page.waitForFunction(() => !!document.querySelector('h1') && document.querySelector('h1').textContent.includes('学习进度'));
  const text = await page.locator('#view').innerText();
  assert(text.includes('1 / 120') || text.includes('1/120'), '进度页未显示 1 / 120');
  assert(text.includes('KV 缓存'), '进度页未列出已完成课程 KV 缓存');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitReady(page);
  await page.waitForFunction(() => document.querySelector('.page'));
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem('alx:v1:state')));
  assert(st.bookmarks.includes('kv-cache') && !!st.completed['kv-cache'], '刷新后收藏/完成状态丢失');
  assert(st.notes && st.notes['kv-cache'] && st.notes['kv-cache'].text.includes('第二轮补充'), '刷新后笔记丢失');
  assert(st.recent.length > 0 && st.recent.some((r) => r.courseId === 'kv-cache') && st.recent.every((r) => r.courseId && r.visitedAt), '最近学习记录异常: ' + JSON.stringify(st.recent.slice(0, 3)));
});

await check('全部 120 门课程页面均可渲染（11 节 + 代码 + 流程图 + 内部链接）', async () => {
  const courses = await page.evaluate(() => Academy.app.getData().courses.map((c) => ({ id: c.id, title: c.title_zh })));
  assert(courses.length === 120, '课程总数不是 120');
  const bad = [];
  for (const c of courses) {
    await page.evaluate((cid) => { location.hash = '#/course/' + cid; }, c.id);
    try {
      await page.waitForFunction((arg) => { const t = document.querySelector('.course-title'); return location.hash === '#/course/' + arg.id && t && t.textContent.trim() === arg.title && document.querySelectorAll('.section-block').length === 11 && document.querySelectorAll('.code-block').length >= 1 && document.querySelectorAll('.diagram-card').length >= 1; }, c, { timeout: 6000 });
      const info = await page.evaluate(() => ({ text: document.querySelector('.article-body').innerText.length, links: document.querySelectorAll('.course-link').length, raw: document.querySelector('.article-body').innerText.includes('undefined') }));
      if (info.text < 500 || info.links < 3 || info.raw) bad.push(c.id + '(text=' + info.text + ',links=' + info.links + ',raw=' + info.raw + ')');
    } catch (e) { bad.push(c.id + ' 渲染失败'); }
  }
  assert(bad.length === 0, '以下课程渲染异常: ' + bad.slice(0, 8).join('; '));
});

await check('模块页与未知路由 404 视图', async () => {
  await page.evaluate(() => { location.hash = '#/module/rag'; });
  await page.waitForFunction(() => !!document.querySelector('.module-hero h1') && document.querySelector('.module-hero h1').textContent.includes('RAG'));
  assert((await page.locator('.course-row').count()) === 12, 'RAG 模块应有 12 门课程');
  await page.evaluate(() => { location.hash = '#/course/not-a-real-course'; });
  await page.waitForSelector('.state-box');
  const t = await page.locator('.state-box').innerText();
  assert(t.includes('404') || t.includes('未找到') || t.includes('不存在'), '未知课程缺少友好 404 提示: ' + t.slice(0, 60));
  await page.locator('.state-box a[href="#/"]').first().click();
  await page.waitForSelector('.hero');
});

await check('移动端 390px：无横向溢出、抽屉导航、移动目录、TOC 定位', async () => {
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: 'light' });
  const mp = await mctx.newPage();
  attachWatch(mp, BASE);
  await mp.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await waitReady(mp);
  await mp.waitForSelector('.hero');
  const ovHome = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert(ovHome <= 1, '移动端首页横向溢出 ' + ovHome + 'px');
  await mp.screenshot({ path: path.join(SHOTS, 'home-mobile.png'), fullPage: false });
  await mp.locator('.module-card').first().click();
  await mp.waitForSelector('.module-hero');
  assert((await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 1, '移动端模块页横向溢出');
  await mp.locator('.course-row a[href="#/course/attention-mechanism"]').first().click();
  await mp.waitForSelector('.course-layout');
  await mp.waitForFunction(() => document.querySelectorAll('.section-block').length === 11);
  assert((await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 1, '移动端课程页横向溢出');
  assert(!(await mp.locator('.course-sidebar').evaluate((el) => el.classList.contains('is-open'))), '移动端侧栏初始应为关闭');
  assert(await mp.locator('.toc-toggle').isVisible(), '移动端目录折叠按钮不可见');
  await mp.screenshot({ path: path.join(SHOTS, 'course-mobile.png'), fullPage: false });
  await mp.locator('#menu-btn').click();
  await mp.waitForFunction(() => { const el = document.querySelector('.course-sidebar'); return el.classList.contains('is-open') && el.getBoundingClientRect().x >= -1; }, null, { timeout: 4000 });
  const menuIcon = await mp.locator('#menu-btn svg').count();
  assert(menuIcon === 1, '移动端菜单按钮缺少可见图标');
  const box = await mp.locator('.course-sidebar').boundingBox();
  assert(box && box.x >= -1 && box.width > 200 && box.x < 60, '抽屉未从左侧展开: ' + JSON.stringify(box));
  assert(!(await mp.locator('#drawer-overlay').isHidden()), '抽屉遮罩未显示');
  await mp.screenshot({ path: path.join(SHOTS, 'course-mobile-menu.png'), fullPage: false });
  await mp.keyboard.press('Escape');
  await mp.waitForFunction(() => !document.querySelector('.course-sidebar').classList.contains('is-open'));
  await mp.locator('.toc-toggle summary').click();
  await mp.locator('.mobile-toc a[data-toc="sec-3"]').click();
  await mp.waitForTimeout(700);
  assert(mp.url().endsWith('#/course/attention-mechanism'), '移动端 TOC 点击破坏路由: ' + mp.url());
  assert((await mp.evaluate(() => window.scrollY)) > 100, '移动端 TOC 点击后未滚动');
  assert((await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 1, '移动端交互后横向溢出');
  await mctx.close();
});

await check('平板 1024px 与 768px：课程页布局无溢出', async () => {
  const tctx = await browser.newContext({ viewport: { width: 1024, height: 800 }, colorScheme: 'light' });
  const tp = await tctx.newPage();
  attachWatch(tp, BASE);
  await tp.goto(BASE + '/index.html#/course/paged-attention', { waitUntil: 'domcontentloaded' });
  await waitReady(tp);
  await tp.waitForFunction(() => document.querySelectorAll('.section-block').length === 11);
  assert((await tp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 1, '1024px 课程页横向溢出');
  const layout = await tp.evaluate(() => ({ layout: getComputedStyle(document.querySelector('.course-layout')).gridTemplateColumns, toc: getComputedStyle(document.querySelector('.course-toc')).display, toggle: getComputedStyle(document.querySelector('.toc-toggle')).display }));
  assert(layout.toggle !== 'none' || layout.toc === 'none', '1024px 右栏与移动目录同时不可用: ' + JSON.stringify(layout));
  await tp.screenshot({ path: path.join(SHOTS, 'course-tablet-1024.png'), fullPage: false });
  await tp.setViewportSize({ width: 768, height: 900 });
  await tp.waitForTimeout(200);
  assert((await tp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 1, '768px 课程页横向溢出');
  await tp.screenshot({ path: path.join(SHOTS, 'course-tablet-768.png'), fullPage: false });
  await tctx.close();
});

await check('离线 file://：bundle 回退加载、课程渲染与搜索', async () => {
  const octx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: 'light' });
  const op = await octx.newPage();
  attachWatch(op, 'file://');
  await op.goto(pathToFileURL(path.join(ROOT, 'index.html')).href, { waitUntil: 'domcontentloaded' });
  await waitReady(op);
  await op.waitForSelector('.hero');
  const info = await op.evaluate(() => { const d = Academy.app.getData(); return { source: d.source, courses: d.courses.length, modules: d.modules.length, footer: document.getElementById('footer-source').textContent }; });
  assert(info.source === 'bundle', 'file:// 未走离线 bundle 回退: ' + info.source);
  assert(info.courses === 120 && info.modules === 8, '离线 bundle 课程/模块数不正确');
  assert(info.footer.includes('bundle'), '离线数据来源提示缺失');
  await op.evaluate(() => { location.hash = '#/course/kv-cache'; });
  await op.waitForFunction(() => document.querySelectorAll('.section-block').length === 11);
  await openSearch(op, 'pagedattention');
  const txt = await op.locator('#search-results').innerText();
  assert(txt.includes('PagedAttention'), '离线搜索未命中 PagedAttention');
  await op.keyboard.press('Escape');
  await op.screenshot({ path: path.join(SHOTS, 'offline-file-protocol.png'), fullPage: false });
  await octx.close();
});

await ctx.close();
await browser.close();
await new Promise((resolve) => server.close(resolve));

externalRequests = [...new Set(externalRequests)];
if (externalRequests.length) results.push({ name: '外部网络请求为零', status: 'fail', error: externalRequests.slice(0, 5).join(', ') });
else results.push({ name: '外部网络请求为零', status: 'pass' });

const failed = results.filter((r) => r.status !== 'pass');
const report = { generatedAt: new Date().toISOString(), baseUrl: 'http://127.0.0.1:<random>', total: results.length, passed: results.length - failed.length, failed: failed.length, results, screenshots: (await fs.readdir(SHOTS)).filter((f) => f.endsWith('.png')).sort() };
await fs.writeFile(path.join(ROOT, 'docs', 'e2e-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log('\nE2E 结果：' + report.passed + ' 通过 / ' + report.failed + ' 失败（共 ' + report.total + ' 项）');
if (failed.length) { console.log(failed.map((f) => '- ' + f.name + ' :: ' + f.error).join('\n')); process.exit(1); }
