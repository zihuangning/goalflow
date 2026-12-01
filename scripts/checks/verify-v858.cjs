/* v8.58 P1 + 增删改门禁接线 —— 结构守卫
   运行：node scripts/checks/verify-v858.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
console.log('== v8.58 P1 / 门禁 ==');

L.assertContains('planTimeBoard 容器', 'id="planTimeBoard"', html);
L.assertContains('习惯 KR 链接 UI', 'hbKrLink');
L.assertContains('习惯 KR 推进勾选', 'hbKrAdvance');
L.assertContains('KR 检查 tab', "data-tab=\"kr\"");
L.assertContains('滚存按钮', 'btnRolloverToday');
L.assertContains('Focus 软警告', 'focusSoftWarn');
L.assertContains('周报导出按钮', 'setExportWeekMd');
L.assertContains('Year Wrapped 按钮', 'setExportWrapped');
L.assertFnContains('setNodeDone 调习惯推进', 'setNodeDone', 'advanceLinkedKrOnHabitDone');
L.assertContains('plan 渲染链含时间板', 'renderPlanTimeBoard');
L.assertContains('VIEW_GROUP plan 挂时间板', 'plan: () => [renderSmart, renderTreeEditor, renderPlanTimeBoard]');
L.assertContains('serialize 含 habitKrId', 'habitKrId: n.habitKrId');

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 8.58 ? L.ok : L.bad)('版本 ≥ 8.58', '当前 ' + curV);

process.exit(L.summary('verify-v858') ? 1 : 0);
