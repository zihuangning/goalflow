/* v8.38 peach 交互：时间流操作层 + 左栏卡片 + 移动轴
   运行：node scripts/checks/verify-v838.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const layoutCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/layout.css'), 'utf8');

console.log('== v8.38 核查 ==');

L.assertContains('peachTodayPulse', 'id="peachTodayPulse"', html);
// v8.51：侧栏备份入口并入「基础设置」
L.assertContains('设置侧栏仍在', 'id="sideSettings"', html);
L.assertFnContains('openPeachStreamSheet', 'openPeachStreamSheet', 'psPomo');
L.assertFnContains('bind stream sheet', 'bindTodayTimelineStream', 'openPeachStreamSheet');
L.assertContains('renderPeachWorkflowBar', 'renderPeachWorkflowBar', uiJs);
L.assertContains('renderPeachMitHeroHtml', 'renderPeachMitHeroHtml', uiJs);
L.assertContains('peachExecAll mobile fold', 'peachExecAll', uiJs);
L.assertContains('hide sideHistory peach', '#sideHistory', layoutCss);
L.assertContains('mobile mit off', 'peach-mit-off', layoutCss);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 8.38 ? L.ok : L.bad)('版本 ≥ 8.38', '当前 ' + curV);

process.exit(L.summary('verify-v838') ? 1 : 0);