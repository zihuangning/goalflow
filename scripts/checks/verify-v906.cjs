/* v9.06：AI 分解少习惯 + 待办不误标 recur + 向导习惯带时刻 */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
const model = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');
const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(L.ROOT, 'assets/js/app.js'), 'utf8');

console.log('== v9.06 AI 习惯/待办分解 ==');
L.assertContains('applySuggestions skipRecur', 'skipRecur', model);
L.assertContains('insertAITasks skipRecur', 'skipRecur: true, skipHabitRole: true', model);
L.assertContains('prompt 习惯上限', 'everyday:true 最多 1 条', model);
L.assertContains('结果弹窗习惯计数', "n.role === 'habit'", model);
L.assertContains('向导习惯 time', 'stampNodeTimeDk(node)', model);
L.assertContains('向导习惯 recur', "x.type === '习惯'", model);
const vs = [...html.matchAll(/\?v=([\d.]+)/g)].map(m => parseFloat(m[1]));
(vs.length && vs.every(v => v >= 9.06) ? L.ok : L.bad)('index 全部 ?v≥9.06', '当前 ' + vs.join('/'));
L.assertContains('export insertAITasks', 'insertAITasks, validAITaskBatch', app);

process.exit(L.summary('verify-v906') ? 1 : 0);