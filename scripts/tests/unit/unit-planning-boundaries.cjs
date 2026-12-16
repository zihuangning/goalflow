/* 共享脚本作用域，隔离存储和 UI；调用真正的计划、提醒和项目命令。 */
const L = require('../lib.cjs');
const { APP_SCRIPT_PARTS, readConcat } = require('../../app-scripts.cjs');
const events = { saves: 0, refreshes: 0, reject: false };
const app = new Function('events', 'let document; const localStorage = {getItem: () => null};\n' + readConcat(APP_SCRIPT_PARTS) + `
  save = () => { events.saves++; return !events.reject; };
  afterChange = () => { events.refreshes++; };
  showToast = () => {};
  showUndoToast = (_, undo) => { events.undo = undo; };
  return {state, dateKey, convertDuePlanDate, nextFreeTimeToday, packTodayExecSchedule,
    backfillAISchedule, promoteNodeToToday,
    packTomorrowPlanDates, resolveTimeConflicts, setTodayTaskTime, unarchiveWorkflow,
    todayScheduleDraft, planDaySlots, workflowDayLoad, serializeNodes, scrubStaleTodayTimes};
`)(events);
const s = app.state;
const today = app.dateKey();
const leaf = id => ({ id, parentId: 'r', text: id, scale: 'day', estimateMinutes: 30, time: '', planDate: '' });
const a = leaf('a'), b = leaf('b');
const wf = { id: 'A', name: '甲', nodes: [{ id: 'r', text: '根' }, a, b] };
Object.assign(s, { workflows: [wf], activeWorkflowId: wf.id, nodes: wf.nodes, topId: null });
s.meta.capacity = { globalWorkdayWins: [{ start: '09:00', mins: 120 }], globalWeekendWins: [{ start: '15:00', mins: 120 }] };
for (const [dayDk, hm] of [['2026-12-18', '09:00'], ['2026-12-19', '15:00']]) {
  L.eq('按目标日选择窗口 ' + dayDk, app.nextFreeTimeToday('A', 30, { dayDk }), hm);
  const task = { ...leaf('ai'), planDate: dayDk };
  app.backfillAISchedule([task], new Date(dayDk + 'T00:00:00'));
  L.eq('AI 回填也按目标日选窗口 ' + dayDk, task.planDate || dayDk + 'T' + task.time, dayDk + 'T' + hm);
}
const fixed = { ...leaf('fixed'), planDate: '2030-01-01', estimateMinutes: 180 };
app.backfillAISchedule([fixed], new Date('2030-01-01T00:00:00'));
L.eq('指定日期容不下时不硬塞到窗口尾', fixed.planDate, '2030-01-01');
s.meta.capacity = { A: { wins: [{ start: '09:00', mins: 30 }] } };
Object.assign(a, { time: '14:00', timeDk: L.dkOf(L.daysAgo(1)) });
b.planDate = today;
s.meta.tomorrowMit = { wfId: 'A', nodeId: 'a', forDate: today };
const r = app.packTomorrowPlanDates({ dayDk: today, persist: false });
L.eq('容量不足明确返回失败数', r.failed, 1);
app.convertDuePlanDate(a);
app.convertDuePlanDate(b);
L.eq('昨日时刻不覆盖新的明日重点', a.time, '09:00');
L.eq('窗口满不转为凌晨任务', b.time, '');
const midnight = { planDate: today + 'T00:00' };
app.convertDuePlanDate(midnight);
L.eq('显式午夜仍可安排', midnight.time, '00:00');
const edited = { planDate: today + 'T09:00', time: '11:00', timeDk: today };
app.convertDuePlanDate(edited);
L.eq('保留当天已编辑的时间', edited.time, '11:00');
L.eq('非补零时间按分钟排序', app.resolveTimeConflicts([{ time: '9:00' }, { time: '10:00' }]).changed, 0);
s.meta.capacity.A.wins[0].mins = 120;
a.time = '09:30';
L.eq('任务前也要留 10 分钟', app.nextFreeTimeToday('A', 30, 480), '10:10');
L.eq('恰好结束时也要留缓冲', app.nextFreeTimeToday('A', 30, 600), '10:10');
a.time = '';
app.packTodayExecSchedule({ pool: [{ wfId: 'A', node: a }], nowMin: 480, persist: false, quiet: true });
L.eq('排期补提醒不越权保存', events.saves, 0);
L.truthy('确实生成了自动提醒', a.remindAt);
app.setTodayTaskTime('A', 'a', '');
L.eq('清时间时同步清自动提醒', a.remindAt, null);
Object.assign(a, { time: '09:00', remindAt: 123, _remindManual: true });
app.setTodayTaskTime('A', 'a', '');
L.eq('手动提醒不被清除', a.remindAt, 123);
wf.archived = true;
events.reject = true;
const before = events.refreshes;
app.unarchiveWorkflow('A');
L.eq('恢复项目被拒写应回滚且不刷新', [wf.archived, events.refreshes], [true, before]);
events.reject = false;
app.unarchiveWorkflow('A');
const other = leaf('a');
s.workflows.push({ id: 'B', name: '乙', nodes: [{ id: 'r', text: '根' }, other] });
s.meta.capacity.B = { wins: [{ start: '09:00', mins: 120 }] };
app.setTodayTaskTime('A', 'a', '09:00', false, true);
L.eq('锁定日期随树保存', app.serializeNodes([a])[0].timeLockDk, today);
const opts = { pool: [{ wfId: 'A', node: a }, { wfId: 'B', node: other }], repack: true, nowMin: 480, quiet: true };
const saves = events.saves;
const draft = app.todayScheduleDraft(opts);
L.eq('预览不改节点或提交', [a.time, other.time, events.saves], ['09:00', '', saves]);
L.eq('不同项目同 ID 仍避让锁定块', draft.rows.map(r => r.to), ['09:00', '09:40']);
events.reject = true;
L.truthy('拒写返回失败', app.packTodayExecSchedule({ ...opts, expected: draft }).saveFailed);
L.eq('拒写还原所有时间和提醒', [other.time, other.remindAt, a.time, a.remindAt], ['', undefined, '09:00', 123]);
events.reject = false;
other.time = '10:30';
L.truthy('预览后改时拒绝过期确认', app.packTodayExecSchedule({ ...opts, expected: draft }).stale);
L.eq('过期确认不覆盖', other.time, '10:30');
const fresh = app.todayScheduleDraft(opts);
const startCount = events.saves;
app.packTodayExecSchedule({ ...opts, expected: fresh });
L.eq('确认后只提交一次', [other.time, events.saves - startCount], ['09:40', 1]);
app.scrubStaleTodayTimes([a], L.dkOf(L.daysAgo(-1)));
L.eq('时间锁不跨日', a.timeLockDk, '');
const request = Object.freeze({ wfId: 'B', nodeId: 'a', duration: 30, spans: [[540, 600]], from: '' });
const day = app.planDaySlots([request], Object.freeze([[540, 600, 'A', 'a', true]]), 480);
L.truthy('排不下时解释锁定冲突', day[0].reason.includes('锁定'));
other.overdue = true;
const load = app.workflowDayLoad('B', opts.pool, [
  { wfId: 'B', est: 20, act: 10 }, { wfId: 'A', est: 60, act: 99 }, { wfId: 'B', habit: true, act: 15 },
], [[540, 660]]);
L.eq('项目负荷区分计划/实耗/余量与逾期', [load.planned, load.actual, load.balance, load.overdue], [50, 10, 80, 1]);
Object.assign(b, { scale: 'week', planDate: '2030-01-01T15:00', deadlineAnchor: '2026-11-01' });
events.reject = true;
app.promoteNodeToToday('b');
L.eq('提到今天被拒写不改原计划或提示成功', [b.scale, b.planDate, b.deadlineAnchor, !!events.undo],
  ['week', '2030-01-01T15:00', '2026-11-01', false]);
events.reject = false;
app.promoteNodeToToday('b');
b.time = '18:22';
events.undo();
L.eq('提到今天后又手动改时，拒绝过期撤回', b.time, '18:22');
process.exitCode = L.summary('unit-planning-boundaries') ? 1 : 0;
