/* v9.03：项目设置 / AI 重分解 / 捕捉→关注 / 侧栏汇总双点 Story 登记 */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
const catalog = JSON.parse(fs.readFileSync(path.join(L.ROOT, 'scripts/qa/stories/_catalog.json'), 'utf8'));
const suites = JSON.parse(fs.readFileSync(path.join(L.ROOT, 'scripts/qa/story-suites.json'), 'utf8'));
const scripts = fs.readFileSync(path.join(L.ROOT, 'scripts/e2e/lib/story-scripts.cjs'), 'utf8');

const derived = [
  'story-journey-project-ai-redo-cancel.json',
  'story-journey-project-ai-redo-closes-modal.json',
  'story-journey-project-ai-redo-no-key.json',
  'story-journey-project-edit-save-close.json',
  'story-journey-project-edit-cancel-close.json',
  'story-journey-delete-project-confirm-cancel.json',
  'story-journey-capture-then-attention.json',
  'story-journey-peach-inbox-preview-click.json',
  'story-t03-side-hub-double-click.json',
];

console.log('== v9.03 派生 Story 登记 ==');
const runnable = new Set(catalog.runnableStoryFiles || []);
derived.forEach((f) => {
  runnable.has(f) ? L.ok(`catalog ${f}`) : L.bad(`catalog 缺 ${f}`, '');
});
(catalog.targetStoryCount >= 72 ? L.ok : L.bad)('targetStoryCount ≥ 72', String(catalog.targetStoryCount));
const mc = catalog.matrixCoverage || {};
const t14 = mc['T-14'];
if (!t14 || t14.length < 6) L.bad('matrixCoverage.T-14 缺项', JSON.stringify(t14));
else L.ok('matrixCoverage.T-14');
const ai = suites.suites?.ai?.stories || [];
['story-journey-project-ai-redo-closes-modal.json', 'story-journey-project-ai-redo-no-key.json'].forEach((f) => {
  ai.includes(f) ? L.ok(`ai ${f}`) : L.bad(`ai 缺 ${f}`, '');
});
L.assertContains('openProjectEditWfA', 'openProjectEditWfA', scripts);
L.assertContains('clearLLMKey', 'clearLLMKey', scripts);

process.exit(L.summary('verify-v903') ? 1 : 0);