/* v8.40 移动 peach + 弹窗关闭钮
   运行：node scripts/checks/verify-v840.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const modelJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');
const mobileCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/mobile.css'), 'utf8');

console.log('== v8.40 核查 ==');

L.assertFnContains('stream sheet closeId', 'openPeachStreamSheet', "closeId: 'psClose'");
L.assertFnContains('openModal mh-x fallback', 'openModalMask', '.modal .mh-x');
L.assertContains('peach mobile hide topbar', "header.topbar { display: none", mobileCss);
/* v8.41：移动藏 peach-nav（改用 mtab），不再要求 .peach-nav-btn 触控规则 */
L.assertContains('peach nav hidden or touch', 'peach-nav', mobileCss);
L.assertContains('peach modal z', 'z-index: 120', mobileCss);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 8.40 ? L.ok : L.bad)('版本 ≥ 8.40', '当前 ' + curV);

process.exit(L.summary('verify-v840') ? 1 : 0);