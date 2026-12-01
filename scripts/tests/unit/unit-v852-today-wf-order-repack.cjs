/* v8.52 单元：调换项目今日顺位 → 可选重排今日执行
   运行：node scripts/tests/unit/unit-v852-today-wf-order-repack.cjs */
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

console.log('== 单元 · v8.52 项目顺位 + 重排今日 ==');

function leaf(id, extra) {
  const d = L.daysAgo(2);
  const dk = L.dkOf(d);
  return Object.assign({
    id, parentId: 'root', text: id, scale: 'week', done: false,
    estimateMinutes: 60, im: 3, ur: 3,
    deadline: dk, deadlineDate: d.getTime(), planDate: '',
    time: '', timeDk: '',
  }, extra || {});
}

function resetTwoWf() {
  state.meta = state.meta || {};
  state.meta.prefs = state.meta.prefs || {};
  state.meta.prefs.todayWfOrder = ['wfA', 'wfB'];
  state.meta.prefs.todayWfOverdueSlots = 2;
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
  state.meta.capacity = {
    wfA: { wins: [{ start: '09:00', mins: 120 }] },
    wfB: { wins: [{ start: '09:00', mins: 120 }] },
  };
  try { app.clearTodayWfFilter(); } catch (e) { /* ignore */ }
}

async function run() {
  resetTwoWf();
  ensureDomStub();
  state.workflows.forEach(w => { app.recomputeSchedule(w.nodes); app.computeTree(w.nodes); });

  let r = await app.applyWorkflowTodayOrderMove('wfB', -1, { repack: false });
  L.truthy('上移成功', r.moved && !r.repacked);
  L.eq('乙排第一', app.workflowsOrderedForToday()[0].id, 'wfB');

  resetTwoWf();
  ensureDomStub();
  state.workflows.forEach(w => { app.recomputeSchedule(w.nodes); app.computeTree(w.nodes); });
  r = await app.applyWorkflowTodayOrderMove('wfB', -1, { repack: true, nowMin: 8 * 60 });
  L.truthy('上移并重排', r.moved && r.repacked);
  L.eq('乙仍第一', app.workflowsOrderedForToday()[0].id, 'wfB');
  L.eq('高顺位乙先占 09:00', state.workflows[1].nodes[1].time, '09:00');

  resetTwoWf();
  ensureDomStub();
  state.workflows.forEach(w => { app.recomputeSchedule(w.nodes); app.computeTree(w.nodes); });
  let asked = false;
  r = await app.applyWorkflowTodayOrderMove('wfB', -1, {
    confirmRepack: async () => { asked = true; return false; },
  });
  L.truthy('回调确认', asked && r.moved && !r.repacked);
  L.eq('仅改顺序不重排时间', state.workflows[1].nodes[1].time, '');

  resetTwoWf();
  ensureDomStub();
  r = await app.applyWorkflowTodayOrderMove('wfA', -1, { repack: false });
  L.truthy('已在顶端无法再上移', !r.moved);

  process.exit(L.summary('unit-v852-today-wf-order-repack') ? 1 : 0);
}

run().catch(e => {
  console.error(e);
  process.exit(1);
});