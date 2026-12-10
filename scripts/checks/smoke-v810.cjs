/* v8.10 行为冒烟：局部逻辑用 grabFn，存储边界用完整拼接脚本。
   覆盖：① setNodeDone 勾选/取消对称性（executionLog 回滚 + 出口统一 saveMeta）
   ② refreshTodayIfNeeded 跨午夜（TODAY 刷新 + 到期 planDate 转 time）
   ③ deleteTodayNode 统一走 deleteNode（跨流临时切换 + 根保护）
   ④ 旧档只诊断并原样保留异常值和历史
   ⑤ 目标树快照与完整备份：页内确认、严格校验、原子恢复
   运行：node scripts/checks/smoke-v810.cjs */
const L = require('./lib.cjs');
const { isDeepStrictEqual: deepEqual } = require('node:util');
const { APP_SCRIPT_PARTS, readConcat } = require('../app-scripts.cjs');

console.log('== v8.10 冒烟 ==');

const pad = n => String(n).padStart(2, '0');
const dkOf = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const NOW = new Date();
const YEST = new Date(NOW); YEST.setDate(YEST.getDate() - 1);
const TMR = new Date(NOW); TMR.setDate(TMR.getDate() + 1);

(async () => {

// ---------- ① F1/F2：setNodeDone 勾选 → 取消 → 再勾 的对称性 ----------
const stubs = {
  state: {
    activeWorkflowId: 'wf1', topId: null,
    nodes: [
      { id: 'root', text: '根' },
      { id: 'n1', parentId: 'root', text: '每天阅读30分钟', role: 'habit', targetNum: 0 },
    ],
    workflows: [{ id: 'wf1', name: '项目A', nodes: [] }],
    meta: { executionLog: {}, habitStreaks: {}, dailyCompletions: {} },
  },
  __saveMeta: 0, __streakCalls: [], __habitLogs: [],
  isRecurringTask: () => false,
  dateKey: d => dkOf(d || NOW),
  today0: () => new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate()),
  addDays: (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; },
  workflowById: id => (stubs.state.workflows || []).find(w => w.id === id),
  bumpDailyCompletion: () => { const dk = stubs.dateKey(); const dc = stubs.state.meta.dailyCompletions; dc[dk] = (dc[dk] || 0) + 1; },
  appendScore: () => {},          // 真身内部有 saveMeta；这里 stub 掉以验证「出口统一 saveMeta」不靠它
  removeTodayScore: () => {},
  updateHabitStreak: (n, wfId, checked) => { stubs.__streakCalls.push(checked); stubs.state.meta.habitStreaks[wfId + '|' + n.id] = { cur: checked ? 1 : 0 }; },
  logHabitCheck: (n, wfId, checked) => { stubs.__habitLogs.push(checked); },
  isUnderTopNode: () => false,
  goldChainIds: () => new Set(),
  getCachedTree: nodes => { nodes.forEach(x => x._children = nodes.filter(y => y.parentId === x.id)); return nodes; },
  saveMeta: () => { stubs.__saveMeta++; },
};
const ctx = L.buildCtx(['setNodeDone', 'appendExecutionLog', 'removeExecutionLogEntry', 'isHabitLike', 'nodeHabitKey'], stubs);
const s = stubs.state;
const n1 = s.nodes[1];
const dk = dkOf(NOW);

ctx.setNodeDone(n1, true);
let log = s.meta.executionLog[dk];
[
  ['勾选 · entries +1', log.entries.length === 1],
  ['勾选 · byWorkflow wf1=1', log.byWorkflow.wf1 === 1],
  ['勾选 · completedCount=1', log.completedCount === 1],
  ['勾选 · dailyCompletions=1', s.meta.dailyCompletions[dk] === 1],
  ['勾选 · entry 标 habit（role=habit）', log.entries[0].habit === true],
  ['勾选 · 习惯更新以 true 调用', stubs.__streakCalls.join() === 'true' && stubs.__habitLogs.join() === 'true'],
  ['勾选 · 出口 saveMeta 被调（stub 掉的 appendScore 不再代劳）', stubs.__saveMeta >= 1],
].forEach(([name, ok]) => ok ? L.ok(name) : L.bad(name, JSON.stringify(log).slice(0, 120)));

stubs.__saveMeta = 0;
ctx.setNodeDone(n1, false);
log = s.meta.executionLog[dk];
[
  ['取消 · entries 回滚为 0', log.entries.length === 0],
  ['取消 · byWorkflow 回退 0', log.byWorkflow.wf1 === 0],
  ['取消 · completedCount 回退 0', log.completedCount === 0],
  ['取消 · dailyCompletions 回退', (s.meta.dailyCompletions[dk] || 0) === 0],
  ['取消 · done/doneAt 复位', n1.done === false && n1.doneAt === null],
  ['取消 · 习惯更新以 false 调用', stubs.__streakCalls.join() === 'true,false' && stubs.__habitLogs.join() === 'true,false'],
  ['取消 · 出口 saveMeta 被调（F1：streak 回滚不落盘修复）', stubs.__saveMeta >= 1],
].forEach(([name, ok]) => ok ? L.ok(name) : L.bad(name, JSON.stringify(log).slice(0, 120)));

// 勾 → 另一节点也完成 → 取消 n1：只删 n1 的最新一条，别人的不动
ctx.setNodeDone(n1, true);                                    // entries: [A(n1)]
ctx.appendExecutionLog('wf1', { id: 'nX', text: '别的任务', im: 3, ur: 3 }); // entries: [A, B(nX)]
ctx.setNodeDone(n1, false);                                   // 应删 A 留 B
log = s.meta.executionLog[dk];
[
  ['再勾再取消 · n1 的记录被删', log.entries.every(e => e.nodeId !== 'n1')],
  ['再勾再取消 · 别的节点记录保留', log.entries.length === 1 && log.entries[0].nodeId === 'nX'],
  ['再勾再取消 · completedCount=1（只回退一条）', log.completedCount === 1],
].forEach(([name, ok]) => ok ? L.ok(name) : L.bad(name, JSON.stringify(log).slice(0, 120)));

// ---------- ② F3：refreshTodayIfNeeded 跨午夜 ----------
const stubs3 = {
  TODAY: YEST,                  // 模块级 TODAY 形参：假装页面是昨天打开的
  state: {
    meta: {},
    workflows: [
      { id: 'wf1', nodes: [
        { id: 'r', text: '根' },
        { id: 'p1', parentId: 'r', text: '昨晚排期', planDate: dkOf(YEST) + 'T19:00', time: '' },
        { id: 'p2', parentId: 'r', text: '明天排期', planDate: dkOf(TMR) + 'T09:00', time: '' },
        { id: 'p3', parentId: 'r', text: '已完成不动', planDate: dkOf(YEST) + 'T10:00', time: '', done: true },
      ] },
      { id: 'wf2', nodes: [
        { id: 'x', text: '别流根' },
        { id: 'q1', parentId: 'x', text: '别流昨晚排期', planDate: dkOf(YEST) + 'T21:30', time: '' },
      ] },
    ],
  },
  dateKey: d => dkOf(d || stubs3.TODAY),   // dateKey() 无参读模块 TODAY（=昨天）
  ensureScoreMeta: () => { if (!stubs3.state.meta) stubs3.state.meta = {}; },
  saveMeta: () => {},
  isRecurringTask: () => false,
  save: () => { stubs3.__save++; },
  afterChange: () => { stubs3.__afterChange++; },
  __save: 0, __afterChange: 0,
};
// v8.23: refresh 委托 rolloverTodayState（含 convert + scrub）
const ctx3 = L.buildCtx(['refreshTodayIfNeeded', 'convertDuePlanDate', 'rolloverTodayState', 'scrubStaleTodayTimes'], stubs3);
const w1 = stubs3.state.workflows[0].nodes;
const w2 = stubs3.state.workflows[1].nodes;

const changed = ctx3.refreshTodayIfNeeded();
// 注：TODAY=now 写的是 buildCtx 闭包内形参，不会回写 stubs3.TODAY（参数快照）——
// 「TODAY 已刷新」由 p1 转换生效间接证明，TODAY=now 的源码断言在 verify-v810。
[
  ['换天 · 返回 true', changed === true],
  ['换天 · save+afterChange 各一次', stubs3.__save === 1 && stubs3.__afterChange === 1],
  ['换天 · 到期 planDate 转 time（p1）', w1[1].planDate === '' && w1[1].time === '19:00'],
  ['换天 · 未来 planDate 不动（p2）', w1[2].planDate === dkOf(TMR) + 'T09:00' && w1[2].time === ''],
  ['换天 · 已完成节点不动（p3）', w1[3].planDate === dkOf(YEST) + 'T10:00'],
  ['换天 · 别的目标流也一起转（q1）', w2[1].planDate === '' && w2[1].time === '21:30'],
].forEach(([name, ok]) => ok ? L.ok(name) : L.bad(name, JSON.stringify({ p1: w1[1], p2: w1[2], q1: w2[1] }).slice(0, 160)));

// 同一天：不再触发（v8.23：同日且 lastTodayDk 已是今天）
const stubs3b = {
  TODAY: NOW,
  state: { workflows: [], meta: { lastTodayDk: dkOf(NOW) } },
  dateKey: d => dkOf(d || stubs3b.TODAY),
  ensureScoreMeta: () => {},
  saveMeta: () => {},
  isRecurringTask: () => false,
  save: () => { stubs3b.__save++; }, afterChange: () => { stubs3b.__afterChange++; },
  __save: 0, __afterChange: 0,
};
const ctx3b = L.buildCtx(['refreshTodayIfNeeded', 'convertDuePlanDate', 'rolloverTodayState', 'scrubStaleTodayTimes'], stubs3b);
const same = ctx3b.refreshTodayIfNeeded();
[
  ['同一天 · 返回 false', same === false],
  ['同一天 · 不落盘不重渲染', stubs3b.__save === 0 && stubs3b.__afterChange === 0],
].forEach(([name, ok]) => ok ? L.ok(name) : L.bad(name));

// ---------- ③ F6：deleteTodayNode 统一走 deleteNode ----------
const stubs6 = {
  state: {
    activeWorkflowId: 'wf1',
    workflows: [
      { id: 'wf1', nodes: [{ id: 'r1' }, { id: 'a', parentId: 'r1', text: '任务甲' }] },
      { id: 'wf2', nodes: [{ id: 'r2' }, { id: 'b', parentId: 'r2', text: '任务乙' }] },
    ],
  },
  workflowById: id => stubs6.state.workflows.find(w => w.id === id),
  switchWorkflow: id => { stubs6.__switches.push(id); stubs6.state.activeWorkflowId = id; },
  __switches: [],
};
stubs6.state.nodes = stubs6.state.workflows[0].nodes;
Object.assign(stubs6, {
  save: () => true, afterChange() {}, purgeNodeRefs() {}, esc: s => s, showUndoToast() {},
});
const ctx6 = L.buildCtx(['captureFields', 'captureNodeRefs', 'deleteTodayNode', 'deleteNode'], stubs6);

ctx6.deleteTodayNode('wf2', 'b');
[
  ['跨流删除 · 只删除指定项目的节点', stubs6.state.workflows[1].nodes.length === 1 && stubs6.state.nodes.length === 2],
  ['跨流删除 · 不切换计划和项目筛选', stubs6.__switches.length === 0],
  ['跨流删除 · 当前项目保留', stubs6.state.activeWorkflowId === 'wf1'],
].forEach(([name, ok]) => ok ? L.ok(name) : L.bad(name, `switches=${stubs6.__switches}`));

ctx6.deleteTodayNode('wf1', 'a');
[
  ['同流删除 · 经 deleteNode', stubs6.state.nodes.length === 1],
  ['同流删除 · 不触发切换', stubs6.__switches.length === 0],
].forEach(([name, ok]) => ok ? L.ok(name) : L.bad(name, `switches=${stubs6.__switches}`));

ctx6.deleteTodayNode('wf1', 'r1');
[
  ['根保护 · 根节点不可删', stubs6.state.nodes[0]?.id === 'r1'],
].forEach(([name, ok]) => ok ? L.ok(name) : L.bad(name));

// ---------- ④/⑤：沿用 flow-storage-boundaries 的隔离方式，仅替换浏览器边界 ----------
const MAIN = 'goalfocus.workflows.v2', META = 'goalfocus.meta.v1', SNAP = 'goalfocus.snapshots.v1';
const setupStorage = new Function('localStorage', 'notice', 'alert', 'let document;\n' + readConcat(APP_SCRIPT_PARTS) + `
  document = {}; // 跳过页面初始化，但保留浏览器下的错误提示路径。
  confirmModal = async () => { notice.confirms++; return notice.confirm; };
  showToast = msg => notice.messages.push(msg);
  afterChange = () => { notice.renders++; };
  return { state, load, save, pushSnapshot, restoreSnapshot, importBackupText };
`);
function storageFixture(records) {
  const disk = new Map(Object.entries(records).map(([k, v]) => [k, JSON.stringify(v)]));
  const notice = { confirm: true, confirms: 0, renders: 0, writes: 0, messages: [] };
  const app = setupStorage({
    getItem: key => disk.get(key) ?? null,
    setItem(key, value) {
      if (notice.writes === notice.failAfterWrites) {
        delete notice.failAfterWrites;
        throw Error('测试：配额已满');
      }
      notice.writes++;
      disk.set(key, String(value));
    },
    removeItem(key) { notice.writes++; disk.delete(key); },
  }, notice, msg => notice.messages.push(msg));
  return { ...app, disk, notice, read: key => JSON.parse(disk.get(key) ?? 'null') };
}
const report = (name, pass, detail) => pass ? L.ok(name) : L.bad(name, detail);
const tree = (id, leaf) => ({
  activeWorkflowId: id,
  workflows: [{ id, name: '项目 ' + id, nodes: [
    { id: 'r', parentId: null, text: '根' }, { id: leaf, parentId: 'r', text: leaf },
  ] }],
});
const fullBackup = (target, meta) => ({
  app: 'goalflow', version: 10, ...target, nodes: target.workflows[0].nodes, meta,
});
const view = f => JSON.stringify([f.state.workflows, f.state.activeWorkflowId, f.state.nodes, f.state.meta, f.state.viewMode]);
const liveNode = f => f.state.nodes[1]?.id;
const storedNode = f => f.read(MAIN)?.workflows[0]?.nodes[1]?.id;

const weekStart = new Date(NOW);
weekStart.setDate(weekStart.getDate() - (weekStart.getDay() + 6) % 7);
const wk = dkOf(weekStart);
const oldTree = tree('wf1', 'live');
oldTree.workflows[0].nodes[1].planDate = '2000-02-30T25:30';
const oldMeta = {
  weekPlans: { [wk]: { rocks: [
    { wfId: 'wf1', nodeId: 'live', text: '活石头' },
    { wfId: 'wf3', nodeId: 'ghost', text: '旧异常引用' },
  ] } },
  tomorrowMit: { forDate: dk, wfId: 'wf2', nodeId: 'gone', text: '旧预选' },
  habitStreaks: { 'wf1|live': { cur: 5 }, 'wf1|dead': { cur: 2 }, 'wf9|zzz': { cur: 1 } },
  planShare: { wf1: 40, wf3: 60 },
  capacity: { wf3: { workdayHours: 2 }, globalWorkdayWins: [{ start: '08:00', mins: 60 }] },
};
const old = storageFixture({ [MAIN]: oldTree, [META]: oldMeta });
const oldDisk = new Map(old.disk);
old.load();
report('旧档加载 · 报告异常计划与悬空引用', ['planDate', 'tomorrowMit', 'weekPlans'].every(field =>
  old.notice.messages.some(msg => msg.includes(field))), old.notice.messages.join('；'));
report('旧档加载 · 不改写任何存储键', old.notice.writes === 0 && deepEqual(old.disk, oldDisk));
old.state.nodes[1].text = '合法编辑';
old.state.meta.dayNotes[dk] = '合法记录';
old.save();
const oldSaved = old.read(META);
report('旧档再次保存 · 原值与合法编辑共存', old.read(MAIN).workflows[0].nodes[1].planDate ===
  oldTree.workflows[0].nodes[1].planDate && old.read(MAIN).workflows[0].nodes[1].text === '合法编辑' &&
  oldSaved.dayNotes[dk] === '合法记录');
report('旧档再次保存 · 保留周重点、预选、习惯历史和项目设置原值', Object.keys(oldMeta).every(k =>
  deepEqual(oldSaved[k], oldMeta[k])), JSON.stringify(oldSaved));

const initialTree = tree('wf1', 'current');
const initialMeta = {
  tomorrowMit: { forDate: dk, wfId: 'wf1', nodeId: 'current' },
  todayListPins: { [dk]: ['wf1|current', 'wf1|already-orphan'], '2020-01-02': ['wf1|current'] },
  weekPlans: { [wk]: { rocks: [
    { wfId: 'wf1', nodeId: 'current', text: '替换前存活' },
    { wfId: 'wf1', nodeId: 'already-orphan', text: '替换前已悬空' },
  ] } },
  habitStreaks: { 'wf1|current': { cur: 3 } },
  dayNotes: { [dk]: '原有记录' },
};
const target = tree('wf1', 'snapshot');
const snap = storageFixture({ [MAIN]: initialTree, [META]: initialMeta, [SNAP]: [
  { at: 111, payload: JSON.stringify(target) },
  { at: 222, payload: JSON.stringify(fullBackup(target, {})) },
] });
snap.load();
const snapView = view(snap), snapDisk = new Map(snap.disk);
await snap.restoreSnapshot(222);
report('快照拒绝完整备份 · 提示原因，不确认、不应用、不落盘', snap.notice.confirms === 0 &&
  snap.notice.messages.some(msg => /快照.*完整备份/.test(msg)) && view(snap) === snapView &&
  snap.notice.writes === 0 && deepEqual(snap.disk, snapDisk));
snap.notice.confirm = false;
await snap.restoreSnapshot(111);
report('快照取消 · 询问一次，不改树、引用或存储，不重渲染', snap.notice.confirms === 1 &&
  view(snap) === snapView && snap.notice.writes === 0 && deepEqual(snap.disk, snapDisk) && snap.notice.renders === 0);

snap.notice.confirm = true;
const snapRendersBefore = snap.notice.renders;
await snap.restoreSnapshot(111);
const snapSaved = snap.read(META);
report('快照确认 · 目标树应用到内存与磁盘并重渲染', liveNode(snap) === 'snapshot' &&
  storedNode(snap) === 'snapshot' && snap.notice.renders === snapRendersBefore + 1);
report('快照确认 · 仅解除本次替换造成的活动悬空引用', snapSaved.tomorrowMit === null &&
  deepEqual(snapSaved.todayListPins[dk], ['wf1|already-orphan']) &&
  deepEqual(snapSaved.weekPlans[wk]?.rocks, [initialMeta.weekPlans[wk].rocks[1]]));
report('快照确认 · 保留历史与当前记录', ['habitStreaks', 'dayNotes'].every(k => deepEqual(snapSaved[k], initialMeta[k])) &&
  deepEqual(snapSaved.todayListPins['2020-01-02'], initialMeta.todayListPins['2020-01-02']));
snap.pushSnapshot(true);
const writtenSnapshot = JSON.parse(snap.read(SNAP)[0].payload);
report('快照写出 · 只有目标树，没有完整备份字段', writtenSnapshot.activeWorkflowId === 'wf1' &&
  writtenSnapshot.workflows[0].nodes[1].id === 'snapshot' && ['meta', 'nodes', 'version'].every(k => !(k in writtenSnapshot)));

const imp = storageFixture({ [MAIN]: initialTree, [META]: { dayNotes: initialMeta.dayNotes } });
imp.load();
const importView = view(imp), importDisk = new Map(imp.disk);
const backup = fullBackup(tree('wfB', 'br'), {
  habitStreaks: { 'wfB|br': { cur: 9 } },
  capacity: {
    globalWorkdayWins: [{ start: '08:00', mins: 60 }],
    globalWeekendWins: [{ start: '10:00', mins: 90 }],
  },
});
for (const [label, invalid, reason] of [
  ['镜像不一致', { ...backup, nodes: backup.nodes.map(n => ({ ...n, text: '不一致' })) }, /镜像.*不一致/],
  ['meta 活动引用不存在', { ...backup, meta: { tomorrowMit: { forDate: dk, wfId: 'wfB', nodeId: 'gone' } } }, /tomorrowMit.*不存在/],
]) {
  const noticesBefore = imp.notice.messages.length;
  await imp.importBackupText(JSON.stringify(invalid));
  const notices = imp.notice.messages.slice(noticesBefore);
  report('备份拒绝：' + label + ' · 提示原因，不确认、不应用、不落盘', imp.notice.confirms === 0 &&
    notices.some(msg => reason.test(msg)) && view(imp) === importView &&
    imp.notice.writes === 0 && deepEqual(imp.disk, importDisk), notices.join('；'));
}

const backupText = JSON.stringify(backup);
imp.notice.confirm = false;
await imp.importBackupText(backupText);
report('备份取消 · 询问一次，内存与磁盘不变，不重渲染', imp.notice.confirms === 1 &&
  view(imp) === importView && imp.notice.writes === 0 && deepEqual(imp.disk, importDisk) && imp.notice.renders === 0);

imp.notice.confirm = true;
const writesBeforeFailure = imp.notice.writes;
imp.notice.failAfterWrites = writesBeforeFailure + 1; // 先写入一个键，再模拟中途失败；不绑定内部写入顺序。
const noticesBeforeFailure = imp.notice.messages.length;
await imp.importBackupText(backupText);
report('备份落盘失败 · 回滚内存与全部存储键，不重渲染', view(imp) === importView &&
  imp.notice.writes > writesBeforeFailure && deepEqual(imp.disk, importDisk) && imp.notice.renders === 0);
const failureNotices = imp.notice.messages.slice(noticesBeforeFailure);
report('备份落盘失败 · 展示错误，不提示已恢复', failureNotices.some(msg => /保存失败|写入失败/.test(msg)) &&
  failureNotices.every(msg => !/已恢复/.test(msg)), failureNotices.join('；'));

const importRendersBefore = imp.notice.renders;
await imp.importBackupText(backupText);
report('备份重试确认 · 新工作流与活动树一起生效并重渲染', imp.state.activeWorkflowId === 'wfB' &&
  imp.read(MAIN).activeWorkflowId === 'wfB' && liveNode(imp) === 'br' && storedNode(imp) === 'br' &&
  imp.notice.renders === importRendersBefore + 1);
report('备份重试确认 · 新 meta 整体替换旧 meta 并落盘', [imp.state.meta, imp.read(META)].every(meta =>
  deepEqual(meta.habitStreaks, backup.meta.habitStreaks) && !(dk in (meta.dayNotes || {}))));
report('备份重试确认 · 工作日与周末全局时段不算孤儿项目', [imp.state.meta, imp.read(META)].every(meta =>
  deepEqual(meta.capacity, backup.meta.capacity)));

process.exit(L.summary('smoke-v810') ? 1 : 0);
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
