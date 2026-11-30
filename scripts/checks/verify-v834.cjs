/* v8.34：仪式历史由弹窗改为整页视图
   运行：node scripts/checks/verify-v834.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const featCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/features.css'), 'utf8');

console.log('== v8.34 核查 ==');

L.assertContains('历史视图 section', 'id="view-history"', html);
L.assertContains('历史视图 data-view', 'data-view="history"', html);
L.assertContains('历史页 tabs', 'id="historyPageTabs"', html);
L.assertContains('历史页 body', 'id="historyPageBody"', html);
L.assertNotContains('不再保留 historyModal', 'id="historyModal"', html);

L.assertContains('VIEWS 含 history', "history: '仪式历史'", uiJs);
L.assertContains('VIEW_GROUP.history', 'history: () => [renderHistoryView]', uiJs);
L.assertContains('_viewStale.history', 'history: true', uiJs);
L.assertFnContains('renderHistoryView 定义', 'renderHistoryView', 'historyPageBody');
L.assertFnContains('openHistory 切视图', 'openHistory', "switchView('history')");
L.assertFnContains('sideHistory 高亮', 'switchView', "getElementById('sideHistory')");

L.assertContains('历史页 CSS', '.history-page-panel', featCss);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
const vOk = vCount >= 6 && (curV === '8.34' || +curV >= 8.34);
(vOk ? L.ok : L.bad)('滚动版 ≥8.34 ×≥6', 'v=' + curV + ' ×' + vCount);

process.exit(L.summary('verify-v834') ? 1 : 0);
