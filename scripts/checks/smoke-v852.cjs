/* v8.52 冒烟：项目顺位 UI 确认链 — stub confirmModal true/false 两条分支
   运行：node scripts/checks/smoke-v852.cjs */
const L = require('./lib.cjs');

console.log('== v8.52 冒烟 · 顺位 confirmModal 分支 ==');

const stubs = {
  state: {
    workflows: [
      {
        id: 'wfA', name: '甲', archived: false,
        nodes: [{ id: 'r' }, { id: 'a1', parentId: 'r', time: '10:00', timeDk: 'dk' }],
      },
      {
        id: 'wfB', name: '乙', archived: false,
        nodes: [{ id: 'r' }, { id: 'b1', parentId: 'r', time: '', timeDk: '' }],
      },
    ],
    meta: { prefs: { todayWfOrder: ['wfA', 'wfB'] } },
    activeWorkflowId: 'wfB',
  },
  ensureScoreMeta: () => {},
  activeWorkflows: () => stubs.state.workflows.filter((w) => !w.archived),
  save: () => true,
  workflowById: (id) => stubs.state.workflows.find((w) => w.id === id),
  __confirmRet: true,
  __confirmCalls: 0,
  __packed: false,
  confirmModal: async () => {
    stubs.__confirmCalls++;
    return stubs.__confirmRet;
  },
  todayAggregatedPool: () => [{ wfId: 'wfB', node: stubs.state.workflows[1].nodes[1] }],
  todayScheduleDraft: () => ({ rows: [] }),
  schedulePreviewLines: () => ['预览'],
  packTodayExecSchedule: opts => { stubs.__packed = !!opts.expected; },
  isSchedulableExecLeaf: () => true,
};

const ctx = L.buildCtx([
  'syncTodayWfOrder',
  'moveWorkflowTodayOrder',
  'captureFields', 'commitWorkflowChanges',
  'applyWorkflowTodayOrderMove',
], stubs);

function resetOrder() {
  stubs.state.meta.prefs.todayWfOrder = ['wfA', 'wfB'];
}

(async () => {
  resetOrder();
  stubs.__confirmRet = true;
  stubs.__confirmCalls = 0;
  stubs.__packed = false;
  let r = await ctx.applyWorkflowTodayOrderMove('wfB', -1);
  (r.moved && r.repacked && stubs.__confirmCalls === 1 && stubs.__packed)
    ? L.ok('confirmModal=true → 重排 packTodayExecSchedule')
    : L.bad('confirm=true 分支', JSON.stringify({ r, calls: stubs.__confirmCalls, packed: stubs.__packed }));

  resetOrder();
  stubs.__confirmRet = false;
  stubs.__confirmCalls = 0;
  stubs.__packed = false;
  r = await ctx.applyWorkflowTodayOrderMove('wfB', -1);
  (r.moved && !r.repacked && stubs.__confirmCalls === 1 && !stubs.__packed)
    ? L.ok('confirmModal=false → 仅改顺序不重排')
  : L.bad('confirm=false 分支', JSON.stringify({ r, calls: stubs.__confirmCalls, packed: stubs.__packed }));

  L.assertFnContains('默认路径调 confirmModal', 'applyWorkflowTodayOrderMove', 'await confirmModal({', require('fs').readFileSync(require('path').join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8'));

  process.exit(L.summary('smoke-v852') ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});