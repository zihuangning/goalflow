/* v8.47 单元：空闲顺排 / 明日 planDate / 可排叶子判定
   运行：node scripts/tests/unit/unit-v847-pack-schedule.cjs */
const L = require('../lib.cjs');
const app = L.requireApp();
const state = app.__testState();

console.log('== 单元 · v8.47 排期强制空闲 ==');

function reset() {
  state.activeWorkflowId = 'wf1';
  state.topId = 'n1';
  state.topWfId = 'wf1';
  state.nodes = [
    { id: 'root', text: '根' },
    { id: 'n1', parentId: 'root', text: 'MIT', scale: 'day', time: '', estimateMinutes: 30, done: false },
    { id: 'n2', parentId: 'root', text: '第二件', scale: 'day', time: '', estimateMinutes: 30, done: false },
    { id: 'h1', parentId: 'root', text: '习惯', role: 'habit', scale: 'day', time: '', estimateMinutes: 15, done: false },
  ];
  state.workflows = [{ id: 'wf1', name: '主', nodes: state.nodes, archived: false }];
  if (!state.meta) state.meta = {};
  state.meta.tomorrowMit = null;
  state.meta.capacity = { wf1: { wins: [{ start: '09:00', mins: 180 }] } };
}

reset();
L.eq('习惯不可强制排', app.isSchedulableExecLeaf(state.nodes[3]), false);
L.eq('普通叶子可排', app.isSchedulableExecLeaf(state.nodes[1]), true);

const pool = [
  { node: state.nodes[1], wfId: 'wf1', wfName: '主', isWfTop: true },
  { node: state.nodes[2], wfId: 'wf1', wfName: '主' },
  { node: state.nodes[3], wfId: 'wf1', wfName: '主' },
];
const r = app.packTodayExecSchedule({ pool, quiet: true, nowMin: 8 * 60, persist: false });
L.eq('缺时叶子被排 2 项（跳过习惯）', r.packed, 2);
L.eq('MIT 有开始时间', state.nodes[1].time, '09:00');
L.eq('第二件顺接空闲', state.nodes[2].time, '09:40');
L.eq('习惯仍无强制 time', state.nodes[3].time, '');
L.truthy('MIT 有闹钟默认', !!state.nodes[1].remindAt);

// 明日 planDate
state.nodes[1].time = ''; state.nodes[1].timeDk = ''; state.nodes[1].planDate = '';
state.nodes[2].time = ''; state.nodes[2].timeDk = ''; state.nodes[2].planDate = '2026-11-26T00:00';
state.meta.tomorrowMit = { forDate: '2026-11-26', wfId: 'wf1', nodeId: 'n1', text: 'MIT' };
const tmr = app.packTomorrowPlanDates({ dayDk: '2026-11-26', persist: false });
L.truthy('明日至少排 1 项', tmr.packed >= 1);
L.eq('明日 MIT 优先占窗起点', state.nodes[1].planDate, '2026-11-26T09:00');
L.eq('明日已有显式午夜时间不重排', state.nodes[2].planDate, '2026-11-26T00:00');

// dayDk 占用探测
{
  state.workflows[0].nodes = [{ id: 'a', planDate: '2026-11-27T09:00', estimateMinutes: 30, done: false }];
  state.nodes = state.workflows[0].nodes;
  const hm = app.nextFreeTimeToday('wf1', 30, { dayDk: '2026-11-27', nowMin: 0 });
  L.eq('明日占用后下一空闲', hm, '09:40');
}

process.exit(L.summary('unit-v847-pack-schedule') ? 1 : 0);
