#!/usr/bin/env node
/* 校验 data/bundle.js 与 data/manifest.json + 8 个模块 JSON 完全同步（file:// 离线回退一致性）。 */
import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFile(path.join(ROOT, rel), 'utf8');
const manifest = JSON.parse(await read('data/manifest.json'));
const code = await read('data/bundle.js');
const sandbox = { window: {} };
vm.runInNewContext(code, sandbox, { filename: 'data/bundle.js' });
const bundle = JSON.parse(JSON.stringify(sandbox.window.__ALX_BUNDLE__ || null));
const diffs = [];
let courses = 0;
if (!bundle || bundle.__generated !== true) diffs.push('bundle 缺少 __generated 标记');
else {
  if (!isDeepStrictEqual(bundle.manifest, manifest)) diffs.push('manifest 与 bundle.manifest 不一致');
  for (const m of manifest.modules) {
    const json = JSON.parse(await read(m.file));
    if (!bundle.modules || !isDeepStrictEqual(bundle.modules[m.id], json)) diffs.push(m.id + ' 与 ' + m.file + ' 不一致');
    else courses += json.courses.length;
  }
  const extra = Object.keys(bundle.modules || {}).filter((id) => !manifest.modules.some((m) => m.id === id));
  if (extra.length) diffs.push('bundle 含 manifest 未登记的模块: ' + extra.join(', '));
}
console.log(JSON.stringify({ bundleGeneratedAt: bundle && bundle.generatedAt, modules: manifest.modules.length, syncedCourses: courses, diffs: diffs.length }, null, 2));
if (diffs.length) { console.log('BUNDLE 不同步:\n' + diffs.join('\n')); process.exit(1); }
console.log('bundle.js 与全部 JSON 完全同步');
