#!/usr/bin/env node
/* 从 data/*.json 生成 data/bundle.js（file:// 离线回退数据），请勿手工编辑生成物。 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifestRel = 'data/manifest.json';
const outRel = 'data/bundle.js';

function fail(msg) {
  console.error('[build-bundle] ' + msg);
  process.exit(1);
}

let manifest;
try {
  manifest = JSON.parse(await readFile(path.join(root, manifestRel), 'utf8'));
} catch (e) {
  fail('无法读取 ' + manifestRel + '：' + e.message);
}
if (!manifest || !Array.isArray(manifest.modules) || !manifest.modules.length) {
  fail('manifest.json 缺少非空的 modules 数组。');
}

const modules = {};
let courses = 0;
for (const m of manifest.modules) {
  if (!m || typeof m.id !== 'string' || typeof m.file !== 'string') fail('manifest 中存在缺少 id 或 file 的模块。');
  const rel = m.file.replace(/^\/+/, '');
  if (rel.includes('..') || path.isAbsolute(rel)) fail('模块文件路径不合法：' + m.file);
  let json;
  try {
    json = JSON.parse(await readFile(path.join(root, rel), 'utf8'));
  } catch (e) {
    fail('无法读取 ' + rel + '：' + e.message + '\n提示：请先生成全部模块数据，再运行本脚本。');
  }
  if (!json || !Array.isArray(json.courses)) fail(rel + ' 缺少 courses 数组。');
  modules[m.id] = json;
  courses += json.courses.length;
  console.log('  ' + m.id.padEnd(28) + String(json.courses.length).padStart(3) + ' courses  (' + rel + ')');
}

const bundle = { __generated: true, generatedAt: new Date().toISOString(), manifest, modules };
// 防止内容中出现 </script> 影响潜在的内联使用；JSON.parse 中 <\/ 与 </ 等价。
const body = JSON.stringify(bundle).replace(/<\//g, '<\\/');
const out = '/* 由 node scripts/build-bundle.mjs 生成，请勿手工编辑 */\nwindow.__ALX_BUNDLE__ = ' + body + ';\n';
try {
  await writeFile(path.join(root, outRel), out, 'utf8');
} catch (e) {
  fail('无法写入 ' + outRel + '：' + e.message);
}
console.log('[build-bundle] 已写入 ' + outRel + '：' + manifest.modules.length + ' 个模块、' + courses + ' 门课程、' + Buffer.byteLength(out, 'utf8') + ' 字节。');
