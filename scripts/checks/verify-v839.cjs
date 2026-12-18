/* v8.39 peach 桌面：执行/习惯分区 + 简行 + peach-slots
   运行：node scripts/checks/verify-v839.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const layoutCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/layout.css'), 'utf8');

console.log('== v8.39 核查 ==');

L.assertContains('peachTodaySub', 'id="peachTodaySub"', html);
L.assertFnContains('peach sections', 'todayExecShellHtml', 'peach-section--exec');
L.assertFnContains('habits section', 'todayHabitsBlockHtml', 'peach-section--habits');
L.assertContains('peach-slots toggle', "peach-slots'", uiJs);
L.assertContains('today-row--peach skin', 'today-row--peach', uiJs);
L.assertContains('peach row css', 'peach-slots', layoutCss);
L.assertContains('view-today max', '#view-today.view', layoutCss);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 8.39 ? L.ok : L.bad)('版本 ≥ 8.39', '当前 ' + curV);
L.assertNotContains('no motion.div hack', 'motion.div', uiJs);

process.exit(L.summary('verify-v839') ? 1 : 0);