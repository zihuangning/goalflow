/* v9.23：拒写回滚、晨 keep 提示、DOM 探针 todaySlots、Story 时钟拨日
   运行：node scripts/checks/verify-v923.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const model = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');
const ui = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const snap = fs.readFileSync(path.join(L.ROOT, 'scripts/e2e/lib/dom-snapshot.cjs'), 'utf8');
const runner = fs.readFileSync(path.join(L.ROOT, 'scripts/e2e/lib/story-runner.cjs'), 'utf8');
const appJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/app.js'), 'utf8');

console.log('== v9.23 数据拒写与 Story 探针 ==');

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 9.23 ? L.ok : L.bad)('版本 ≥ 9.23', '当前 ' + curV);

L.assertContains('置顶深拷贝回滚', 'JSON.parse(JSON.stringify(state.meta.todayListPins', model);
L.assertFnContains('置顶拒写还原', 'toggleTodayListPin', 'state.meta.todayListPins = prevPins');
L.assertFnContains('缓冲 captureFields', 'applyCalibratedBuffer', 'captureFields(node, [\'estimateMinutes\'])');
L.assertFnContains('缓冲拒写回滚', 'applyCalibratedBuffer', 'undos.forEach(undo => undo())');
L.assertFnContains('保鲜拒写回滚', 'afterChange', 'undos.forEach(undo => undo())');
L.assertContains('晨 keep 拒写提示', '保存失败，今日计划未确认', ui);
L.assertContains('DOM 探针含 todaySlots', "'todayPanel', 'todaySlots', 'todayHubPanel'", snap);
L.assertContains('Story 拨日先解钉', 'clock.setSystemTime(now)', runner);
L.assertContains('Story 拨日再快进', 'clock.fastForward(action.ms)', runner);
L.assertContains('Story 拨日后钉住', 'clock.setFixedTime(now + ms)', runner);
L.assertContains('导出 applyCalibratedBuffer', 'applyCalibratedBuffer', appJs);
L.assertContains('wrapPeachExecAll id', 'id="peachExecAll"', ui);

process.exit(L.summary('verify-v923') ? 1 : 0);
