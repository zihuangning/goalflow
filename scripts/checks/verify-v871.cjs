/* v8.71：中部跟过滤 · peach 捕捉无项目行 · MIT 时间领先
   运行：node scripts/checks/verify-v871.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');

console.log('== v8.71 今日三修 ==');
L.assertContains('中部跟焦点', 'peachProjectFocusWfId()', uiJs);
L.assertFnContains('peach 捕捉极简', 'renderInboxCapture', 'minimal: true');
L.assertContains('MIT 时间领先', 'ensureMitLeadsSchedule', uiJs);
L.assertNotContains('peach 清单不重复 MIT 行', 'mitRow: true, micro: true, pomo: true', uiJs);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 8.71 ? L.ok : L.bad)('版本 ≥ 8.71', '当前 ' + curV);

process.exit(L.summary('verify-v871') ? 1 : 0);