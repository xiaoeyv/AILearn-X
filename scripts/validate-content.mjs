import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const warnings = [];
const err = (msg) => errors.push(msg);
const warn = (msg) => warnings.push(msg);
const readJson = async (rel) => JSON.parse(await fs.readFile(path.join(ROOT, rel), 'utf8'));
const chinese = (s) => (String(s || '').match(/[\u4e00-\u9fff]/g) || []).length;
const FENCE = String.fromCharCode(96).repeat(3);

const SECTION_IDS = ['overview','motivation','principles','architecture','implementation','applications','tradeoffs','related','practice','interview','further-reading'];
const SECTION_TITLES = ['Overview · 概念介绍','Motivation · 为什么需要','Core Principles · 核心原理','Architecture · 架构与流程','Implementation · 工程实现','Practical Applications · 实际应用','Advantages & Limitations · 优缺点','Related Concepts · 关联知识','Hands-on Practice · 动手实践','Interview Questions · 面试问题','Further Reading · 延伸阅读'];
const PLACEHOLDERS = ['待补充','此处省略','TODO','占位文字','略过不表','参考其他课程即可'];
const KINDS = new Set(['paper','docs','book','engineering']);

const manifest = await readJson('data/manifest.json');
const registryText = await fs.readFile(path.join(ROOT, 'docs/course-id-registry.md'), 'utf8');
const expected = new Map();
const expectedByModule = new Map();
let currentModule = null;
const rows = [];
for (const line of registryText.split(/\r?\n/)) {
  const mod = line.match(/^## (\d{2})\. (.+?) \/ (.+)$/);
  if (mod) currentModule = null;
  const idLine = line.match(/模块 ID：\x60([a-z0-9-]+)\x60/);
  if (idLine) {
    currentModule = idLine[1];
    if (!expectedByModule.has(currentModule)) expectedByModule.set(currentModule, []);
  }
  const row = line.match(/^\| (\d{2}) \| \x60([a-z0-9-]+)\x60 \| (.+?) \| (.+?) \| (flagship|standard) \| (beginner|intermediate|advanced) \| (\d+) \| (.+?) \|$/);
  if (row) {
    const prereqs = [...row[8].matchAll(/\x60([a-z0-9-]+)\x60/g)].map(m => m[1]);
    const item = { order: Number(row[1]), id: row[2], title: row[3], title_zh: row[4], tier: row[5], difficulty: row[6], estimated_time: Number(row[7]), prerequisites: prereqs, module_id: currentModule };
    if (!item.module_id) err('注册表行缺少模块归属: ' + item.id);
    rows.push(item);
    if (expected.has(item.id)) err('注册表重复 ID: ' + item.id);
    expected.set(item.id, item);
    expectedByModule.get(item.module_id)?.push(item);
  }
}
const header = registryText.match(/课程：(\d+) 门[\s\S]*?flagship（深度示范课）：(\d+) 门；standard（完整标准课）：(\d+) 门/);
if (!header) err('注册表头部统计缺失');
else if (Number(header[1]) !== rows.length || Number(header[2]) !== rows.filter(x => x.tier === 'flagship').length || Number(header[3]) !== rows.filter(x => x.tier === 'standard').length) err('注册表头部统计与表格不一致');

if (manifest.schema_version !== '1.0') err('manifest.schema_version 应为 1.0');
if (!Array.isArray(manifest.modules) || manifest.modules.length !== 8) err('manifest 模块数应为 8');
const moduleIds = manifest.modules.map(m => m.id);
if (new Set(moduleIds).size !== moduleIds.length) err('manifest 模块 ID 重复');
const manifestSet = new Set(moduleIds);
for (const id of expectedByModule.keys()) if (!manifestSet.has(id)) err('注册表模块未在 manifest: ' + id);
for (const m of manifest.modules) {
  if (!expectedByModule.has(m.id)) err('manifest 模块未在注册表: ' + m.id);
  if (!m.file || !m.file.startsWith('data/')) err('模块文件索引非法: ' + m.id);
}

const allCourses = [];
const byId = new Map();
const longParagraphs = new Map();
let totalChinese = 0;
for (const mod of manifest.modules) {
  const list = expectedByModule.get(mod.id) || [];
  let data;
  try { data = await readJson(mod.file); }
  catch (e) { err('读取或解析失败 ' + mod.file + ': ' + e.message); continue; }
  if (data.schema_version !== '1.0') err(mod.file + ' schema_version 应为 1.0');
  if (data.module_id !== mod.id) err(mod.file + ' module_id 与 manifest 不一致');
  if (!Array.isArray(data.courses)) { err(mod.file + ' courses 不是数组'); continue; }
  if (data.courses.length !== list.length) err(mod.id + ' 课程数 ' + data.courses.length + '，应为 ' + list.length);
  for (let i = 0; i < Math.min(data.courses.length, list.length); i++) {
    const c = data.courses[i], x = list[i], where = mod.id + ':' + (c?.id || '#' + i);
    if (!c || typeof c !== 'object') { err(where + ' 课程对象无效'); continue; }
    for (const k of ['id','title','title_zh','module_id','tier','difficulty','estimated_time']) {
      if (JSON.stringify(c[k]) !== JSON.stringify(x[k])) err(where + ' ' + k + ' 与注册表不一致: ' + JSON.stringify(c[k]) + ' vs ' + JSON.stringify(x[k]));
    }
    if (JSON.stringify(c.prerequisites) !== JSON.stringify(x.prerequisites)) err(where + ' prerequisites 与注册表不一致');
    if (c.module_id !== mod.id) err(where + ' module_id 与文件不一致');
    if (byId.has(c.id)) err('课程 ID 全局重复: ' + c.id);
    byId.set(c.id, c);
    allCourses.push({ ...c, __module: mod.id, __expected: x });
    if (!Array.isArray(c.tags) || c.tags.length < 2 || c.tags.length > 5) err(where + ' tags 应为 2–5 个');
    if (typeof c.summary !== 'string' || c.summary.length < 40) err(where + ' summary 过短');
    if (!Array.isArray(c.learning_objectives) || c.learning_objectives.length < 3 || c.learning_objectives.length > 5) err(where + ' learning_objectives 应为 3–5 条');
    if (!Array.isArray(c.sections) || c.sections.length !== 11) err(where + ' sections 必须恰好 11 节');
    else for (let j = 0; j < 11; j++) {
      const s = c.sections[j];
      if (!s || s.id !== SECTION_IDS[j] || s.title !== SECTION_TITLES[j]) err(where + ' 第 ' + (j+1) + ' 节 id/title 不符合规范');
      if (typeof s?.content !== 'string' || s.content.trim().length < 40) err(where + ' 第 ' + (j+1) + ' 节内容过短或为空');
    }
    const body = (c.sections || []).map(s => String(s?.content || '')).join('\n');
    const count = chinese(body);
    totalChinese += count;
    const floor = x.tier === 'flagship' ? 2200 : 900;
    if (count < floor) err(where + ' 中文正文 ' + count + ' 字，低于 ' + floor + ' 字硬下限');
    if (!body.includes(FENCE)) err(where + ' 缺少代码/公式/图表围栏');
    if (!body.includes(FENCE + 'diagram')) err(where + ' 缺少 diagram 围栏');
    if (!/\x60{3}(python|cpp|bash|json|text|javascript|js|pseudo)/i.test(body)) err(where + ' 缺少带语言标签的代码围栏');
    if (/<\/?(div|span|script|style|iframe|img|a|p|br|hr|ul|ol|li|table|tr|td|th|h[1-6]|section|article|strong|em|pre|code|svg|button|input)\b[^>]*>/i.test(body)) err(where + ' 正文包含原始 HTML 标签');
    if ((body.match(/\$/g) || []).length % 2 !== 0) err(where + ' 行内公式 $ 定界符不成对');
    if (/\$[^$\n]{301,}\$/.test(body)) err(where + ' 行内公式过长（超过 300 字符）');
    for (const p of PLACEHOLDERS) if (body.includes(p)) err(where + ' 含占位词: ' + p);
    const blines = body.split('\n');
    for (let li = 0; li < blines.length - 1; li++) {
      if (/^\s*\|/.test(blines[li]) && /^\s*\|/.test(blines[li + 1]) && blines[li + 1].includes('---')) {
        const pipes = (blines[li].match(/\|/g) || []).length;
        let lj = li + 2;
        while (lj < blines.length && /^\s*\|/.test(blines[lj])) {
          if ((blines[lj].match(/\|/g) || []).length !== pipes) err(where + ' 表格行列数与表头不一致（第 ' + (lj + 1) + ' 行，疑似公式含裸竖线）');
          lj++;
        }
        li = lj - 1;
      }
    }
    for (const para of body.split(/\n\s*\n/)) {
      const norm = para.replace(/\s+/g, '').trim();
      if (chinese(norm) >= 80) {
        if (!longParagraphs.has(norm)) longParagraphs.set(norm, new Set());
        longParagraphs.get(norm).add(c.id);
      }
    }
    if (!Array.isArray(c.related_courses) || c.related_courses.length < 3 || c.related_courses.length > 5) err(where + ' related_courses 应为 3–5 个');
    else {
      if (new Set(c.related_courses).size !== c.related_courses.length) err(where + ' related_courses 重复');
      if (c.related_courses.includes(c.id)) err(where + ' related_courses 含自引用');
      for (const rid of c.related_courses) if (!expected.has(rid)) err(where + ' 未知关联课程: ' + rid);
    }
    const links = [...body.matchAll(/\[[^\]]+\]\(course:([a-z0-9-]+)\)/g)].map(m => m[1]);
    for (const rid of links) if (!expected.has(rid)) err(where + ' course: 死链: ' + rid);
    if (/\x60\[[^\x60\]]+\]\(course:[^)]+\)\x60/.test(body)) err(where + ' course: 课程链接被反引号包裹，将渲染为行内代码而非可点击链接');
    const relatedBody = String((c.sections || []).find(s => s.id === 'related')?.content || '');
    if (!/(?<!\x60)\[[^\]]+\]\(course:[a-z0-9-]+\)/.test(relatedBody)) err(where + ' related 章节缺少未被行内代码包裹的 course: 链接');
    const relatedLinks = [...relatedBody.matchAll(/\[[^\]]+\]\(course:([a-z0-9-]+)\)/g)].map(m => m[1]);
    if (c.related_courses) {
      for (const rid of relatedLinks) if (!c.related_courses.includes(rid)) warn(where + ' related 章节链接未列入 related_courses: ' + rid);
      for (const rid of c.related_courses) if (!relatedLinks.includes(rid)) warn(where + ' related_courses 未在 related 章节链接: ' + rid);
    }
    if (!Array.isArray(c.references)) err(where + ' references 不是数组');
    else {
      const min = x.tier === 'flagship' ? 4 : 2, max = x.tier === 'flagship' ? 6 : 4;
      if (c.references.length < min || c.references.length > max) err(where + ' references ' + c.references.length + ' 条，应为 ' + min + '–' + max);
      for (const r of c.references) {
        if (!r?.title || !r?.note || !KINDS.has(r?.kind)) err(where + ' reference 字段不完整或 kind 非法');
        if (!/^https:\/\/[^\s]+$/.test(String(r?.url || ''))) err(where + ' reference URL 非法: ' + r?.url);
      }
    }
  }
}

for (const [text, owners] of longParagraphs) if (owners.size > 1) err('跨课程重复长段落 (' + owners.size + ' 门): ' + [...owners].join(', ') + ' :: ' + text.slice(0, 60));
const visiting = new Set(), visited = new Set();
const cycle = (id) => {
  if (visiting.has(id)) return true;
  if (visited.has(id)) return false;
  visiting.add(id);
  const c = byId.get(id);
  for (const p of c?.prerequisites || []) if (cycle(p)) return true;
  visiting.delete(id); visited.add(id); return false;
};
for (const id of byId.keys()) if (cycle(id)) { err('先修关系存在环: ' + id); break; }
for (const c of allCourses) for (const p of c.prerequisites || []) if (!byId.has(p)) err(c.id + ' 先修课程不存在: ' + p);

const summary = {
  modules: manifest.modules.length,
  expectedCourses: expected.size,
  actualCourses: allCourses.length,
  flagship: allCourses.filter(c => c.tier === 'flagship').length,
  standard: allCourses.filter(c => c.tier === 'standard').length,
  chineseCharacters: totalChinese,
  errors: errors.length,
  warnings: warnings.length
};
console.log(JSON.stringify(summary, null, 2));
if (warnings.length) console.log('\nWARNINGS\n' + warnings.slice(0, 40).join('\n'));
if (errors.length) { console.log('\nERRORS\n' + errors.slice(0, 100).join('\n')); process.exit(1); }
console.log('\n内容校验通过');
