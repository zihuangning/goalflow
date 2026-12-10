/* v8.81：排程排序契约守卫（compareHm、时间流不 unshift、查看不改 MIT 时刻）
   运行：node scripts/checks/verify-v881.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const modelJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const appJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/app.js'), 'utf8');

console.log('== v8.81 排程排序契约 ==');
L.assertFnContains('compareHm 用于执行排序', 'sortTodayExecEntries', 'compareHm', modelJs);
L.assertFnContains('merged 用 compareHm', 'todayMergedScheduleEntries', 'compareHm', uiJs);
L.assertContains('todayTimelineStreamEntries 不重排 MIT', 'return todayMergedScheduleEntries(pool)', uiJs);
L.assertFnNotContains('syncTop 不写任务时刻', 'syncTop', '.time =', uiJs);
L.assertFnContains('查看池默认 skipMitLead', 'todaySchedulePoolAll', 'skipMitLead !== false', uiJs);
L.assertContains('导出 compareHm', 'compareHm', appJs);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 8.81 ? L.ok : L.bad)('版本 ≥ 8.81', '当前 ' + curV);

process.exit(L.summary('verify-v881') ? 1 : 0);