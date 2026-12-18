/* v9.15：今日五修 — 左栏不弹总览、单选中、MIT 补时刻、标题换行、关注弹窗可点
   运行：node scripts/checks/verify-v915.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const layout = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/layout.css'), 'utf8');

console.log('== v9.15 今日五修 ==');
L.assertFnNotContains('进度条不再打开总览', 'renderPeachWorkflowBar', 'data-peach-po', uiJs);
L.assertFnContains('换项目走 switchWorkflow', 'renderPeachWorkflowBar', 'switchWorkflow(id)', uiJs);
L.assertFnContains('晨计划后补 MIT 时刻', 'openRitualModal', 'ensureTodayMitHasStartTime', uiJs);
L.assertFnContains('晨计划给未排项补时刻', 'openRitualModal', 'placeUnscheduled: true', uiJs);
L.assertFnContains('关注项可定位', 'openAttentionPanelModal', 'data-attn-wf', uiJs);
L.assertFnContains('收件箱项可点', 'openAttentionPanelModal', 'data-attn-inbox', uiJs);
L.assertContains('MIT 标题正常换行', 'overflow-wrap:break-word', layout);
L.assertContains('关注弹窗可滚动', '.attn-modal-body{', layout);
L.assertContains('关注行是按钮', 'button.attn-m-row', layout);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
L.assertFnContains('预览过期仍按当前空档落时刻', 'openRitualModal', 'if (result.stale) result = packTodayExecSchedule', uiJs);
(parseFloat(curV) >= 9.17 ? L.ok : L.bad)('版本 ≥ 9.17', '当前 ' + curV);

process.exit(L.summary('verify-v915') ? 1 : 0);
