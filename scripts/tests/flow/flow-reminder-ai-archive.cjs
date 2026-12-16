/* 流程测试 · 提醒/AI插入/归档修复（v8.84）
   覆盖五个缺陷区域：
   A. todayWfFilterId 忽略不存在/归档项目，回退到活跃或首个活跃项目
   B. archiveWorkflow 保存成功前不庆祝，失败则回退
   C. tickReminders  唤醒同日合理补发 · 重设时间不被旧 key 拦截 · 跳过归档/未开始项目
   D. insertAITasks  树事务：save 失败恢复快照、拒绝无效任务、成功才通知
   E. 调用方（autoDecomposeGoal/applyWorkflowTemplate）失败不宣称成功

   运行: node scripts/tests/flow/flow-reminder-ai-archive.cjs */

const L = require('../../checks/lib.cjs');

console.log('== 流程 · 提醒/AI插入/归档 (v8.84) ==');

/* ------------------------------------------------------------------ */
/* A. todayWfFilterId                                                   */
/* ------------------------------------------------------------------ */
console.log('\n-- A. todayWfFilterId --');
{
  const wfA = { id: 'wf-a', archived: false };
  const wfB = { id: 'wf-b', archived: true };
  const state = { activeWorkflowId: 'wf-a', workflows: [wfA, wfB] };
  let stored = null;
  const ls = {
    getItem: () => stored,
    removeItem: () => { stored = null; },
    setItem: (k, v) => { if (k === 'goalflow.todayWfOnly') return; if (k === 'goalflow.todayWfFilter') stored = v; }
  };

  // activeWorkflows 是 gf-model.js 中的函数，直接在 buildCtx 里抽出
  const ctx = L.buildCtx(['todayWfFilterId', 'reconcileTodayWfFilter', 'clearTodayWfFilter', 'activeWorkflows'], {
    state,
    localStorage: ls,
  });

  // A1: 无存储值 → 当前活跃项目
  (ctx.todayWfFilterId() === 'wf-a' ? L.ok : L.bad)('A1 无存储值 → 当前活跃项目');

  // A2: 存储值是有效活跃项目 → 直接返回
  stored = 'wf-a';
  (ctx.todayWfFilterId() === 'wf-a' ? L.ok : L.bad)('A2 存储值有效（活跃）→ 直接返回');

  // A3: 查询回退到活跃项目；完成读档或归档后才清理存储
  stored = 'wf-b';
  const filteredArchived = ctx.todayWfFilterId();
  ctx.reconcileTodayWfFilter();
  (filteredArchived === 'wf-a' && stored === null ? L.ok : L.bad)('A3 存储值已归档 → 清除并回退活跃项目');

  // A4: 存储值是不存在的项目 → 清除并回退
  stored = 'wf-nonexistent';
  const filteredMissing = ctx.todayWfFilterId();
  ctx.reconcileTodayWfFilter();
  (filteredMissing === 'wf-a' && stored === null ? L.ok : L.bad)('A4 存储值不存在 → 清除并回退活跃项目');

  // A5: 当前活跃项目已归档 → 回退到首个活跃项目
  stored = null;
  state.activeWorkflowId = 'wf-b'; // wf-b 是归档项目
  const wfC = { id: 'wf-c', archived: false };
  state.workflows = [wfB, wfC]; // wf-b(archived), wf-c(active)
  (ctx.todayWfFilterId() === 'wf-c' ? L.ok : L.bad)('A5 当前项目已归档 → 回退到首个活跃项目');

  // A6: 完全没有活跃项目 → 返回空字符串
  state.workflows = [wfB]; // 只有归档项目
  (ctx.todayWfFilterId() === '' ? L.ok : L.bad)('A6 无活跃项目 → 返回空字符串');

  state.workflows = [{ id: 'temporary-default' }];
  stored = 'wf-a';
  (ctx.todayWfFilterId() === 'temporary-default' && stored === 'wf-a' ? L.ok : L.bad)('A7 启动暂时只有默认项目时不清除过滤键');
}

/* ------------------------------------------------------------------ */
/* B. archiveWorkflow                                                   */
/* ------------------------------------------------------------------ */
console.log('\n-- B. archiveWorkflow --');
{
  const wf = { id: 'wf1', archived: false, nodes: [{ id: 'n1', parentId: null }] };
  const state = { activeWorkflowId: 'wf1', workflows: [wf] };
  let saveOk = true, celebrates = 0, renders = 0;
  const toasts = [];

  const ctx = L.buildCtx(['captureFields', 'commitWorkflowChanges', 'archiveWorkflow'], {
    state,
    workflowById: id => state.workflows.find(w => w.id === id),
    isWorkflowComplete: w => !!(w && w._complete),
    showToast: msg => toasts.push(msg),
    save: () => saveOk,
    afterChange: () => { renders++; },
    applyActiveWorkflow: () => {},
    reconcileTodayWfFilter: () => {},
    openArchiveCelebrate: () => { celebrates++; },
  });

  // B1: 未完成项目 → 阻止归档，不庆祝
  wf._complete = false;
  ctx.archiveWorkflow('wf1');
  (!wf.archived && celebrates === 0 && toasts.some(t => /未全部完成/.test(t)) ? L.ok : L.bad)('B1 未完成项目阻止归档，给出页内提示');

  // B2: 完成 + 保存失败 → 回退归档状态，不庆祝
  wf._complete = true;
  wf.archived = false; // 重置状态
  saveOk = false;
  toasts.length = 0; celebrates = 0;
  ctx.archiveWorkflow('wf1');
  (!wf.archived && celebrates === 0 && toasts.some(t => /归档保存失败/.test(t)) ? L.ok : L.bad)('B2 保存失败时回退归档状态，不庆祝');
  (renders === 0 ? L.ok : L.bad)('归档未提交不刷新');

  // B3: 完成 + 保存成功 → 归档成功并庆祝
  wf.archived = false; // 重置状态
  saveOk = true;
  toasts.length = 0; celebrates = 0;
  ctx.archiveWorkflow('wf1');
  (wf.archived && celebrates === 1 ? L.ok : L.bad)('B3 保存成功才庆祝');

  // B4: 不能使用原生 alert（WebView 会吞）
  const fnBody = L.grabFn('archiveWorkflow', L.APP_JS);
  (!fnBody.includes('alert(') ? L.ok : L.bad)('B4 archiveWorkflow 不使用原生 alert');
}

/* ------------------------------------------------------------------ */
/* C. tickReminders                                                     */
/* ------------------------------------------------------------------ */
console.log('\n-- C. tickReminders --');
{
  let now = +new Date(2026, 11, 10, 11, 30, 0);
  const DK = '2026-12-10';
  const dkOf = (d = new Date(now)) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const alarms = [];
  let metaSaved = false;

  const startedWf = { id: 'wf-active', archived: false, nodes: [] };
  const archivedWf = { id: 'wf-arch', archived: true, nodes: [] };
  const futureWf = { id: 'wf-future', archived: false, nodes: [], startDate: '2099-01-01' };

  const makeNode = (id, remindAt, done = false) => ({ id, text: id, remindAt, done });

  const state = { workflows: [startedWf, archivedWf, futureWf], meta: { alarmFired: {} } };

  const ctx = L.buildCtx(['tickReminders'], {
    state,
    remindersOn: () => true,
    ensureWorkflows: () => {},
    flushActiveWorkflow: () => {},
    Date: class extends Date { static now() { return now; } },
    dateKey: dkOf,
    wfStarted: wf => !wf.startDate || wf.startDate <= DK,
    showTodayAlarm: (msg) => alarms.push(msg),
    saveMeta: () => { metaSaved = true; },
  });
  const NOW = now;

  // C1: 归档项目的节点不发提醒
  archivedWf.nodes = [makeNode('n-arch', NOW - 10000)];
  alarms.length = 0; metaSaved = false; state.meta.alarmFired = {};
  ctx.tickReminders();
  (!alarms.some(a => /n-arch/.test(a)) ? L.ok : L.bad)('C1 归档项目不发提醒');

  // C2: 未开始项目的节点不发提醒
  futureWf.nodes = [makeNode('n-future', NOW - 10000)];
  alarms.length = 0; metaSaved = false; state.meta.alarmFired = {};
  ctx.tickReminders();
  (!alarms.some(a => /n-future/.test(a)) ? L.ok : L.bad)('C2 未开始项目不发提醒');

  // C3: 活跃项目、2小时内到点 → 发提醒（唤醒补发场景）
  startedWf.nodes = [makeNode('n-wakeup', NOW - 90 * 60 * 1000)]; // 90分钟前到点
  alarms.length = 0; metaSaved = false; state.meta.alarmFired = {};
  ctx.tickReminders();
  (alarms.some(a => /n-wakeup/.test(a)) ? L.ok : L.bad)('C3 锁屏后 90 分钟内唤醒仍可补发提醒');

  // C4: 超过 2 小时 → 不补发（避免长锁屏后乱报）
  startedWf.nodes = [makeNode('n-old', NOW - 3 * 3600 * 1000)]; // 3小时前到点
  alarms.length = 0; state.meta.alarmFired = {};
  ctx.tickReminders();
  (!alarms.some(a => /n-old/.test(a)) ? L.ok : L.bad)('C4 超过 2 小时不补发（避免长锁屏后乱报）');

  // C5: 同日重设新时间（new remindAt）不被旧 key 拦截
  const ra1 = NOW - 60000; // 1分钟前到点（已发过）
  const ra2 = NOW - 5000;  // 5秒前到点（新时间）
  startedWf.nodes = [makeNode('n-reset', ra1)];
  alarms.length = 0; state.meta.alarmFired = {};
  ctx.tickReminders(); // 发第一次，以 ra1 为 key
  const afterFirst = alarms.length;
  // 用户重设到 ra2（5秒前），旧 key 不应拦截
  startedWf.nodes = [makeNode('n-reset', ra2)];
  ctx.tickReminders(); // 应该再发一次
  (afterFirst === 1 && alarms.length === 2 ? L.ok : L.bad)('C5 同日重设新时间不被旧 key 拦截');

  // C6: 相同时间（同一 key）不重复发（alarmFired 仍保留上一步的状态）
  alarms.length = 0;
  startedWf.nodes = [makeNode('n-reset', ra2)]; // 同一 remindAt
  ctx.tickReminders();
  (alarms.length === 0 ? L.ok : L.bad)('C6 相同 remindAt 在同一天不重复发');

  now = +new Date(2026, 11, 10, 0, 30);
  startedWf.nodes = [makeNode('n-yesterday', now - 60 * 60 * 1000)];
  ctx.tickReminders();
  (alarms.length === 0 ? L.ok : L.bad)('C7 昨天的提醒不因今早唤醒补发');
}

/* ------------------------------------------------------------------ */
/* D. insertAITasks 树事务                                              */
/* ------------------------------------------------------------------ */
console.log('\n-- D. insertAITasks 事务 --');
{
  let saveOk = true;
  const toasts = [], alarms = [];
  const root = { id: 'n1', text: '根', scale: 'month', parentId: null };
  const state = { nodes: [root], activeWorkflowId: 'wf1' };

  const ctx = L.buildCtx(['validAITaskBatch', 'insertAITasks'], {
    state,
    byId: id => state.nodes.find(n => n.id === id),
    aiDeadlineAnchor: () => new Date(),
    today0: () => new Date(),
    dateKey: () => '2026-12-10',
    newNode: fields => ({ scale: 'day', daysLeft: null, ...fields }),
    clamp: (v, a, b) => Math.min(b, Math.max(a, v)),
    parseAIStart: () => '',
    applySuggestions: () => {},
    setNodeDeadline: () => {},
    backfillAISchedule: () => {},
    recomputeSchedule: () => {},
    warnIfOverCapacity: () => false,
    save: () => saveOk,
    afterChange: () => {},
    showToast: msg => toasts.push(msg),
    showTodayAlarm: msg => alarms.push(msg),
    console,
  });

  const validTasks = [{ text: '任务A', im: 3, ur: 3 }];

  // D1: 保存失败 → 恢复 state.nodes，返回 false，提示失败
  saveOk = false;
  toasts.length = 0; alarms.length = 0;
  const original = state.nodes;
  const result1 = ctx.insertAITasks('n1', validTasks);
  (result1 === false ? L.ok : L.bad)('D1 保存失败时返回 false');
  (state.nodes === original && state.nodes.length === 1 && state.nodes[0] === root ? L.ok : L.bad)('D1 保存失败时保留原树对象和任务');
  (toasts.some(t => /保存失败/.test(t)) ? L.ok : L.bad)('D1 保存失败有错误提示');
  (!alarms.some(a => /已生成/.test(a)) && !toasts.some(t => /✅/.test(t))
    ? L.ok : L.bad)('D1 保存失败不显示成功通知');

  // D2: 任务缺少 text 字段 → 拒绝整批，不修改 state.nodes
  saveOk = true;
  const badTasks = [{ text: '有效', im: 3 }, { text: '', ur: 3 }, { im: 2, ur: 2 }];
  const nodeLenBefore = state.nodes.length;
  const result2 = ctx.insertAITasks('n1', badTasks);
  (result2 === false ? L.ok : L.bad)('D2 任务含无效项时返回 false');
  (state.nodes.length === nodeLenBefore ? L.ok : L.bad)('D2 拒绝整批不修改 state.nodes');

  // D3: 任务含 undefined text（null 值）→ 拒绝
  const result3 = ctx.insertAITasks('n1', [{ im: 3, ur: 3 }]); // 无 text 字段
  (result3 === false ? L.ok : L.bad)('D3 任务缺少 text 字段时拒绝');

  // D4: 有效任务 + 保存成功 → 返回 true，插入节点，显示成功通知
  saveOk = true;
  toasts.length = 0; alarms.length = 0;
  state.nodes = [root]; // 重置
  const result4 = ctx.insertAITasks('n1', [{ text: '有效任务', im: 3, ur: 3 }]);
  (result4 === true ? L.ok : L.bad)('D4 保存成功返回 true');
  (state.nodes.length > 1 ? L.ok : L.bad)('D4 保存成功后节点被插入');
  ((toasts.some(t => /已生成/.test(t)) || alarms.some(a => /已生成/.test(a)))
    ? L.ok : L.bad)('D4 保存成功显示成功通知');

  // D5: 空 tasks 数组 → 返回 false
  const result5 = ctx.insertAITasks('n1', []);
  (result5 === false ? L.ok : L.bad)('D5 空任务数组返回 false');

  // D6: tasks 嵌套含无效 children → 拒绝整批
  const nestedBad = [{ text: '父任务', children: [{ text: '' }] }];
  state.nodes = [root];
  const result6 = ctx.insertAITasks('n1', nestedBad);
  (result6 === false && state.nodes.length === 1 ? L.ok : L.bad)('D6 嵌套任务含无效 children 时拒绝整批');
  const invalidChildren = ctx.insertAITasks('n1', [{ text: '父节点', children: {} }]);
  (invalidChildren === false && state.nodes.length === 1 ? L.ok : L.bad)('D7 拒绝非数组 children');
}

/* ------------------------------------------------------------------ */
/* E. 调用方失败不宣称成功（代码结构级检查 + buildCtx 行为验证）        */
/* ------------------------------------------------------------------ */
console.log('\n-- E. 调用方失败不宣称成功 --');
{
  const autoBody = L.grabFn('autoDecomposeGoal', L.APP_JS);
  const tplBody = L.grabFn('applyWorkflowTemplate', L.APP_JS);
  const aiDBody = L.grabFn('aiDecompose', L.APP_JS);

  // E1: autoDecomposeGoal 检查整树替换是否成功落盘
  (autoBody.includes('if (!replaceTreeWithAITasks(') ? L.ok : L.bad)('E1 autoDecomposeGoal 检查替换树返回值');

  // E2: autoDecomposeGoal 不在 insertAITasks 成功路径上重复 save（内部已处理）
  // 检查：insertAITasks 调用后不能有裸露的 save(); 语句（success = true 之前）
  const afterInsert = autoBody.slice(autoBody.lastIndexOf('replaceTreeWithAITasks('));
  const noSaveBeforeSuccess = !afterInsert.match(/^[^}]*save\(\)/m) ||
    afterInsert.indexOf('save()') > afterInsert.indexOf('historyEntry.success');
  (noSaveBeforeSuccess ? L.ok : L.bad)('E2 autoDecomposeGoal 不重复 save（insertAITasks 内已处理）');

  // E3: applyWorkflowTemplate 检查 insertAITasks 返回值后才显示成功弹窗
  (tplBody.includes('if (!replaceTreeWithAITasks(') ? L.ok : L.bad)('E3 applyWorkflowTemplate 检查返回值后才显示成功弹窗');

  // E4: aiDecompose 检查 insertAITasks 返回值
  (aiDBody.includes('inserted === false') ? L.ok : L.bad)('E4 aiDecompose 检查 insertAITasks 返回值');

  // E5: 通过 buildCtx 行为验证 applyWorkflowTemplate 保存失败不弹成功
  let tplModals = 0;
  const tplState = { nodes: [], workflows: [{ id: 'wf1', nodes: [] }], activeWorkflowId: 'wf1' };
  const tplBaseStubs = {
    state: tplState,
    newNode: fields => ({ scale: 'month', ...fields }),
    setNodeDeadline: () => {},
    purgeCurrentTreeRefs: () => {},
    ensureWorkflows: () => {},
    showAIResultModal: () => { tplModals++; },
    save: () => false,
    afterChange: () => {},
  };
  const tplCtx = L.buildCtx(['applyWorkflowTemplate'], {
    ...tplBaseStubs,
    replaceTreeWithAITasks: () => false,
  });
  tplCtx.applyWorkflowTemplate(
    { id: 'study', icon: '📚', name: '学习', tasks: [{ text: '任务', im: 3, ur: 3 }] },
    { name: '测试', startDate: '2026-12-10', endDate: '2027-01-01' },
    {}
  );
  (tplModals === 0 ? L.ok : L.bad)('E5 applyWorkflowTemplate 保存失败时不显示成功弹窗');

  // E6: 通过 buildCtx 行为验证 applyWorkflowTemplate 保存成功时显示弹窗
  tplModals = 0;
  const tplCtx2 = L.buildCtx(['applyWorkflowTemplate'], {
    ...tplBaseStubs,
    replaceTreeWithAITasks: () => true,
    save: () => true,
  });
  tplCtx2.applyWorkflowTemplate(
    { id: 'study', icon: '📚', name: '学习', tasks: [{ text: '任务', im: 3, ur: 3 }] },
    { name: '测试', startDate: '2026-12-10', endDate: '2027-01-01' },
    {}
  );
  (tplModals === 1 ? L.ok : L.bad)('E6 applyWorkflowTemplate 保存成功时仍显示成功弹窗');
}

process.exitCode = L.summary('flow-reminder-ai-archive') ? 1 : 0;
