/* v9.30：四条 UI 设计工作流文档 + Cook 安装脚本 + mobile-journey-ux 套件
   运行：node scripts/checks/verify-v930.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const root = L.ROOT;

console.log('== v9.30 UI 四条工作流 ==');

const mustExist = [
  'docs/dev/ui-design-workflows.md',
  'docs/dev/ux-audit-rubric.md',
  'demos/promo/README.md',
  'scripts/dev/install-cook-skill.ps1',
  'scripts/qa/stories/story-journey-mobile-ux-v928.json',
];

for (const rel of mustExist) {
  fs.existsSync(path.join(root, rel)) ? L.ok(rel) : L.bad('缺少', rel);
}

const suites = JSON.parse(fs.readFileSync(path.join(root, 'scripts/qa/story-suites.json'), 'utf8'));
const mux = suites.suites['mobile-journey-ux'];
(mux && mux.stories && mux.stories.includes('story-journey-mobile-ux-v928.json') ? L.ok : L.bad)(
  'mobile-journey-ux 套件', '含 v9.28 story',
);

const scripts = fs.readFileSync(path.join(root, 'scripts/e2e/lib/story-scripts.cjs'), 'utf8');
scripts.includes('resetMobileJourneyUxHints') ? L.ok('story script resetMobileJourneyUxHints') : L.bad('缺少', 'resetMobileJourneyUxHints');

const catalog = JSON.parse(fs.readFileSync(path.join(root, 'scripts/qa/stories/_catalog.json'), 'utf8'));
(catalog.targetStoryCount === 83 ? L.ok : L.bad)('catalog count', '83');
(catalog.runnableStoryFiles.includes('story-journey-mobile-ux-v928.json') ? L.ok : L.bad)('catalog 登记', 'mobile-ux-v928');

const wf = fs.readFileSync(path.join(root, 'docs/dev/ui-design-workflows.md'), 'utf8');
(wf.includes('mobile-journey-ux') && wf.includes('Leonxlnx/cook') ? L.ok : L.bad)('ui-design-workflows', 'Cook + 套件');

L.summary();