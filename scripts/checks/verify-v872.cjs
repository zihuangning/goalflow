/* v8.72：侧栏/移动时间流与今日汇总排期同源
   运行：node scripts/checks/verify-v872.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const appJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/app.js'), 'utf8');

console.log('== v8.72 时间流 = 今日汇总排期 ==');
L.assertFnContains('合并排期条目', 'todayMergedScheduleEntries', 'node.time', uiJs);
L.assertFnContains('汇总用合并条目', 'todayHubMergedScheduleHtml', 'todayMergedScheduleEntries', uiJs);
L.assertFnContains('时间流用合并条目', 'todayTimelineStreamEntries', 'todayMergedScheduleEntries', uiJs);
L.assertFnContains('侧栏刷新默认用全项目池', 'refreshTodayAsideTimeline', 'todaySchedulePoolAll({ quiet: true })', uiJs);
L.assertFnContains('汇总刷新侧栏流', 'renderTodayHubPanel', 'refreshTodayAsideTimeline', uiJs);
L.assertFnNotContains('汇总入口不清过滤', 'openTodayScheduleHub', 'clearTodayWfFilter', uiJs);
L.assertFnContains('项目卡再点不清', 'toggleTodayWfFilter', 'setTodayWfFilter(wfId)', uiJs);
L.assertNotContains('无「过滤中」按钮', 'todayWfOnlyBtn', html);
L.assertContains('测试导出 todayMergedScheduleEntries', 'todayMergedScheduleEntries', appJs);
L.assertContains('测试导出 todaySchedulePoolAll', 'todaySchedulePoolAll', appJs);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 8.73 ? L.ok : L.bad)('版本 ≥ 8.73', '当前 ' + curV);

process.exit(L.summary('verify-v872') ? 1 : 0);