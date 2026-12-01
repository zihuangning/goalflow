/* v8.50：项目过滤/汇总排期/链开关/捕捉默认/桑基防叠
   运行：node scripts/checks/verify-v850.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const modelJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');
const appJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/app.js'), 'utf8');
const featCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/features.css'), 'utf8');

console.log('== v8.50 今日过滤 vs 汇总 ==');
// v8.51+: 全量池在 renderTodayHubPanel / applyWorkflowTodayOrderMove，入口仍清过滤
L.assertFnContains('汇总入口清过滤', 'openTodayScheduleHub', 'clearTodayWfFilter', uiJs);
L.assertFnContains('汇总面板全量池', 'renderTodayHubPanel', 'respectFilter: false', uiJs);
L.assertFnContains('合并排期', 'todayHubMergedScheduleHtml', 'thub-wf-tag', uiJs);
L.assertFnContains('点项目过滤', 'renderPeachWorkflowBar', 'toggleTodayWfFilter', uiJs);
L.assertContains('汇总清过滤', 'clearTodayWfFilter', appJs);

console.log('\n== v8.50 链 / 捕捉 / 桑基 ==');
L.assertFnContains('链默认关', 'prefsChainHighlight', 'chainHighlight === true', modelJs);
L.assertFnContains('链仅同项目压暗', 'renderTodayPanel', 'ent.wfId !== chainFocusWf', uiJs);
L.assertFnContains('捕捉默认字段', 'captureFieldsHtml', 'QuickTime', uiJs);
L.assertContains('cap-fields 样式', '.cap-fields', featCss);
L.assertContains('桑基右侧防撞', 'colRightBottom', modelJs);
L.assertFnContains('明暗 setMode', 'openSettingsModal', 'GF.setMode', uiJs);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 8.5 ? L.ok : L.bad)('版本 ≥ 8.50', '当前 ' + curV);

process.exit(L.summary('verify-v850') ? 1 : 0);