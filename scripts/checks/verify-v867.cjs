/* v8.67：移动 MIT 最早排时 / 顶栏网格 / MIT 卡结构
   运行：node scripts/checks/verify-v867.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const mobCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/mobile.css'), 'utf8');

console.log('== v8.67 移动 MIT 时刻 ==');
L.assertFnContains('最早排时候选', 'earliestTimedTodayCandidate', 'hmToMin(a.node.time)', uiJs);
L.assertFnContains('syncTop 用全局池', 'syncTop', 'heroGlobalCandidates(schedulePool)');
L.assertFnContains('MIT 头行', 'peachMitInlineHtml', 'peach-mit-hd');

console.log('\n== v8.67 顶栏网格 ==');
L.assertContains('顶栏 display:grid', 'display: grid', mobCss);
L.assertContains('slot contents', 'display: contents', mobCss);
L.assertFnContains('顶栏 meta 行', 'peachTopTodayStripHtml', 'peach-top-meta');

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 8.67 ? L.ok : L.bad)('版本 ≥ 8.67', '当前 ' + curV);

process.exit(L.summary('verify-v867') ? 1 : 0);