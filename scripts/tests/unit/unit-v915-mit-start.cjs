/* v9.15：晨计划确认后，无时刻的 MIT 占下一个空档，已有时刻不覆盖 */
const L = require('../lib.cjs');
const app = L.requireApp();
const state = app.__testState();

console.log('== 单元 · v9.15 MIT 补开始时刻 ==');

state.activeWorkflowId = 'wf1';
state.topId = 'mit';
state.topWfId = 'wf1';
state.workflows = [{
  id: 'wf1', name: '主', archived: false,
  nodes: [
    { id: 'root', text: '根' },
    { id: 'mit', parentId: 'root', text: 'MIT', scale: 'day', time: '', estimateMinutes: 30, done: false },
  ],
}];
state.nodes = state.workflows[0].nodes;
if (!state.meta) state.meta = {};
state.meta.capacity = { wf1: { wins: [{ start: '09:00', mins: 180 }] } };

L.eq('空时刻会被补上', app.ensureTodayMitHasStartTime({ persist: false, nowMin: 9 * 60 }), true);
L.truthy('补上的是时刻', /^\d{2}:\d{2}$/.test(state.nodes[1].time));

const kept = state.nodes[1].time;
state.nodes[1].time = '10:15';
L.eq('已有时刻不覆盖', app.ensureTodayMitHasStartTime({ persist: false }), false);
L.eq('时刻仍是 10:15', state.nodes[1].time, '10:15');
L.truthy('先前补上的时刻格式合法', /^\d{2}:\d{2}$/.test(kept));

state.workflows[0].nodes.push({
  id: 'late', parentId: 'root', text: '窗口外', scale: 'day', time: '', estimateMinutes: 30, done: false,
});
state.nodes = state.workflows[0].nodes;
state.nodes[1].time = '09:00';
state.nodes[1].timeDk = L.dkOf(new Date());
state.meta.capacity = { wf1: { wins: [{ start: '09:00', mins: 40 }] } };
const packed = app.packTodayExecSchedule({
  pool: [
    { node: state.nodes[1], wfId: 'wf1', wfName: '主' },
    { node: state.nodes[2], wfId: 'wf1', wfName: '主' },
  ],
  quiet: true, persist: false, nowMin: 9 * 60, placeUnscheduled: true,
});
L.truthy('窗口不够仍写出开始时刻', packed.packed >= 1);
L.eq('已有时刻保持 09:00', state.nodes[1].time, '09:00');
L.truthy('未排项拿到时刻', /^\d{2}:\d{2}$/.test(state.nodes[2].time));

process.exit(L.summary('unit-v915-mit-start') ? 1 : 0);
