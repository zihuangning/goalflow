/* v9.02：v9.01 经验派生 Story 清单登记 */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
const catalog = JSON.parse(fs.readFileSync(path.join(L.ROOT, 'scripts/qa/stories/_catalog.json'), 'utf8'));
const suites = JSON.parse(fs.readFileSync(path.join(L.ROOT, 'scripts/qa/story-suites.json'), 'utf8'));
const scripts = fs.readFileSync(path.join(L.ROOT, 'scripts/e2e/lib/story-scripts.cjs'), 'utf8');

const derived = [
  'story-t03-hub-mobile-summary-toggle.json',
  'story-t03-nav-today-hub-exit.json',
  'story-t04-hub-top-back-exec.json',
  'story-t03-hub-drawer-stays-open.json',
  'story-t11-hub-thub-filter-exit.json',
  'story-journey-journey-hub-link.json',
  'story-journey-attention-inbox-seeded.json',
  'story-journey-simple-mode-attention.json',
];

console.log('== v9.02 派生 Story 登记 ==');
const runnable = new Set(catalog.runnableStoryFiles || []);
derived.forEach((f) => {
  runnable.has(f) ? L.ok(`catalog ${f}`) : L.bad(`catalog 缺 ${f}`, '');
});
(catalog.targetStoryCount >= 63 ? L.ok : L.bad)('targetStoryCount ≥ 63', String(catalog.targetStoryCount));
const smoke = suites.suites?.smoke?.stories || [];
['story-t03-nav-today-hub-exit.json', 'story-journey-attention-inbox-seeded.json', 'story-t11-hub-thub-filter-exit.json']
  .forEach((f) => { smoke.includes(f) ? L.ok(`smoke ${f}`) : L.bad(`smoke 缺 ${f}`, ''); });
L.assertContains('旅程条脚本', 'ensureJourneyScopeStrip', scripts);
L.assertContains('全量关注脚本', 'openFullAttentionPanel', scripts);

process.exit(L.summary('verify-v902') ? 1 : 0);