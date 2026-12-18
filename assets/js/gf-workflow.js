/* 项目生命周期、活动树镜像与跨项目任务命令。 */
function newWorkflowId() { return 'wf_' + Math.random().toString(36).slice(2, 11); }
function workflowById(id) { return (state.workflows || []).find(w => w.id === id); }
// 暂存后只提交一次。拒写按相反顺序恢复受影响的槽，成功后的 UI 由命令负责。
function commitWorkflowChanges(...undo) {
  try {
    if (save()) return true;
  } catch (error) {
    storageSaveError(error);
  }
  for (let i = undo.length - 1; i >= 0; i--) undo[i]();
  return false;
}
function normalizeWorkflowMeta(w) {
  if (!w || typeof w !== 'object') return;
  w.name = (w.name == null ? '' : String(w.name));
  if (!Array.isArray(w.tags)) w.tags = [];
  else w.tags = w.tags.map(t => String(t).trim()).filter(Boolean);
  w.startDate = w.startDate != null ? String(w.startDate) : '';
  w.endDate = w.endDate != null ? String(w.endDate) : '';
  w.description = w.description != null ? String(w.description) : '';
  w.color = w.color != null ? String(w.color) : '';
  // v8.18: 无自定义色时写入稳定默认色（侧栏色条 / 项目点共用），避免全是灰点
  if (!w.color) w.color = workflowColor({ id: w.id, color: '' });
  w.topPin = w.topPin || null;
}
function workflowLeafCount(nodes) {
  const list = nodes || [];
  if (!list.length) return 0;
  try {
    computeTree(list);
    return list.filter((n) => n.parentId && !(n._children || []).length).length;
  } catch (e) { return 0; }
}
/** 无叶子任务树（含空项目）则从列表移除，允许删到 0 个项目 */
function removeWorkflowIfNoLeaves(wfId) {
  const w = workflowById(wfId);
  if (!w || workflowLeafCount(w.nodes) > 0) return null;
  const cancelled = w.name || '新项目';
  const rollback = stageWorkflowRemoval(w.id);
  purgeWorkflowRefs(w.id);
  state.workflows = (state.workflows || []).filter((x) => x.id !== w.id);
  if (state.activeWorkflowId === w.id) {
    const next = activeWorkflows()[0] || (state.workflows || [])[0];
    state.activeWorkflowId = next ? next.id : null;
    applyActiveWorkflow();
  }
  if (!commitWorkflowChanges(rollback)) return null;
  reconcileTodayWfFilter();
  afterChange();
  return cancelled;
}
function ensureWorkflows() {
  if (!state.workflows) state.workflows = [];
  if (!state.workflows.length) {
    state.activeWorkflowId = null;
    if (!state.nodes || !state.nodes.length) {
      state.nodes = [];
      state.topId = null;
      state.topPin = null;
      state.topWfId = null;
    }
    return;
  }
  state.workflows.forEach((w) => {
    if (w.nodes === undefined) w.nodes = [];
    normalizeWorkflowMeta(w);
  });
  const actives = activeWorkflows();
  if (!state.activeWorkflowId || !workflowById(state.activeWorkflowId)) {
    const pick = actives[0] || state.workflows[0];
    state.activeWorkflowId = pick ? pick.id : null;
  }
}
function parseTagsInput(str) {
  return String(str || '').split(/[，,\s]+/).map(s => s.trim()).filter(Boolean);
}
function flushActiveWorkflow() {
  ensureWorkflows();
  const w = workflowById(state.activeWorkflowId);
  if (!w) return;
  // state.nodes 即当前流的引用，不再拷贝——任何修改直接落在 wf.nodes 上
  if (w.nodes !== state.nodes) w.nodes = state.nodes;
  if (!state.topWfId || state.topWfId === w.id) w.topId = state.topId;
  w.topPin = state.topPin;
}
function applyActiveWorkflow() {
  ensureWorkflows();
  const w = workflowById(state.activeWorkflowId);
  if (!w) {
    state.nodes = [];
    state.topId = null;
    state.topWfId = null;
    state.topPin = null;
    return;
  }
  state.nodes = w.nodes || [];
  state.topId = w.topId || null;
  state.topWfId = state.topId ? w.id : null;
  state.topPin = w.topPin || null;
  if (state.nodes.length) recomputeSchedule(state.nodes);
}
function switchWorkflow(id) {
  const target = workflowById(id);
  if (!id || !target) { showToast('项目已不存在'); return false; }
  if (target.archived) { showToast('请先恢复归档项目'); return false; }
  if (id === state.activeWorkflowId) return true;
  flushActiveWorkflow();
  const undo = captureFields(state, ['activeWorkflowId', 'nodes', 'topId', 'topWfId', 'topPin']);
  state.activeWorkflowId = id;
  applyActiveWorkflow();
  if (!commitWorkflowChanges(undo)) return false;
  setTodayWfFilter(id);
  syncTreeToInput();
  afterChange();
  return true;
}
function createWorkflow(meta, settings, initialNodes = []) {
  flushActiveWorkflow();
  const undo = captureFields(state, ['workflows', 'activeWorkflowId', 'nodes', 'topId', 'topWfId', 'topPin']);
  meta = meta || {};
  const wf = {
    id: newWorkflowId(),
    name: (String(meta.name || '新项目').trim()) || '新项目',
    tags: Array.isArray(meta.tags) ? meta.tags : parseTagsInput(meta.tags),
    startDate: String(meta.startDate || ''),
    endDate: String(meta.endDate || ''),
    description: String(meta.description || ''),
    color: meta.color || '',
    nodes: initialNodes, topId: null,
  };
  normalizeWorkflowMeta(wf);
  state.workflows = state.workflows.concat(wf);
  state.activeWorkflowId = wf.id;
  state.nodes = wf.nodes;
  state.topId = null;
  state.topWfId = null;
  state.topPin = null;
  const undoSettings = stageWorkflowSettings(wf.id, settings);
  if (!commitWorkflowChanges(undo, undoSettings)) return false;
  setTodayWfFilter(wf.id);
  afterChange();
  syncTreeToInput();
  return true;
}
function stageWorkflowSettings(id, settings) {
  if (!settings) return () => {};
  const { shareRaw, wins } = settings;
  const { planShare, capacity } = state.meta;
  const undoShare = captureFields(planShare, [id]);
  const undoCapacity = captureFields(capacity, [id]);
  if (shareRaw === '') delete planShare[id];
  else planShare[id] = clamp(+shareRaw || 0, 0, 100);
  if (wins.length) {
    const hours = winsTotalHours(wins);
    capacity[id] = { workdayHours: hours, weekendHours: hours, wins };
  } else delete capacity[id];
  return () => { undoShare(); undoCapacity(); };
}
function updateWorkflowMeta(id, meta, settings) {
  const w = workflowById(id);
  if (!w) { showToast('项目已不存在'); return false; }
  if (w.archived) { showToast('请先恢复归档项目'); return false; }
  const undo = captureFields(w, ['name', 'tags', 'startDate', 'endDate', 'description', 'color']);
  const undoSettings = stageWorkflowSettings(id, settings);
  meta = meta || {};
  if (meta.name != null) w.name = String(meta.name).trim() || w.name;
  if (meta.tags != null) w.tags = Array.isArray(meta.tags) ? meta.tags : parseTagsInput(meta.tags);
  if (meta.startDate != null) w.startDate = String(meta.startDate);
  if (meta.endDate != null) w.endDate = String(meta.endDate);
  if (meta.description != null) w.description = String(meta.description);
  if (meta.color != null) w.color = String(meta.color);
  normalizeWorkflowMeta(w);
  if (!commitWorkflowChanges(undo, undoSettings)) return false;
  afterChange();
  return true;
}
/* v6.5 目标归档与庆祝：100% 叶子完成的工作流可归档（只读、不进今日汇总） */
function activeWorkflows() { return (state.workflows || []).filter(w => !w.archived); }
/* v8.48: 今日视图项目过滤（与 activeWorkflowId 解耦——点项目卡片只过滤展示，不改排期预算顺序） */
function todayWfFilterId() {
  const actives = activeWorkflows();
  try {
    const v = localStorage.getItem('goalflow.todayWfFilter');
    if (v && actives.some(w => w.id === v)) return v;
  } catch (e) { }
  // v8.72：今日行动默认只看当前编辑项目（无「全部项目」展示态）；若当前项目已归档则选首个活跃项目
  if (actives.some(w => w.id === state.activeWorkflowId)) return state.activeWorkflowId;
  return (actives[0] && actives[0].id) || '';
}
// 只在完整读档或确实提交归档后清理；渲染期间即使有临时默认项目也不得删已保存的筛选。
function reconcileTodayWfFilter() {
  try {
    const v = localStorage.getItem('goalflow.todayWfFilter');
    if (v && !activeWorkflows().some(w => w.id === v)) clearTodayWfFilter();
  } catch (e) { }
}
function setTodayWfFilter(wfId) {
  if (!wfId) return;
  try {
    localStorage.setItem('goalflow.todayWfFilter', wfId);
    localStorage.setItem('goalflow.todayWfOnly', '1');
  } catch (e) { }
}
function clearTodayWfFilter() {
  try {
    localStorage.removeItem('goalflow.todayWfFilter');
    localStorage.setItem('goalflow.todayWfOnly', '0');
  } catch (e) { }
}
function todayWfFilterBlocks(wfId) {
  const f = todayWfFilterId();
  return !!(f && wfId && f !== wfId);
}
/* v8.48: 今日排期项目顺序（prefs.todayWfOrder）；未列出的活跃项目按 workflows 顺序追加 */
function syncTodayWfOrder() {
  ensureScoreMeta();
  const ids = activeWorkflows().map(w => w.id);
  const order = (state.meta.prefs.todayWfOrder || []).filter(id => ids.includes(id));
  ids.forEach(id => { if (order.indexOf(id) < 0) order.push(id); });
  return order;
}
function workflowsOrderedForToday() {
  const order = syncTodayWfOrder();
  const map = new Map(activeWorkflows().map(w => [w.id, w]));
  return order.map(id => map.get(id)).filter(Boolean);
}
function workflowTodayRank(wfId) {
  const order = syncTodayWfOrder();
  const i = order.indexOf(wfId);
  return i >= 0 ? i : 999;
}
function moveWorkflowTodayOrder(wfId, delta) {
  const previous = syncTodayWfOrder();
  const order = previous.slice();
  const i = order.indexOf(wfId);
  if (i < 0) return false;
  const j = i + (delta > 0 ? 1 : -1);
  if (j < 0 || j >= order.length) return false;
  const t = order[i]; order[i] = order[j]; order[j] = t;
  const undo = captureFields(state.meta.prefs, ['todayWfOrder']);
  state.meta.prefs.todayWfOrder = order;
  return commitWorkflowChanges(undo);
}
/* 仅排名前 N 个项目允许「纯逾期」进今日池（低顺位逾期不进补做区） */
function allowOverdueMakeupForWorkflow(wfId) {
  ensureScoreMeta();
  const slots = Math.max(1, Math.min(+(state.meta.prefs.todayWfOverdueSlots) || 1, activeWorkflows().length || 1));
  return workflowTodayRank(wfId) < slots;
}
function wfLeafCountsAll(nodes) {
  const parents = new Set((nodes || []).map(n => n.parentId));
  const leaves = (nodes || []).filter(n => n.parentId && !parents.has(n.id));
  return { d: leaves.filter(n => n.done).length, t: leaves.length };
}
function isWorkflowComplete(w) {
  const k = wfLeafCountsAll(w && w.nodes);
  return k.t > 0 && k.d === k.t;
}
function archiveWorkflow(id) {
  const w = workflowById(id);
  if (!w) return;
  if (!isWorkflowComplete(w)) { showToast('该项目叶子尚未全部完成，暂不能归档。'); return; }
  // v8.84: 事务快照——保存成功前不庆祝，失败则回退归档状态
  const undoArchive = captureFields(w, ['archived', 'archivedAt']);
  const undoActive = captureFields(state, ['activeWorkflowId', 'nodes', 'topId', 'topWfId', 'topPin']);
  w.archived = true;
  w.archivedAt = Date.now();
  if (state.activeWorkflowId === id) {
    const next = (state.workflows || []).find(x => !x.archived && x.id !== id);
    if (next) { state.activeWorkflowId = next.id; applyActiveWorkflow(); }
  }
  if (!commitWorkflowChanges(undoArchive, undoActive)) {
    showToast('归档保存失败，已恢复原状态');
    return false;
  }
  reconcileTodayWfFilter();
  afterChange();
  openArchiveCelebrate(w);
  return true;
}
function unarchiveWorkflow(id) {
  const w = workflowById(id);
  if (!w || !w.archived) return false;
  const undo = captureFields(w, ['archived', 'archivedAt']);
  w.archived = false;
  w.archivedAt = null;
  if (!commitWorkflowChanges(undo)) return false;
  afterChange();
  return true;
}

async function deleteWorkflow(id) {
  if (!id) return;
  ensureWorkflows();
  const w = workflowById(id);
  if (!w) return;
  const isLast = state.workflows.length <= 1;
  // v8.8：原生 confirm 改页内确认弹窗（任何环境都可点，根治「最后一个项目点删除没反应」）
  const okDel = await confirmModal({
    icon: '🗑', title: '删除项目', danger: true, okText: '删除',
    text: `确定删除项目「${w.name}」？其目标树也会删除，且不可撤销。`,
    sub: isLast ? '这是最后一个项目，删除后左侧项目列表将为空，可再「＋ 新建」。' : '',
  });
  if (!okDel) return;
  if (workflowById(id) !== w) { showToast('项目已变化，未删除'); return; }
  const wasActive = state.activeWorkflowId === id;
  const rollback = stageWorkflowRemoval(id);
  state.workflows = state.workflows.filter(x => x.id !== id);
  // v8.8：同步清理引用该项目的散落数据（原只删 workflow 本体，留下一堆孤儿引用）
  // v8.9：抽成 purgeWorkflowRefs 与 clearAll 共用（含番茄钟解绑）
  purgeWorkflowRefs(id);
  if (!state.workflows.length) {
    state.nodes = [];
    state.topId = null;
    state.topPin = null;
    state.topWfId = null;
    state.activeWorkflowId = null;
    applyActiveWorkflow();
  } else if (state.activeWorkflowId === id || !workflowById(state.activeWorkflowId)) {
    state.activeWorkflowId = (state.workflows.find(item => !item.archived) || state.workflows[0]).id;
    applyActiveWorkflow();
  }
  if (!commitWorkflowChanges(rollback)) return false;
  dismissModalMask('workflowMetaModal');
  reconcileTodayWfFilter();
  afterChange();
  if (wasActive) syncTreeToInput();
  showToast(`🗑 已删除项目「${esc((w.name || '').slice(0, 16))}」`);
  sysNotify('🗑 项目已删除', w.name || '');
}

function purgeWorkflowRefs(wfId) {
  if (!wfId) return;
  try {
    const wp = (state.meta && state.meta.weekPlans) || {};
    Object.keys(wp).forEach(wk => {
      if (/^\d{4}-\d{2}-\d{2}$/.test(wk) && wk < weekKey()) return;
      if (wp[wk] && Array.isArray(wp[wk].rocks)) wp[wk].rocks = wp[wk].rocks.filter(r => !r || r.wfId !== wfId);
    });
    if (Array.isArray(state.meta && state.meta.pendingActions)) {
      state.meta.pendingActions = state.meta.pendingActions.filter(a => !a || a.wfId !== wfId || a.status !== 'pending');
    }
    if (state.meta && state.meta.tomorrowMit && state.meta.tomorrowMit.wfId === wfId) delete state.meta.tomorrowMit;
    if (state.meta && state.meta.planShare) delete state.meta.planShare[wfId];
    if (state.meta && state.meta.capacity) delete state.meta.capacity[wfId];
    const hs = (state.meta && state.meta.habitStreaks) || {};
    Object.keys(hs).forEach(k => { if (k.indexOf(wfId + '|') === 0) delete hs[k]; });
    if (state.topWfId === wfId) state.topWfId = null;
    if (state.pomo && state.pomo.wfId === wfId) { state.pomo.wfId = null; state.pomo.nodeId = null; }
  } catch (e) { }
}

function stageWorkflowRemoval(wfId) {
  const undos = [
    captureFields(state, ['workflows', 'activeWorkflowId', 'nodes', 'topId', 'topWfId', 'topPin']),
    captureNodeRefs(wfId, new Set(Object.keys(state.meta.habitStreaks || {})
      .filter(key => key.startsWith(wfId + '|')).map(key => key.slice(wfId.length + 1)))),
  ];
  for (const map of [state.meta.planShare, state.meta.capacity]) {
    if (map) undos.push(captureFields(map, [wfId]));
  }
  if (state.pomo?.wfId === wfId) undos.push(captureFields(state.pomo, ['wfId', 'nodeId']));
  return () => undos.forEach(undo => undo());
}

function nodeInWorkflow(wfId, nodeId) {
  const w = workflowById(wfId);
  if (!w || !w.nodes) return null;
  return w.nodes.find(n => n.id === nodeId) || null;
}
function setNodeDoneInWorkflow(wfId, nodeId, checked) {
  if (!ensureCurrentDay()) return false;
  const n = nodeInWorkflow(wfId, nodeId);
  if (!n) { showToast('任务或所属项目已不存在'); return false; }
  if (workflowById(wfId).archived) { showToast('请先恢复归档项目'); return false; }
  ensureScoreMeta();
  const dk = dateKey();
  const undo = [];
  // 只暂存这次完成会改的字段和日志槽，失败还原原对象；不复制或迁移其他旧记录。
  const stage = (owner, key) => {
    const existed = Object.prototype.hasOwnProperty.call(owner, key);
    const value = owner[key];
    if (value && typeof value === 'object') owner[key] = JSON.parse(JSON.stringify(value));
    undo.push(() => { if (existed) owner[key] = value; else delete owner[key]; });
  };
  for (const key of ['done', 'doneAt', 'dropped', 'actualMinutes', 'touchedAt', 'targetDone', 'lastRecDone', 'recurrence']) stage(n, key);
  for (const key of ['dailyCompletions', 'executionLog', 'scoreLog', 'habitStreaks']) {
    const map = state.meta[key];
    if (map) stage(map, key === 'habitStreaks' ? nodeHabitKey(n, wfId) : dk);
    else stage(state.meta, key);
  }
  try {
    if (!setNodeDone(n, checked, wfId, false)) {
      undo.forEach(revert => revert());
      return false;
    }
    if (!commitWorkflowChanges(...undo)) return false;
  } catch (e) {
    undo.forEach(revert => revert());
    storageSaveError(e);
    return false;
  }
  // v8.45：完成文案可能命中其他习惯的触发线索 → 标记已触发并提示
  if (checked && n && n.text) {
    try { fireHabitAnchorsFromText(n.text); } catch (e) { }
  }
  return true;
}

function commitNodeFields(wfId, id, fields, expected) {
  const node = nodeInWorkflow(wfId, id);
  if (!node || (expected && node !== expected)) { showToast('任务已变化，请重新打开'); return false; }
  if (workflowById(wfId).archived) { showToast('请先恢复归档项目'); return false; }
  const undo = captureFields(node, Object.keys(fields));
  Object.assign(node, fields);
  if (!commitWorkflowChanges(undo)) return false;
  afterChange();
  return true;
}

function setTodayTaskTime(wfId, nodeId, value, withUndo = false, locked) {
  if (!ensureCurrentDay()) return false;
  const n = nodeInWorkflow(wfId, nodeId);
  if (!n) { showToast('任务或所属项目已不存在'); return false; }
  if (workflowById(wfId).archived) { showToast('请先恢复归档项目'); return false; }
  if (value && !validStoredTime(value)) { showToast('请输入有效的计划开始时间'); return false; }
  const previous = { time: n.time, timeDk: n.timeDk, planDate: n.planDate, scale: n.scale, remindAt: n.remindAt, timeLockDk: n.timeLockDk };
  n.time = value ? value.padStart(5, '0') : '';
  n.timeLockDk = n.time && (locked ?? (n.timeLockDk === dateKey())) ? dateKey() : '';
  if (!n._remindManual) n.remindAt = n._remindOff === dateKey() ? null : remindAtFromTime(n.time, today0());
  n.planDate = '';
  stampNodeTimeDk(n);
  if (n.time && !n.scale) n.scale = 'day';
  if (!commitWorkflowChanges(() => Object.assign(n, previous))) return false;
  if (withUndo) {
    const dk = dateKey();
    const changed = Object.fromEntries(Object.keys(previous).map(key => [key, n[key]]));
    showUndoToast(n.time ? `已改排 ${n.time}` : '已清除开始时间', () => {
      if (dk !== dateKey(new Date()) || nodeInWorkflow(wfId, nodeId) !== n || Object.keys(changed).some(k => n[k] !== changed[k])) {
        showToast('任务时间已变化，未撤销本次修改');
        return;
      }
      commitNodeFields(wfId, nodeId, previous, n);
    });
  }
  afterChange();
  return true;
}
