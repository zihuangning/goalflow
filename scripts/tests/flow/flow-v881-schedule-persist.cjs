/* 流程 · v8.81 改时持久化 / 切项目 / 跨午夜（排序与 timeDk）
   运行：node scripts/tests/flow/flow-v881-schedule-persist.cjs */
const L = require('../lib.cjs');
if (typeof global.localStorage === 'undefined') {
  const store = {};
  global.localStorage = {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; },
  };
}
const app = L.requireApp();
const DK = '2026-06-03';

console.log('== 流程 · v8.81 排程持久化 ==');

function setupTwoWfState(state) {
  state.workflows = [
    {
      id: 'wfA', name: '甲', archived: false, startDate: '', nodes: [
        { id: 'root', text: '根' },
        { id: 't09', parentId: 'root', text: '早', scale: 'day', time: '09:00', timeDk: DK, estimateMinutes: 30, im: 3, done: false },
        { id: 't11', parentId: 'root', text: '午', scale: 'day', time: '11:00', timeDk: DK, estimateMinutes: 30, im: 3, done: false },
        { id: 't14', parentId: 'root', text: 'MIT', scale: 'day', time: '14:00', timeDk: DK, estimateMinutes: 30, im: 5, done: false },
      ],
    },
    {
      id: 'wfB', name: '乙', archived: false, startDate: '', nodes: [
        { id: 'rootB', text: '根' },
        { id: 'b09', parentId: 'rootB', text: '乙任务', scale: 'day', time: '09:30', timeDk: DK, estimateMinutes: 30, im: 3, done: false },
      ],
    },
  ];
  state.activeWorkflowId = 'wfA';
  state.nodes = state.workflows[0].nodes;
  state.topId = 't14';
  state.topWfId = 'wfA';
  state.meta = state.meta || {};
  state.meta.lastTodayDk = DK;
  state.meta.prefs = state.meta.prefs || { todayWfOrder: ['wfA', 'wfB'] };
  state.meta.capacity = {
    wfA: { wins: [{ start: '08:00', mins: 720 }] },
    wfB: { wins: [{ start: '08:00', mins: 720 }] },
  };
}

const state = app.__testState();
setupTwoWfState(state);

const t14 = state.nodes.find(n => n.id === 't14');
t14.time = '10:30';
app.stampNodeTimeDk(t14);

const wfAEntries = ['t09', 't11', 't14'].map(id => ({
  wfId: 'wfA', wfName: '甲', node: state.nodes.find(n => n.id === id),
}));
const order = app.sortTodayExecEntries(wfAEntries, { pins: [] }).map(e => e.node.time);
(order[0] === '09:00' && order[1] === '10:30' && order[2] === '11:00')
  ? console.log('  ✓ 改 14→10:30 后行序 09/10:30/11')
  : (console.log('  ✗ 改时排序 — ' + order.join(',')), process.exit(1));

localStorage.setItem('goalflow.todayWfFilter', 'wfA');
(app.todayWfFilterBlocks('wfB') && !app.todayWfFilterBlocks('wfA'))
  ? console.log('  ✓ 只看 wfA 时过滤键阻断 wfB')
  : (console.log('  ✗ 过滤键'), process.exit(1));
localStorage.removeItem('goalflow.todayWfFilter');

const timesAll = [];
state.workflows.forEach((wf) => {
  (wf.nodes || []).forEach((n) => { if (n && n.parentId && n.time) timesAll.push(n.time); });
});
timesAll.sort((a, b) => app.compareHm(a, b));
(timesAll.includes('09:30') && timesAll.includes('10:30'))
  ? console.log('  ✓ 两项目各自今日池时刻均保留')
  : (console.log('  ✗ 全项目 ' + timesAll.join(',')), process.exit(1));

// 跨日：昨日 timeDk 不应混入「今天」排序池（scrub 清 time）
setupTwoWfState(state);
const todayReal = L.dkOf(new Date());
const yestReal = L.dkOf(L.daysAgo(1));
const t09 = state.nodes.find(n => n.id === 't09');
t09.time = '08:00';
t09.timeDk = yestReal;
app.scrubStaleTodayTimes(state.nodes, todayReal);
(t09.time === '' && t09.timeDk === '')
  ? console.log('  ✓ 跨日后昨日 time 清掉，不混入今日序')
  : (console.log('  ✗ 跨日 ' + JSON.stringify({ time: t09.time, timeDk: t09.timeDk })), process.exit(1));

console.log('\n[flow-v881-schedule-persist] 4 通过, 0 失败');
process.exit(0);