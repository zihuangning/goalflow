/* 单元 · v8.31 P0 竞品能力：Skip / 目标链 / 时间轴 / 休息时长 / 收件箱保鲜
   运行：node scripts/tests/unit/unit-v831-features.cjs */
const L = require('../lib.cjs');
const app = L.requireApp();
const st = app.__testState();

console.log('== 单元 · v8.31 features ==');

// ---- ancestorChainIds ----
{
  const nodes = [
    { id: 'r', parentId: null, text: '根' },
    { id: 'a', parentId: 'r', text: '分支A' },
    { id: 'b', parentId: 'a', text: '叶子' },
    { id: 'c', parentId: 'r', text: '旁支' },
  ];
  const ids = app.ancestorChainIds(nodes, 'b');
  L.eq('祖先链含自身', ids.has('b'), true);
  L.eq('祖先链含父', ids.has('a'), true);
  L.eq('祖先链含根', ids.has('r'), true);
  L.eq('祖先链不含旁支', ids.has('c'), false);
  L.eq('空 id → 空集', app.ancestorChainIds(nodes, null).size, 0);
}

// ---- Skip 换一批 ----
{
  st.meta = st.meta || {};
  st.meta.prefs = Object.assign({}, st.meta.prefs || {}, { inboxFreshDays: 7, restRemind: true });
  st.meta.todaySkips = {};
  const cands = [
    { wfId: 'w1', node: { id: 'n1', im: 5 } },
    { wfId: 'w1', node: { id: 'n2', im: 4 } },
    { wfId: 'w1', node: { id: 'n3', im: 3 } },
  ];
  L.eq('初始未跳过', app.isTodaySkipped('w1', 'n1'), false);
  const r1 = app.skipTodayCandidate('w1', 'n1', cands);
  L.eq('跳过标记成功', r1.skipped, true);
  L.eq('跳过后 isTodaySkipped', app.isTodaySkipped('w1', 'n1'), true);
  const filtered = app.filterUnskippedCandidates(cands);
  L.eq('过滤后剩 2', filtered.length, 2);
  L.eq('过滤去掉 n1', filtered.some(c => c.node.id === 'n1'), false);
  app.skipTodayCandidate('w1', 'n2', cands);
  // 跳过最后一条时：池内全员已在跳过集 → 清轮后只留当前
  const r2 = app.skipTodayCandidate('w1', 'n3', cands);
  L.eq('全跳过触发清轮', r2.cleared, true);
  L.eq('清轮后只留当前键', app.todaySkipsFor().length, 1);
  L.eq('清轮键为 n3', app.todaySkipsFor()[0], app.todaySkipKey('w1', 'n3'));
}

// ---- restMinutesForPomo ----
L.eq('25′ → 休息 5', app.restMinutesForPomo(25), 5);
L.eq('50′ → 休息 15', app.restMinutesForPomo(50), 15);
L.eq('90′ → 休息 20', app.restMinutesForPomo(90), 20);

// ---- buildDayTimelineBlocks ----
{
  const tl = app.buildDayTimelineBlocks([
    { wfId: 'w', node: { id: 'a', text: '早会', time: '09:00', estimateMinutes: 30 } },
    { wfId: 'w', node: { id: 'b', text: '深潜', time: '14:00', estimateMinutes: 90 }, isMit: true },
    { wfId: 'w', node: { id: 'c', text: '无时', estimateMinutes: 20 } },
    { wfId: 'w', node: { id: 'd', text: '完成', time: '10:00', done: true } },
  ], { startMin: 8 * 60, endMin: 18 * 60 });
  L.eq('时间轴块数=2', tl.blocks.length, 2);
  L.eq('按开始时间排序', tl.blocks[0].id, 'a');
  L.eq('MIT 标记透传', tl.blocks[1].mit, true);
  L.eq('有 topPct', typeof tl.blocks[0].topPct, 'number');
  L.eq('高度至少 2.5%', tl.blocks[0].heightPct >= 2.5, true);
}

// ---- expireStaleInbox ----
{
  const now = Date.now();
  st.meta.inbox = [
    { id: 'ib1', text: '旧', status: 'inbox', createdAt: now - 10 * 86400000 },
    { id: 'ib2', text: '新', status: 'inbox', createdAt: now - 2 * 86400000 },
    { id: 'ib3', text: '以后', status: 'someday', createdAt: now - 30 * 86400000 },
    { id: 'ib4', text: '打盹', status: 'inbox', createdAt: now - 20 * 86400000, snoozeUntil: now + 86400000 },
  ];
  st.meta.prefs.inboxFreshDays = 7;
  const n = app.expireStaleInbox(now);
  L.eq('过期迁出 1 条', n, 1);
  L.eq('旧条变 someday', st.meta.inbox[0].status, 'someday');
  L.eq('新条仍 inbox', st.meta.inbox[1].status, 'inbox');
  L.eq('原 someday 不动', st.meta.inbox[2].status, 'someday');
  L.eq('打盹不迁', st.meta.inbox[3].status, 'inbox');
  st.meta.prefs.inboxFreshDays = 0;
  st.meta.inbox[1].createdAt = now - 100 * 86400000;
  L.eq('关闭保鲜时不迁', app.expireStaleInbox(now), 0);
  L.eq('inboxFreshDays 0', app.inboxFreshDays(), 0);
}

// ---- searchAll 基础（需 workflows；ensureWorkflows 可能补默认字段，勿依赖空仓）----
{
  st.workflows = [{
    id: 'w1', name: '健身计划', nodes: [
      { id: 'r', text: '根目标', parentId: null },
      { id: 'n1', text: '深蹲三组', parentId: 'r', tags: ['@健身房'], done: false },
    ],
    topId: null, topPin: null,
  }];
  st.activeWorkflowId = 'w1';
  st.nodes = st.workflows[0].nodes;
  st.meta.inbox = [{ id: 'ibx', text: '买蛋白粉', status: 'inbox', createdAt: Date.now() }];
  const hits = app.searchAll('蛋白');
  L.eq('搜索命中收件箱', hits.some(h => h.kind === 'inbox' && /蛋白/.test(h.text)), true);
  const hits2 = app.searchAll('健身');
  L.eq('搜索命中项目名', hits2.some(h => h.kind === 'workflow'), true);
  const hits3 = app.searchAll('深蹲');
  L.eq('搜索命中节点', hits3.some(h => h.kind === 'node' && h.node && /深蹲/.test(h.node.text)), true);
}

process.exit(L.summary('unit-v831-features') ? 1 : 0);
