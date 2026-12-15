/* v9.04：周计划/周回顾页内工作区（非弹窗主路径） */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const ui = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');

console.log('== v9.04 周计划/回顾页内化 ==');
L.assertContains('今日周计划面板', 'id="weekPlanPanel"', html);
L.assertContains('周期回顾视图', 'id="view-review"', html);
L.assertContains('回顾工作区', 'id="reviewWorkspace"', html);
L.assertContains('VIEWS review', "review: '周期回顾'", ui);
L.assertContains('openReview 工作区', "getElementById('reviewWorkspace')", ui);
L.assertContains('renderWeekPlanPanel', 'function renderWeekPlanPanel', ui);
L.assertContains('周计划不走 ritualModal', "getElementById('weekPlanPanel')", ui);
L.assertNotContains('周计划仍全屏弹窗', 'openModalMask(\'ritualModal\', html, { closeId: \'wpClose\'', ui);

process.exit(L.summary('verify-v904') ? 1 : 0);