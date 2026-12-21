/* 同 ID 跨项目的完成、回顾补行动和引用级联回归。 */
const L = require('../../checks/lib.cjs');
const app = require('../lib.cjs').requireApp();
const s = app.__testState();
const storage = new Map();
global.localStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: key => storage.delete(key),
};
global.document = { getElementById: () => null };
const now = new Date();
const dk = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
const node = (id, parentId, text, extra) => ({ id, parentId, text, im: 4, ur: 3, estimateMinutes: 20, ...extra });
const roots = () => node('r', null, '根');
const setup = (a, b) => {
  s.workflows = [{ id: 'a', name: '项目甲', nodes: [roots(), ...a] }, { id: 'b', name: '项目乙', nodes: [roots(), ...b] }];
  s.activeWorkflowId = 'a';
  s.nodes = s.workflows[0].nodes;
  s.meta = {};
  s.topId = s.topWfId = s.topPin = null;
};
const check = (name, fn) => {
  try { fn(); L.ok(name); } catch (e) { L.bad(name, e.message); }
};
const assert = require('node:assert/strict');

check('撤销甲项目完成不删乙项目同 ID、旧无归属日志或番茄分', () => {
  const a = node('n1', 'r', '甲任务'), b = node('n1', 'r', '乙任务');
  setup([a], [b]);
  app.setNodeDone(a, true);
  s.activeWorkflowId = 'b';
  s.nodes = s.workflows[1].nodes;
  app.setNodeDone(b, true);
  app.appendScore(b, 'pomo', { minutes: 25 });
  s.meta.scoreLog[dk].entries.push({ kind: 'done', nodeId: 'n1', text: '旧记录', score: 999 });
  const expected = s.meta.scoreLog[dk].entries.find(e => e.wfId === 'b' && e.kind === 'done');
  assert.deepEqual(app.scoreOfDoneEntry({ wfId: 'b', nodeId: 'n1' }, s.meta.scoreLog[dk]), { score: expected.score, reason: expected.reason });
  s.activeWorkflowId = 'a';
  s.nodes = s.workflows[0].nodes;
  app.setNodeDone(a, false);
  assert.deepEqual(s.meta.executionLog[dk].entries.map(e => e.wfId), ['b']);
  assert.deepEqual(s.meta.scoreLog[dk].entries.map(e => [e.wfId, e.kind]), [['b', 'done'], ['b', 'pomo'], [undefined, 'done']]);
  assert.equal(s.meta.dailyCompletions[dk], 1);
});

check('隔日重新打开任务保留历史及另一个项目当天的同 ID 记录', () => {
  const prior = '2020-04-04';
  const a = node('n1', 'r', '甲任务'), b = node('n1', 'r', '乙任务');
  setup([a], [b]);
  app.setNodeDone(a, true);
  for (const k of ['executionLog', 'scoreLog', 'dailyCompletions']) {
    s.meta[k][prior] = s.meta[k][dk];
    delete s.meta[k][dk];
  }
  a.doneAt = +new Date(prior + 'T09:00:00');
  app.setNodeDone(b, true, 'b');
  app.setNodeDone(a, false);
  assert.equal(s.meta.executionLog[prior].entries.length, 1);
  assert.equal(s.meta.scoreLog[prior].entries.length, 1);
  assert.equal(s.meta.dailyCompletions[prior], 1);
  assert.deepEqual(s.meta.executionLog[dk].entries.map(e => e.wfId), ['b']);
});

check('跨项目完成不切换编辑项目；目标失效时提示且不修改同 ID 节点', () => {
  const a = node('n1', 'r', '甲任务'), b = node('n1', 'r', '乙任务');
  setup([a], [b]);
  const warnings = [];
  const ctx = L.buildCtx(['nodeInWorkflow', 'commitWorkflowChanges', 'setNodeDoneInWorkflow'], {
    ensureCurrentDay: () => true,
    state: s, workflowById: id => s.workflows.find(w => w.id === id),
    ensureScoreMeta: () => {}, dateKey: () => dk, nodeHabitKey: (n, wfId) => `${wfId}|${n.id}`,
    setNodeDone: app.setNodeDone, save: () => true,
    switchWorkflow: () => assert.fail('完成不应切换项目'),
    fireHabitAnchorsFromText: () => {},
    showToast: msg => warnings.push(msg),
  });
  ctx.setNodeDoneInWorkflow('b', 'n1', true);
  ctx.setNodeDoneInWorkflow('不存在', 'n1', true);
  assert.equal(s.activeWorkflowId, 'a');
  assert.equal(a.done, undefined);
  assert.equal(b.done, true);
  assert.deepEqual(s.meta.executionLog[dk].entries.map(e => e.wfId), ['b']);
  assert.equal(warnings.length, 1);
});

check('完成写入失败不保留半笔日志或勾选，重试只记一次', () => {
  const b = node('n1', 'r', '乙任务');
  setup([], [b]);
  storage.clear();
  let canSave = false;
  const ctx = L.buildCtx(['nodeInWorkflow', 'commitWorkflowChanges', 'setNodeDoneInWorkflow'], {
    ensureCurrentDay: () => true,
    state: s, workflowById: id => s.workflows.find(w => w.id === id),
    ensureScoreMeta: () => {}, dateKey: () => dk, nodeHabitKey: (n, wfId) => `${wfId}|${n.id}`,
    setNodeDone: app.setNodeDone, fireHabitAnchorsFromText: () => {},
    save: () => canSave,
  });
  assert.equal(ctx.setNodeDoneInWorkflow('b', 'n1', true), false);
  assert.equal(b.done, undefined);
  assert.equal(s.meta.executionLog?.[dk], undefined);
  assert.equal(storage.has('goalfocus.meta.v1'), false);
  canSave = true;
  assert.equal(ctx.setNodeDoneInWorkflow('b', 'n1', true), true);
  assert.equal(s.meta.executionLog[dk].entries.length, 1);
});

check('评分显式项目优先，旧三参调用仍用当前项目', () => {
  const b = node('n1', 'r', '乙任务');
  setup([], [b]);
  app.appendScore(b, 'pomo', { minutes: 50 }, 'b');
  app.appendScore(b, 'pomo', { minutes: 25 });
  assert.deepEqual(s.meta.scoreLog[dk].entries.map(e => e.wfId), ['b', 'a']);
});

check('新番茄记录累计实际档位，旧无时长记录仍按 25 分钟', () => {
  const b = node('n1', 'r', '乙任务');
  setup([], [b]);
  app.appendScore(b, 'pomo', { minutes: 50, wfId: 'b' });
  s.meta.scoreLog[dk].entries.push({ kind: 'pomo', nodeId: 'n1', score: 20 });
  assert.equal(app.todayScore().focusMin, 75);
  assert.equal(s.meta.scoreLog[dk].entries[0].wfId, 'b');
});

check('完成历史同一日不把日志、计数、节点重复相加', () => {
  const a = node('n1', 'r', '甲任务'), b = node('n1', 'r', '乙任务');
  setup([a], [b]);
  app.setNodeDone(a, true);
  s.activeWorkflowId = 'b';
  s.nodes = s.workflows[1].nodes;
  app.setNodeDone(b, true);
  const old = '2020-04-04', legacy = '2020-04-05';
  const when = new Date(`${legacy}T10:00:00`).getTime();
  s.meta.dailyCompletions[old] = 3;
  s.workflows[0].nodes.push(node('n9', 'r', '仅节点有旧记录', { done: true, doneAt: when }));
  s.workflows[0].nodes[0].doneAt = when;
  assert.deepEqual(app.completionByDay(), { [dk]: 2, [old]: 3, [legacy]: 1 });
});

check('同日重复提交完成只记一次，撤销 KR 同步回退进度', () => {
  const a = node('n1', 'r', '甲目标', { role: 'KR', targetNum: 10, targetDone: 3 });
  setup([a], []);
  app.setNodeDone(a, true);
  app.setNodeDone(a, true);
  assert.equal(app.completionByDay()[dk], 1);
  assert.equal(a.targetDone, 4);
  app.setNodeDone(a, false);
  app.setNodeDone(a, false);
  assert.equal(a.targetDone, 3);
  assert.equal(app.completionByDay()[dk], 0);
  assert.equal(s.meta.scoreLog[dk].entries.length, 0);
});

check('循环任务同日重复打卡不重复计分，撤销后当天可重新打卡', () => {
  const a = node('n1', 'r', '循环', { recurrence: { type: 'daily' } });
  setup([a], []);
  app.setNodeDone(a, true);
  app.setNodeDone(a, true);
  assert.equal(s.meta.scoreLog[dk].entries.length, 1);
  assert.equal(app.completionByDay()[dk], 1);
  app.setNodeDone(a, false);
  assert.notEqual(a.lastRecDone, dk);
  assert.equal(app.completionByDay()[dk], 0);
  app.setNodeDone(a, true);
  assert.equal(app.computePeriodStats('week').total, 1);
});

check('回顾按项目、节点、日期合并日志和树，保留已复位习惯，不猜无归属记录', () => {
  const a = node('n1', 'r', '甲循环', { recurrence: { type: 'daily' } });
  const b = node('n1', 'r', '乙普通'), h = node('h', 'r', '已复位习惯', { role: 'habit' });
  setup([a, h], [b]);
  app.setNodeDone(a, true);
  app.setNodeDone(b, true, 'b');
  app.setNodeDone(h, true);
  h.done = false; h.doneAt = null;
  s.meta.executionLog[dk].entries.push({ nodeId: 'n1', text: '不可归属' });
  const review = app.computePeriodStats('week');
  assert.equal(review.total, 3);
  assert.equal(review.estSum, 60);
  assert.deepEqual(review.completedTexts.sort(), ['甲循环', '乙普通', '已复位习惯'].sort());
});

check('晚总结放弃不算实际完成（即使当日还没有执行日志）', () => {
  setup([node('n1', 'r', '放弃任务', { done: true, dropped: true, doneAt: +now })], []);
  assert.equal(app.completionByDay()[dk], undefined);
  assert.equal(app.computePeriodStats('month').total, 0);
});

check('回顾目标推进和金线不串到节点同 ID 的另一个项目', () => {
  setup([node('n1', 'r', '甲目标', { role: 'KR' }), node('n2', 'n1', '甲完成', { done: true, doneAt: +now })],
    [node('n1', 'r', '乙目标', { role: 'KR' }), node('n2', 'n1', '乙未完成')]);
  s.topId = 'n1';
  s.topWfId = 'b';
  const stats = app.computePeriodStats('month');
  assert.deepEqual(stats.progressed.map(x => (x.n || x).text), ['甲目标']);
  assert.deepEqual(stats.stalled.map(x => (x.n || x).text), ['乙目标']);
  assert.equal(stats.goldCompleted.length, 0);
});

check('回顾从乙项目行补行动，保存同周期调整文本仍保留该行动', () => {
  const a = node('n1', 'r', '甲目标', { role: 'KR' }), b = node('n1', 'r', '乙目标', { role: 'KR' });
  setup([a], [b]);
  s.meta.pendingActions = [];
  const ctrl = { '#wrNextWf': { value: 'a' } }, input = { focus() {}, select() {}, value: '乙方后续' }, add = {};
  const row = { querySelector: () => null, appendChild() {} };
  const button = { dataset: { mvact: 'n1', wf: 'b' }, closest: () => row };
  const ws = {
    querySelector: key => ctrl[key] || (ctrl[key] = {}),
    querySelectorAll: key => key === '[data-mvact]' ? [button] : key === 'textarea[data-k]' ? [{ dataset: { k: 'next' }, value: '通用行动' }] : [],
    set innerHTML(html) {
      assert.match(html, /项目乙 · 乙目标.*data-mvact="n1" data-wf="b"/);
    },
  };
  const stale = { history: false };
  const ctx = L.buildCtx(['captureFields', 'openReview'], {
    state: s, REVIEW_STORE: { month: 'monthReviews' }, PALETTE_UR: [],
    _viewStale: stale,
    currentView: () => 'review',
    switchView: () => {},
    document: {
      getElementById: id => (id === 'reviewWorkspace' ? ws : null),
      createElement: () => ({ querySelector: () => input, querySelectorAll: () => [add, {}], remove() {} }),
    },
    periodRange: () => ({ key: 'month', label: '本月', start: new Date(now.getFullYear(), now.getMonth(), 1), end: new Date(now.getFullYear(), now.getMonth() + 1, 1) }),
    dateKey: d => {
      const t = d || now;
      return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    },
    addDays: (d, n) => { const t = new Date(d.getTime()); t.setDate(t.getDate() + n); return t; },
    activeWorkflows: () => s.workflows.filter(w => !w.archived),
    computePeriodStats: () => app.computePeriodStats('month'),
    autoWeekDraft: () => ({}), ritualTemplate: () => [], reviewCycleLabel: () => '月回顾', metricProgress: () => null,
    esc: x => x, reviewChecklistHtml: () => '', bindReviewChecklist: () => {},
    timeAudit: () => ({}), timeAuditBetween: () => ({}),
    byId: id => s.nodes.find(n => n.id === id),
    workflowById: id => s.workflows.find(w => w.id === id),
    nodeInWorkflow: (wfId, id) => s.workflows.find(w => w.id === wfId)?.nodes.find(n => n.id === id),
    ensureScoreMeta() {}, saveMeta: () => true, renderReviewBanner() {}, showToast() {},
    leaveReviewWorkspace: () => {},
  });
  ctx.openReview('month');
  button.onclick();
  assert.equal(input.value, '推进：乙目标');
  input.value = '乙方后续';
  add.onclick();
  assert.equal(s.meta.pendingActions[0].wfId, 'b');
  ctrl['#wrSave'].onclick();
  assert.equal(stale.history, true);
  assert.deepEqual(s.meta.pendingActions.map(x => [x.wfId, x.text]), [['b', '乙方后续'], ['a', '通用行动']]);
  ctx.openReview('month');
  ctrl['#wrSave'].onclick();
  assert.deepEqual(s.meta.pendingActions.map(x => [x.wfId, x.text]), [['b', '乙方后续'], ['a', '通用行动']]);
});

check('节点、项目和整树清理保留未知归属与已落历史快照', () => {
  setup([node('n1', 'r', '甲任务')], [node('n1', 'r', '乙任务')]);
  const own = { wfId: 'a', nodeId: 'n1' }, other = { wfId: 'b', nodeId: 'n1' }, legacy = { nodeId: 'n1', forDate: '2000-01-03' };
  const snapshot = [{ ...own, done: true }];
  const active = app.weekKey(), history = '2000-01-10';
  s.meta = {
    weekPlans: { [active]: { rocks: [own, other, legacy] }, [history]: { rocks: [own], rocksDoneSnapshot: snapshot } },
    tomorrowMit: legacy,
    executionLog: { [dk]: { entries: [own, other, legacy] } },
    pendingActions: [{ wfId: 'a', status: 'pending', sourceNodeId: 'n1' }, { wfId: 'a', status: 'adopted' }, { status: 'pending' }],
  };
  s.pomo = { wfId: 'b', nodeId: 'n1' };
  const bak = app.purgeNodeRefs('a', new Set(['n1']), true);
  assert.deepEqual(s.meta.weekPlans[active].rocks, [other, legacy]);
  assert.equal(s.meta.tomorrowMit, legacy);
  assert.equal(s.meta.pendingActions.length, 2);
  app.restoreNodeRefs(bak);
  assert.equal(s.meta.weekPlans[active].rocks.length, 3);
  assert.equal(s.meta.pendingActions.length, 3);
  app.purgeCurrentTreeRefs();
  assert.deepEqual(s.pomo, { wfId: 'b', nodeId: 'n1' });
  app.purgeWorkflowRefs('a');
  assert.deepEqual(s.meta.weekPlans[history], { rocks: [own], rocksDoneSnapshot: snapshot });
  assert.deepEqual(s.meta.executionLog[dk].entries, [own, other, legacy]);
  assert.deepEqual(s.meta.pendingActions, [{ wfId: 'a', status: 'adopted' }, { status: 'pending' }]);
});

check('切换项目后撤销删除，只还原原项目及其引用', () => {
  setup([node('n1', 'r', '甲任务')], [node('n1', 'r', '乙任务')]);
  const [a, b] = s.workflows;
  const bNodes = b.nodes;
  let undo;
  const ctx = L.buildCtx(['captureFields', 'captureNodeRefs', 'deleteNode'], {
    state: s, workflowById: id => s.workflows.find(w => w.id === id),
    purgeNodeRefs: app.purgeNodeRefs, restoreNodeRefs: app.restoreNodeRefs,
    esc: x => x, showToast() {}, recomputeSchedule() {}, saveMeta() {}, afterChange() {},
    save: () => { s.workflows.find(w => w.id === s.activeWorkflowId).nodes = s.nodes; return true; },
    showUndoToast: (_, restore) => { undo = restore; },
  });
  const wk = app.weekKey();
  s.meta.weekPlans = { [wk]: { rocks: [{ wfId: 'a', nodeId: 'n1' }, { wfId: 'b', nodeId: 'n1' }] } };
  s.pomo = { wfId: 'b', nodeId: 'n1' };
  ctx.deleteNode('n1');
  assert.deepEqual(a.nodes.map(n => n.id), ['r']);
  assert.equal(s.pomo.nodeId, 'n1');
  s.activeWorkflowId = 'b';
  s.nodes = bNodes;
  undo();
  assert.equal(s.nodes, bNodes);
  assert.deepEqual(a.nodes.map(n => n.text), ['根', '甲任务']);
  assert.deepEqual(s.meta.weekPlans[wk].rocks.map(r => r.wfId).sort(), ['a', 'b']);
});

process.exit(L.summary('flow-audit-completion-review') ? 1 : 0);
