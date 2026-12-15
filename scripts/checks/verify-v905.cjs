/* v9.05：周计划 / 周回顾页内工作区（非 ritualModal / weekReviewModal 主流程） */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');

console.log('== v9.05 周计划·周回顾内联 ==');
L.assertContains('review 视图', 'id="view-review"', html);
L.assertContains('reviewWorkspace', 'id="reviewWorkspace"', html);
L.assertContains('weekPlanPanel', 'id="weekPlanPanel"', html);
L.assertContains('review 视图 data-view', 'data-view="review"', html);
L.assertFnContains('openReview 写入 reviewWorkspace', 'openReview', 'reviewWorkspace');
L.assertFnContains('renderWeekPlanPanel', 'renderWeekPlanPanel', 'weekPlanPanel');
L.assertFnContains('openWeekPlan 打开面板', 'openWeekPlan', '_weekPlanOpen');
L.assertContains('gf-ui VIEWS review', "review: '周期回顾'", fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8'));

const preflight = fs.readFileSync(path.join(L.ROOT, 'docs/preflight/goalflow.md'), 'utf8');
(/周计划|周回顾/.test(preflight) ? L.ok : L.bad)('preflight 提及周仪式（可选）', '');

process.exit(L.summary('verify-v905') ? 1 : 0);