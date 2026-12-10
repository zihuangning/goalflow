/* v8.69：洞察内部分区 Tab
   运行：node scripts/checks/verify-v869.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const layoutCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/layout.css'), 'utf8');
const appJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/app.js'), 'utf8');

console.log('== v8.69 洞察子 Tab ==');
L.assertContains('子导航 HTML', 'ins-subnav', html);
L.assertContains('三键', 'data-ins-tab="flow"', html);
L.assertContains('四象限键', 'data-ins-tab="quad"', html);
L.assertContains('历史键', 'data-ins-tab="history"', html);
L.assertFnContains('setInsightsSubTab', 'setInsightsSubTab', 'goalflow.insTab', uiJs);
L.assertFnContains('绑定', 'bindInsightsSubnav', 'setInsightsSubTab', uiJs);
L.assertContains('app 绑定', 'bindInsightsSubnav', appJs);
L.assertContains('洞察 Tab 互斥显示', 'ins-tab-flow #quadPanel', layoutCss);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 8.69 ? L.ok : L.bad)('版本 ≥ 8.69', '当前 ' + curV);

process.exit(L.summary('verify-v869') ? 1 : 0);