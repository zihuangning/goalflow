/* v9.23：置顶 / 缓冲 / 保鲜拒写回滚，不落脏内存 */
const L = require('../lib.cjs');
const { APP_SCRIPT_PARTS, readConcat } = require('../../app-scripts.cjs');

const events = { rejectMeta: false, rejectSave: false, metas: 0, saves: 0, toasts: [], refreshes: 0 };
const app = new Function('events', 'let document; const localStorage = { getItem: () => null };\n' + readConcat(APP_SCRIPT_PARTS) + `
  saveMeta = () => { events.metas++; return !events.rejectMeta; };
  save = () => { events.saves++; return !events.rejectSave; };
  showToast = (m) => { events.toasts.push(String(m || '')); };
  ensureCurrentDay = () => true;
  const realAfter = afterChange;
  afterChange = () => { events.refreshes++; };
  return {
    state, dateKey, ensureScoreMeta, toggleTodayListPin, todayListPinsFor, isTodayListPinned,
    applyCalibratedBuffer, expireStaleInbox, runAfterChange: realAfter,
  };
`)(events);

const s = app.state;
const dk = app.dateKey();
app.ensureScoreMeta();
s.meta.todayListPins = { [dk]: [] };
s.workflows = [{
  id: 'wf1', name: '甲',
  nodes: [
    { id: 'r', text: '根', parentId: null },
    { id: 'n1', parentId: 'r', text: '今日任务', scale: 'day', estimateMinutes: 30, done: false, daysLeft: 0 },
  ],
}];
s.activeWorkflowId = 'wf1';
s.nodes = s.workflows[0].nodes;

events.rejectMeta = true;
events.metas = 0;
events.refreshes = 0;
L.eq('置顶拒写返回失败', app.toggleTodayListPin('wf1', 'n1'), false);
L.eq('置顶拒写不脏内存', app.isTodayListPinned('wf1', 'n1'), false);
L.eq('置顶拒写不刷新', events.refreshes, 0);
events.rejectMeta = false;
L.eq('置顶重试成功', app.toggleTodayListPin('wf1', 'n1'), true);
L.eq('置顶已写入内存', app.isTodayListPinned('wf1', 'n1'), true);

const beforeEst = s.workflows[0].nodes[1].estimateMinutes;
events.rejectSave = true;
events.toasts = [];
L.eq('缓冲拒写返回失败', app.applyCalibratedBuffer(1.5), false);
L.eq('缓冲拒写回滚估时', s.workflows[0].nodes[1].estimateMinutes, beforeEst);
L.eq('缓冲拒写不 toast 成功', events.toasts.some(t => t.includes('已按')), false);
events.rejectSave = false;
L.eq('缓冲重试成功', app.applyCalibratedBuffer(1.5), true);
L.truthy('缓冲后估时增大', s.workflows[0].nodes[1].estimateMinutes > beforeEst);

const now = Date.now();
s.meta.prefs.inboxFreshDays = 7;
s.meta.inbox = [
  { id: 'ib1', text: '旧', status: 'inbox', createdAt: now - 10 * 86400000 },
  { id: 'ib2', text: '新', status: 'inbox', createdAt: now - 1 * 86400000 },
];
events.rejectMeta = true;
events.toasts = [];
app.runAfterChange();
L.eq('保鲜拒写回滚旧条', s.meta.inbox[0].status, 'inbox');
L.eq('保鲜拒写不 toast', events.toasts.some(t => t.includes('保鲜期')), false);
events.rejectMeta = false;
app.runAfterChange();
L.eq('保鲜重试迁出', s.meta.inbox[0].status, 'someday');
L.eq('未过期仍 inbox', s.meta.inbox[1].status, 'inbox');
L.truthy('保鲜成功有提示', events.toasts.some(t => t.includes('保鲜期')));

process.exit(L.summary('unit-v923-write-rollback') ? 1 : 0);
