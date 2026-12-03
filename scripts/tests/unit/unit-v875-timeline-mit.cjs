/* v8.75：时间流 MIT 唯一位首项 + 跨项目 id 不重复标
   运行：node scripts/tests/unit/unit-v875-timeline-mit.cjs */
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

console.log('== 单元 · v8.75 时间流 MIT ==');

state.workflows = [
  { id: 'wfA', name: '甲', archived: false, nodes: [] },
  { id: 'wfB', name: '乙', archived: false, nodes: [] },
];
state.meta = state.meta || {};
state.meta.prefs = state.meta.prefs || {};
state.meta.prefs.todayWfOrder = ['wfA', 'wfB'];
state.topWfId = 'wfA';
state.topId = 'dup';

const pool = [
  { node: { id: 'dup', time: '14:00', done: false, text: 'A下午' }, wfId: 'wfA', wfName: '甲' },
  { node: { id: 'dup', time: '09:00', done: false, text: 'B上午' }, wfId: 'wfB', wfName: '乙' },
  { node: { id: 'a2', time: '11:00', done: false, text: 'A中午' }, wfId: 'wfA', wfName: '甲' },
];

const html = app.renderTodayTimelineStreamHtml(pool, 'dup', { mitWfId: 'wfA' });
const mitCount = (html.match(/peach-t-mit-tag/g) || []).length;
L.eq('同 id 只标一个 MIT', mitCount, 1);
L.truthy('标的是 wfA 那条', html.includes('A下午') && html.indexOf('peach-t-mit-tag') < html.indexOf('B上午'));

const ordered = app.todayTimelineStreamEntries(pool, 'dup', 'wfA');
L.eq('MIT 固定位首', ordered[0].wfId, 'wfA');
L.eq('MIT 固定位首 id', ordered[0].node.id, 'dup');
L.eq('其余仍按时间（位首 MIT + 各流时刻序）', ordered.map(e => `${e.wfId}:${e.node.id}`), ['wfA:dup', 'wfB:dup', 'wfA:a2']);

state.topWfId = 'wfB';
state.topId = 'dup';
const r = app.resolveTodayStreamMit(pool);
L.eq('全局 top 在 #2 项目 → 标 #1 顺位最早时刻', r.mitId, 'a2');
L.eq('回落顺位一首项', r.mitWfId, 'wfA');

process.exit(L.summary('unit-v875-timeline-mit') ? 1 : 0);