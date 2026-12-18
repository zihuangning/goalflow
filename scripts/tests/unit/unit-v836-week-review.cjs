/* 单元 · v8.36 周计划/回顾口径：跨流统计、日历周审计、履约快照、habit 排除、purge 双键
   运行：node scripts/tests/unit/unit-v836-week-review.cjs */
const L = require('../lib.cjs');
const app = L.requireApp();
const st = app.__testState();

console.log('== 单元 · v8.36 week review ==');

function mkLeaf(id, text, extra) {
  return Object.assign({
    id, text, parentId: 'r', done: false, im: 5, ur: 2, estimateMinutes: 30, actualMinutes: 0,
    _children: [], role: '', recur: '',
  }, extra || {});
}
function mkRoot() {
  return { id: 'r', text: '根', parentId: null, done: false, im: 5, ur: 2, _children: [] };
}

// ---- rocksDoneSnapshot / rockDoneFromSnapOrLive ----
{
  st.workflows = [
    { id: 'w1', name: 'A', nodes: [mkRoot(), mkLeaf('n1', '石头A', { done: true })], topId: null, topPin: null },
    { id: 'w2', name: 'B', nodes: [mkRoot(), mkLeaf('n1', '同 id 未完成')], topId: null, topPin: null },
  ];
  st.activeWorkflowId = 'w1';
  st.nodes = st.workflows[0].nodes;
  const rocks = [
    { wfId: 'w1', nodeId: 'n1', text: '石头A' },
    { wfId: 'w2', nodeId: 'n1', text: '同 id' },
    { wfId: 'w1', nodeId: 'gone', text: '已删' },
  ];
  const snap = app.rocksDoneSnapshot(rocks);
  L.eq('快照条数', snap.length, 3);
  L.eq('快照 w1 完成', snap[0].done, true);
  L.eq('快照 w2 未完成（同 nodeId 不串）', snap[1].done, false);
  L.eq('快照缺失节点', snap[2].missing, true);
  const live = app.rockDoneFromSnapOrLive(rocks[0], null);
  L.eq('无快照走 live done', live.done, true);
  const frozen = app.rockDoneFromSnapOrLive(rocks[0], { done: false, missing: false, text: '冻结' });
  L.eq('有快照优先冻结', [frozen.done, frozen.text], [false, '冻结']);
}

// ---- timeAuditBetween 日历窗 ----
{
  const mon = app.weekKey(new Date(2026, 10, 25)); // 2026-11-23
  const start = new Date(2026, 10, 23); start.setHours(0, 0, 0, 0);
  const end = new Date(start); end.setDate(end.getDate() + 7);
  st.meta = st.meta || {};
  st.meta.executionLog = {
    '2026-11-22': { entries: [{ act: 60, im: 5, ur: 1, wfName: '前一周' }] }, // 周日不在本周
    '2026-11-23': { entries: [{ act: 40, im: 5, ur: 2, wfName: '周一', est: 30 }] }, // core
    '2026-11-25': { entries: [{ act: 20, im: 5, ur: 5, wfName: '周三' }] }, // now
    '2026-11-30': { entries: [{ act: 99, im: 5, ur: 2, wfName: '下周一' }] },
  };
  const a = app.timeAuditBetween(start, end);
  L.eq('日历周审计天数=7', a.days, 7);
  L.eq('日历周不含前后周日志', a.entries, 2);
  L.eq('日历周 actSum', a.actSum, 60);
  L.eq('日历周 byCat.core', a.byCat.core, 40);
  L.eq('日历周 byCat.now', a.byCat.now, 20);
  L.eq('weekKey 断言锚点', mon, '2026-11-23');
}

// ---- computePeriodStats 跨流 ----
{
  const t0 = app.weekKey();
  const parts = t0.split('-').map(Number);
  const weekStart = new Date(parts[0], parts[1] - 1, parts[2]).getTime();
  const mid = weekStart + 2 * 86400000;
  st.workflows = [
    {
      id: 'w1', name: '流1', archived: false, nodes: [
        mkRoot(),
        mkLeaf('a1', '完成1', { done: true, doneAt: mid, im: 5, ur: 2 }),
        mkLeaf('a2', '待办1', { done: false, im: 5, ur: 2 }),
      ], topId: null, topPin: null,
    },
    {
      id: 'w2', name: '流2', archived: false, nodes: [
        mkRoot(),
        mkLeaf('b1', '完成2', { done: true, doneAt: mid, im: 5, ur: 5 }),
      ], topId: null, topPin: null,
    },
    {
      id: 'w3', name: '归档', archived: true, nodes: [
        mkRoot(),
        mkLeaf('c1', '归档完成', { done: true, doneAt: mid, im: 5, ur: 2 }),
      ], topId: null, topPin: null,
    },
  ];
  st.activeWorkflowId = 'w1';
  st.nodes = st.workflows[0].nodes;
  st.topId = null; st.topWfId = null;
  const stStats = app.computePeriodStats('week');
  L.eq('跨流完成数含两流', stStats.total, 2);
  L.eq('归档不计入', stStats.completedTexts.includes('归档完成'), false);
  L.eq('crossWorkflow 标记', stStats.crossWorkflow, true);
  L.truthy('range 有 start/end', !!(stStats.range && stStats.range.start && stStats.range.end));
}

// ---- weekPlanCandidates 排除 habit/recur ----
{
  st.workflows = [{
    id: 'w1', name: '候选', archived: false, nodes: [
      mkRoot(),
      mkLeaf('ok', '一次性重要叶', { im: 5 }),
      mkLeaf('hab', '习惯叶', { im: 5, role: 'habit' }),
      mkLeaf('rec', '周期叶', { im: 5, recur: 'day' }),
      mkLeaf('low', '不重要', { im: 2 }),
    ], topId: null, topPin: null,
  }];
  st.activeWorkflowId = 'w1';
  st.nodes = st.workflows[0].nodes;
  app.computeTree(st.nodes);
  const cands = app.weekPlanCandidates();
  L.eq('重要度只参与排序，不隐藏普通一次性叶', cands.map(c => c.node.id), ['ok', 'low']);
  st.nodes.push(...Array.from({ length: 15 }, (_, i) => mkLeaf('more' + i, '重点' + i)));
  st.workflows.push({ id: 'w2', name: '第二项目', nodes: [mkRoot(), mkLeaf('ok', '同 ID', { im: 1 }),
    mkLeaf('later', '未来', { planDate: '2099-01-01' }), mkLeaf('wait', '等待', { status: 'waiting' }),
    mkLeaf('block', '阻塞', { status: 'blocked' })] });
  st.workflows.push({ id: 'w3', archived: true, nodes: [mkRoot(), mkLeaf('old', '已归档')] });
  const all = app.weekPlanCandidates();
  L.eq('不截断前12，排除未来、归档、等待和阻塞', all.length, 18);
  L.eq('同 ID 不混项目', all.filter(c => c.node.id === 'ok').map(c => c.wfId), ['w1', 'w2']);
  const split = app.splitStaleOverdue(all.filter(c => c.node.id === 'ok'), all.filter(c => c.wfId === 'w1'));
  L.eq('甲项目逾期不隐藏乙项目同 ID 停滞项', split.stale.map(c => c.wfId), ['w2']);
}

// ---- purgeNodeRefs 双键 ----
{
  st.meta = st.meta || {};
  const wk = app.weekKey();
  st.meta.weekPlans = {
    [wk]: {
      rocks: [
        { wfId: 'w1', nodeId: 'n1', text: '本流' },
        { wfId: 'w2', nodeId: 'n1', text: '他流同 id' },
        { wfId: 'w1', nodeId: 'n2', text: '本流另一' },
      ]
    }
  };
  app.purgeNodeRefs('w1', new Set(['n1']));
  const left = st.meta.weekPlans[wk].rocks;
  L.eq('purge 只清本流 n1', left.map(r => r.wfId + '|' + r.nodeId), ['w2|n1', 'w1|n2']);
}

// ---- historyWeekPlans 带快照合并 ----
{
  const meta = {
    weekPlans: {
      '2026-11-16': {
        rocks: [{ wfId: 'w1', nodeId: 'n1', text: '旧' }],
        rocksDoneSnapshot: [{ wfId: 'w1', nodeId: 'n1', text: '旧', done: true, missing: false }],
        committedAt: 1,
      },
      '2026-11-23': { rocks: [{ wfId: 'w1', nodeId: 'n2', text: '新' }], savedAt: 2 },
    },
    weekReviews: [
      { period: '2026-11-23', rocksDoneSnapshot: [{ wfId: 'w1', nodeId: 'n2', text: '新', done: false, missing: false }] }
    ]
  };
  const wp = app.historyWeekPlans(meta);
  L.eq('计划自带快照', wp[1].rocksDoneSnapshot[0].done, true);
  L.eq('回顾快照回填计划', wp[0].rocksDoneSnapshot[0].done, false);
}

process.exit(L.summary('unit-v836-week-review') ? 1 : 0);
