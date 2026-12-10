/* v8.91 UI Story JSON（固化路径 + DOM 快照契约）
   运行：node scripts/checks/verify-v891.cjs */
const L = require('./lib.cjs');
const { validateStories } = require('../qa/validate-stories.cjs');
const fs = require('fs');
const path = require('path');

console.log('== v8.91 Story 探索 JSON ==');

const r = validateStories();
if (r.ok) L.ok(`Story JSON 校验（${r.count}）`);
else r.errors.forEach((m) => L.bad(m));

const readme = path.join(L.ROOT, 'scripts/qa/stories/README.md');
fs.existsSync(readme) ? L.ok('Story README 存在') : L.bad('缺少 scripts/qa/stories/README.md');

const catalogMd = path.join(L.ROOT, 'docs/qa/STORY-CATALOG.md');
fs.existsSync(catalogMd) ? L.ok('STORY-CATALOG 全量目录存在') : L.bad('缺少 docs/qa/STORY-CATALOG.md');

try {
  const cat = JSON.parse(fs.readFileSync(path.join(L.ROOT, 'scripts/qa/stories/_catalog.json'), 'utf8'));
  const n = (cat.runnableStoryFiles || cat.storyFiles || []).length + (cat.backlogIds || []).length;
  n >= (cat.targetStoryCount || 40)
    ? L.ok(`Story 目录规模 ${n} ≥ target ${cat.targetStoryCount || 40}`)
    : L.bad(`Story 目录仅 ${n} 条`);
} catch (e) {
  L.bad('_catalog.json 无效');
}

const domLib = path.join(L.ROOT, 'scripts/e2e/lib/dom-snapshot.cjs');
fs.existsSync(domLib) ? L.ok('dom-snapshot 库存在') : L.bad('缺少 dom-snapshot.cjs');

const runner = path.join(L.ROOT, 'scripts/e2e/story-explore-run.manual.cjs');
fs.existsSync(runner) ? L.ok('story-explore-run 存在') : L.bad('缺少 story-explore-run.manual.cjs');

process.exit(L.summary('verify-v891') ? 1 : 0);