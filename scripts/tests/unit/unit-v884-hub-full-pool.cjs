/* v8.84 单元：执行区「今日只看」时 hub/排期视图仍用全项目池（T-11）
   运行：node scripts/tests/unit/unit-v884-hub-full-pool.cjs */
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
const state = app.__testState();

function ensureDomStub() {
  if (global.document && global.document.getElementById) return;
  global.document = { getElementById: () => ({ checked: false, textContent: '' }) };
}

console.log('== 单元 · v8.84 hub 全量池 vs 执行过滤 ==');

const DK = L.dkOf(new Date());

function dayLeaf(id, wfRoot, text, time) {
  return {
    id, parentId: wfRoot, text, scale: 'day', done: false,
    im: 4, ur: 3, time, timeDk: DK,
    estimateMinutes: 15, deadline: '', deadlineDate: null, daysLeft: 0, overdue: false,
    recur: false, role: '', slot: '', planDate: '', tags: [],
  };
}

state.meta = state.meta || {};
state.meta.prefs = state.meta.prefs || {};
state.meta.prefs.todayWfOrder = ['wfA', 'wfB'];
state.meta.lastTodayDk = DK;
state.workflows = [
  {
    id: 'wfA', name: '甲', archived: false, startedAt: Date.now() - 86400000,
    nodes: [
      { id: 'root', text: 'r', parentId: null },
      dayLeaf('a09', 'root', '甲九点', '09:00'),
    ],
  },
  {
    id: 'wfB', name: '乙', archived: false, startedAt: Date.now() - 86400000,
    nodes: [
      { id: 'rootB', text: 'r', parentId: null },
      dayLeaf('b0930', 'rootB', '乙九点三', '09:30'),
    ],
  },
];
state.activeWorkflowId = 'wfA';
state.nodes = state.workflows[0].nodes;
try { app.clearTodayWfFilter(); } catch (e) { }
ensureDomStub();
state.workflows.forEach((w) => { try { app.computeTree(w.nodes); } catch (e) { } });

app.setTodayWfFilter('wfA');
L.eq('过滤仅存 wfA', app.todayAggregatedPool().map((e) => e.wfId), ['wfA']);

const poolAll = app.todaySchedulePoolAll({ skipPack: true, quiet: true });
const wfIdsInPool = [...new Set(poolAll.map((e) => e.wfId))].sort();
L.eq('汇总池含甲乙', wfIdsInPool, ['wfA', 'wfB']);

const merged = app.todayMergedScheduleEntries(poolAll);
const times = merged.map((e) => (e.node.time || '').slice(0, 5));
L.eq('合并排期按时刻含 09:00 与 09:30', times, ['09:00', '09:30']);

const texts = merged.map((e) => e.node.text);
L.truthy('合并含乙项目叶', texts.includes('乙九点三'));

process.exit(L.summary('unit-v884-hub-full-pool'));