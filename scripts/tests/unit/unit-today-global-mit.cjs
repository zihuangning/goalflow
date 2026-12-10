const L = require('../lib.cjs');
const storage = new Map();
global.localStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: key => storage.delete(key),
};
const app = L.requireApp();
global.document = { getElementById: () => null };
const state = app.__testState();
const dk = L.dkOf(new Date());
const task = (text, time, im) => ({
  id: 'n2', parentId: 'n1', text, time, timeDk: dk, im, ur: 3,
  scale: 'day', estimateMinutes: 30, done: false,
});
const a = { id: 'a', name: '甲', nodes: [{ id: 'n1', text: '根' }, task('甲下午', '14:00', 5)] };
const b = { id: 'b', name: '乙', nodes: [{ id: 'n1', text: '根' }, task('乙早上', '09:00', 3)] };
state.workflows = [a, b];
state.activeWorkflowId = 'a';
state.nodes = a.nodes;
localStorage.setItem('goalflow.todayWfFilter', 'a');

app.syncTop();
L.eq('只看甲时，乙的较早任务仍是全局 MIT', [state.topWfId, state.topId], ['b', 'n2']);
L.eq('排期不因选 MIT 被改写', a.nodes[1].time, '14:00');
L.eq('切换只看项目不会换 MIT', (() => {
  localStorage.setItem('goalflow.todayWfFilter', 'b');
  app.syncTop();
  return state.topWfId;
})(), 'b');

state.topPin = 'n2';
app.syncTop();
L.eq('固定只匹配所属项目的同名 ID', state.topWfId, 'a');
state.activeWorkflowId = 'b';
state.nodes = b.nodes;
state.topPin = null;
app.syncTop();
L.eq('切换项目后仍保留甲的有效固定', state.topWfId, 'a');
L.eq('甲任务依然排在真实的下午', a.nodes[1].time, '14:00');
process.exit(L.summary('unit-today-global-mit') ? 1 : 0);
