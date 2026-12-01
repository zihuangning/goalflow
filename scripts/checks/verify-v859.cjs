/* v8.59：晨间保持/调整分流 + 汇总态点项目退出 hub
   运行：node scripts/checks/verify-v859.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const appJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/app.js'), 'utf8');
const unit = fs.readFileSync(path.join(L.ROOT, 'scripts/tests/unit/unit-v859-hub-filter-exit.cjs'), 'utf8');

console.log('== v8.59 晨间按钮分流 ==');
L.assertContains('保持模式', "finishMorning('keep')", uiJs);
L.assertContains('调整模式', "finishMorning('adjust')", uiJs);
L.assertContains('保持会排程', "mode === 'keep'", uiJs);
L.assertContains('保持 toast', '保持今日计划，开始一天', uiJs);
L.assertContains('调整 toast', '去调整：可改开始时间', uiJs);

console.log('\n== v8.59 汇总点项目 ==');
L.assertFnContains('过滤先退 hub', 'toggleTodayWfFilter', "_todaySubview === 'hub'", uiJs);
L.assertContains('导出 setTodaySubview', 'setTodaySubview', appJs);
L.assertContains('导出 toggleTodayWfFilter', 'toggleTodayWfFilter', appJs);
L.assertContains('单元覆盖', 'toggleTodayWfFilter', unit);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 8.59 ? L.ok : L.bad)('版本 ≥ 8.59', '当前 ' + curV);

process.exit(L.summary('verify-v859') ? 1 : 0);
