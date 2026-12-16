/* v8.48 单元：今日排期项目顺序 / 逾期补做名额 / 视图过滤 / 自动顺排优先
   运行：node scripts/tests/unit/unit-v848-today-schedule.cjs */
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
function ensureDomStub() {
  if (global.document && global.document.getElementById) return;
  global.document = { getElementById: () => ({ checked: false, textContent: '' }) };
}
const state = app.__testState();

console.log('== 单元 · v8.48 今日排期（项目顺序） ==');

function leaf(id, extra) {
  const d = L.daysAgo(2);
  const dk = L.dkOf(d);
  return Object.assign({
    id, parentId: 'root', text: id, scale: 'week', done: false,
    estimateMinutes: 60, im: 3, ur: 3,
    deadline: dk, deadlineDate: d.getTime(), planDate: '',
  }, extra || {});
}

function resetTwoWf() {
  state.meta = state.meta || {};
  state.meta.prefs = state.meta.prefs || {};
  state.meta.prefs.todayWfOrder = ['wfA', 'wfB'];
  state.meta.prefs.todayWfOverdueSlots = 1;
  state.workflows = [
    {
      id: 'wfA', name: '甲', archived: false, nodes: [
        { id: 'root', text: 'r' },
        leaf('a1'),
      ],
    },
    {
      id: 'wfB', name: '乙', archived: false, nodes: [
        { id: 'root', text: 'r' },
        leaf('b1'),
      ],
    },
  ];
  state.activeWorkflowId = 'wfB';
  state.nodes = state.workflows[1].nodes;
  try { app.clearTodayWfFilter(); } catch (e) { }
}

resetTwoWf();
L.eq('项目顺序甲在前', app.workflowsOrderedForToday().map(w => w.id), ['wfA', 'wfB']);
L.truthy('乙为当前编辑不改变甲的 rank0', app.workflowTodayRank('wfA') === 0);
L.truthy('仅 rank0 允许逾期补做', app.allowOverdueMakeupForWorkflow('wfA'));
L.truthy('rank1 不允许纯逾期补做', !app.allowOverdueMakeupForWorkflow('wfB'));

ensureDomStub();
state.workflows.forEach(w => { app.recomputeSchedule(w.nodes); app.computeTree(w.nodes); });
const poolA = app.todayExecutionPoolFor(state.workflows[0].nodes, 480, { allowOverdueMakeup: true });
const poolB = app.todayExecutionPoolFor(state.workflows[1].nodes, 480, { allowOverdueMakeup: false });
L.eq('甲逾期叶进池', poolA.map(n => n.id), ['a1']);
L.eq('乙逾期叶不进池', poolB.map(n => n.id), []);

ensureDomStub();
const agg = app.todayAggregatedPool({ respectFilter: false });
L.truthy('汇总池含甲不含乙逾期', agg.some(e => e.node.id === 'a1') && !agg.some(e => e.node.id === 'b1'));

// 顺排：高顺位项目先占 time
state.workflows[0].nodes[1].time = '';
state.workflows[1].nodes[1].scale = 'day';
state.workflows[1].nodes[1].daysLeft = 0;
state.workflows[1].nodes[1].overdue = false;
state.workflows[1].nodes[1].time = '';
state.meta.capacity = { wfA: { wins: [{ start: '09:00', mins: 120 }] }, wfB: { wins: [{ start: '09:00', mins: 120 }] } };
const packPool = [
  { node: state.workflows[1].nodes[1], wfId: 'wfB', wfName: '乙' },
  { node: state.workflows[0].nodes[1], wfId: 'wfA', wfName: '甲' },
];
const r = app.packTodayExecSchedule({ pool: packPool, quiet: true, nowMin: 8 * 60, persist: false });
L.truthy('顺排至少 1 项', r.packed >= 1);
L.eq('顺位靠前先占 09:00', state.workflows[0].nodes[1].time, '09:00');

// 过滤不写入 state.activeWorkflowId
const prevActive = state.activeWorkflowId;
app.setTodayWfFilter('wfA');
L.eq('过滤后仍编辑乙', state.activeWorkflowId, prevActive);
ensureDomStub();
const aggFilt = app.todayAggregatedPool();
L.truthy('过滤后只有甲', aggFilt.length === 1 && aggFilt[0].wfId === 'wfA');
app.clearTodayWfFilter();

// 移动顺序
app.moveWorkflowTodayOrder('wfB', -1);
L.eq('乙上移后排第一', app.workflowsOrderedForToday()[0].id, 'wfB');

// 边界：0 项目
state.workflows = [];
L.eq('无项目时顺序为空', app.workflowsOrderedForToday().length, 0);

// 边界：todayWfOverdueSlots 扩到 2
resetTwoWf();
state.meta.prefs.todayWfOverdueSlots = 2;
L.truthy('两槽时乙也可逾期补做', app.allowOverdueMakeupForWorkflow('wfB'));
ensureDomStub();
app.recomputeSchedule(state.workflows[1].nodes);
const poolB2 = app.todayExecutionPoolFor(state.workflows[1].nodes, 480, { allowOverdueMakeup: true });
L.eq('乙逾期叶进池', poolB2.map(n => n.id), ['b1']);

process.exit(L.summary('unit-v848-today-schedule') ? 1 : 0);