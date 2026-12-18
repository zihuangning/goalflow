/* v8.45 桌面：晚总结底可见 / 进度口径 / MIT 进清单 / 勾选不叠圆方 / 习惯线索生效
   运行：node scripts/checks/verify-v845.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const modelJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');
const featCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/features.css'), 'utf8');
const layoutCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/layout.css'), 'utf8');
const appJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/app.js'), 'utf8');

console.log('== v8.45 核查 ==');

L.assertContains('rt-body 无死 56vh', 'max-height: none', featCss);
L.assertFnContains('进度统一口径', 'todayProgressCounts', 'openN');
L.assertFnContains('脉搏用 todayProgressCounts', 'renderTodayPulse', 'todayProgressCounts()');
L.assertFnContains('peach 进度同口径', 'peachProgressBlockHtml', 'todayProgressCounts()');
L.assertFnContains('全局进度不按项目筛选', 'todayProgressCounts', 'respectFilter: false');
L.assertFnContains('清单角标统计本次实际呈现的任务和习惯', 'renderTodayPanel', 'const execCount = taskPool.length + habitPool.length');
L.assertFnContains('peach 清单标 MIT 行', 'todayExecOrderedRowsHtml', 'opts.mitRow = true');
L.assertContains('勾选 appearance none', 'appearance:none', layoutCss);
L.assertContains('勾选圆形在 input', 'border-radius:50%', layoutCss);
L.assertFnContains('线索匹配', 'textMatchesHabitAnchor', 'includes');
L.assertFnContains('完成触发线索', 'setNodeDoneInWorkflow', 'fireHabitAnchorsFromText');
L.assertContains('线索到了按钮', 'data-anchorfire', uiJs);
L.assertContains('导出 fireHabitAnchorsFromText', 'fireHabitAnchorsFromText', appJs);
L.assertContains('newNode 含 anchor', "anchor: ''", modelJs);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 8.45 ? L.ok : L.bad)('版本 ≥ 8.45', '当前 ' + curV);

process.exit(L.summary('verify-v845') ? 1 : 0);
