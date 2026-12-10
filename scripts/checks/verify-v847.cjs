/* v8.47：执行清单强制空闲排期 + 闹钟；晨/晚仪式挂钩；提前完成顺延询问
   运行：node scripts/checks/verify-v847.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const appJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/app.js'), 'utf8');

console.log('== v8.47 核查 ==');

L.assertFnContains('空闲查找支持 dayDk', 'nextFreeTimeToday', 'dayDk');
L.assertFnContains('可排叶子判定', 'isSchedulableExecLeaf', "role === 'habit'");
L.assertFnContains('今日空闲顺排', 'packTodayExecSchedule', 'ensureRemindDefaults');
L.assertFnContains('明日 planDate 顺排', 'packTomorrowPlanDates', 'tomorrowMit');
L.assertFnContains('提前完成询问', 'offerPullForwardAfterEarlyFinish', '调整后续');
L.assertFnContains('渲染前全项目顺排', 'renderTodayPanel', 'todaySchedulePoolAll');
L.assertFnContains('晨计划补排期', 'openRitualModal', 'packTodayExecSchedule');
L.assertFnContains('晚总结重排明日', 'openRitualModal', 'packTomorrowPlanDates');
L.assertFnContains('继续用空闲明日', 'openRitualModal', "dayDk: tmr");
L.assertContains('导出 packTodayExecSchedule', 'packTodayExecSchedule', appJs);
L.assertContains('勾选后询问前移', 'offerPullForwardAfterEarlyFinish', uiJs);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 8.47 ? L.ok : L.bad)('版本 ≥ 8.47', '当前 ' + curV);

process.exit(L.summary('verify-v847') ? 1 : 0);
