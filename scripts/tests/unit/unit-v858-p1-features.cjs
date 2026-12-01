/* 单元 · v8.58 P1：习惯→KR / 时间板 / Focus / 滚存候选 / 周报导出
   运行：node scripts/tests/unit/unit-v858-p1-features.cjs */
const L = require('../lib.cjs');
const app = L.requireApp();

console.log('== 单元 · v8.58 P1 ==');

const s = app.__testState();
s.meta = s.meta || {};
s.meta.executionLog = {};
s.meta.scoreLog = {};
s.meta.weekPlans = {};
s.workflows = [{
  id: 'wf1', name: '测', nodes: [
    { id: 'root', text: '根', parentId: null, im: 4, ur: 2 },
    { id: 'kr1', text: 'KR 阅读量', parentId: 'root', role: 'KR', targetNum: 10, targetDone: 2, im: 4, ur: 2, conf: 3 },
    { id: 'h1', text: '每天阅读', parentId: 'root', role: 'habit', recur: true, scale: 'day', done: false, habitKrId: '', habitKrAdvance: false },
    { id: 'tYear', text: '年度主线', parentId: 'root', scale: 'year', im: 5, ur: 2, done: false },
    { id: 'tMonth', text: '月度里程碑', parentId: 'root', scale: 'month', im: 4, ur: 3, done: false },
    { id: 'tWeek', text: '本周行动', parentId: 'root', scale: 'week', im: 4, ur: 4, done: false },
    { id: 'tDay', text: '今日任务', parentId: 'root', scale: 'day', im: 3, ur: 4, done: false },
    { id: 'tOld', text: '逾期未做', parentId: 'root', scale: 'day', im: 4, ur: 5, done: false, overdue: true, daysLeft: -2 },
  ]
}];
s.activeWorkflowId = 'wf1';
s.nodes = s.workflows[0].nodes;
s.topId = 'tDay';
s.topPin = null;

const habit = s.nodes.find(n => n.id === 'h1');
const kr = s.nodes.find(n => n.id === 'kr1');

L.eq('无链接时 advance 返回 null', app.advanceLinkedKrOnHabitDone(habit, true), null);
L.eq('无链接不改 KR', kr.targetDone, 2);

L.truthy('链接成功', app.linkHabitToKr(habit, 'kr1', false));
L.eq('仅链接不 opt-in', habit.habitKrAdvance, false);
L.eq('有链接无 opt-in 不推进', app.advanceLinkedKrOnHabitDone(habit, true), null);
L.eq('KR 仍为 2', kr.targetDone, 2);

L.truthy('开启推进', app.linkHabitToKr(habit, 'kr1', true));
const adv = app.advanceLinkedKrOnHabitDone(habit, true);
L.truthy('推进有返回', !!adv);
L.eq('KR +1', kr.targetDone, 3);
app.advanceLinkedKrOnHabitDone(habit, false);
L.eq('取消回滚', kr.targetDone, 2);

L.eq('拒绝非 KR 链接', app.linkHabitToKr(habit, 'tDay', true), false);

const cols = app.planTimeBoardColumns(s.nodes);
L.truthy('年列有项', cols.year.some(n => n.id === 'tYear'));
L.truthy('月列有项', cols.month.some(n => n.id === 'tMonth'));
L.truthy('周列有项', cols.week.some(n => n.id === 'tWeek'));
L.truthy('日列有项', cols.day.some(n => n.id === 'tDay'));
L.eq('习惯不进时间板', cols.day.some(n => n.id === 'h1') || cols.week.some(n => n.id === 'h1'), false);

const steps = app.reviewActiveKrSteps('week');
L.eq('KR 步进 1 项', steps.length, 1);
L.eq('KR 步进文案', steps[0].node.id, 'kr1');

const focusN = app.todayFocusSetCount();
L.truthy('焦点计数 ≥1（含 MIT）', focusN >= 1);

const rolls = app.unfinishedRolloverCandidates();
L.truthy('滚存含逾期', rolls.some(c => c.node.id === 'tOld'));

const md = app.buildWeeklyMarkdownReport({ cycle: 'week' });
L.truthy('周报含标题', md.indexOf('# GoalFlow 周报') === 0);
L.truthy('周报含进行中 KR', md.indexOf('KR 阅读量') >= 0);

s.meta.executionLog['2026-01-15'] = { entries: [{ nodeId: 'tDay', wfId: 'wf1' }], byWorkflow: { wf1: 1 }, completedCount: 1 };
s.meta.scoreLog['2026-01-15'] = { entries: [{ kind: 'done', score: 8 }] };
const wrap = app.buildYearWrappedMarkdown({ year: 2026 });
L.truthy('Wrapped 标题', wrap.indexOf('Year Wrapped') >= 0);
L.truthy('Wrapped 有完成数', wrap.indexOf('完成条目') >= 0);

process.exit(L.summary('unit-v858-p1-features') ? 1 : 0);
