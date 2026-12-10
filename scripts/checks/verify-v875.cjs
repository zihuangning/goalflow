/* v8.75+/8.81：时间流 MIT 标签 + wfId 配对（按时刻，不位首 unshift）
   运行：node scripts/checks/verify-v875.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const appJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/app.js'), 'utf8');

console.log('== v8.75 时间流 MIT ==');
L.assertFnContains('wfId 配对', 'renderTodayTimelineStreamHtml', 'ent.wfId === mitWfId', uiJs);
L.assertContains('时间流不重排 MIT', 'return todayMergedScheduleEntries(pool)', uiJs);
L.assertFnNotContains('todayTimelineStreamEntries 不 unshift', 'todayTimelineStreamEntries', 'unshift', uiJs);
L.assertContains('导出 resolveTodayStreamMit', 'resolveTodayStreamMit', appJs);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 8.75 ? L.ok : L.bad)('版本 ≥ 8.75', '当前 ' + curV);

process.exit(L.summary('verify-v875') ? 1 : 0);