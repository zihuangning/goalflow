/* v8.75+/8.81：时间流 MIT 仅标签 + wfId 配对（按时刻排序，不 unshift）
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
L.truthy('标的是 wfA 14:00 那条', html.includes('A下午') && html.indexOf('peach-t-mit-tag') > html.indexOf('B上午'));

const ordered = app.todayTimelineStreamEntries(pool, 'dup', 'wfA');
L.eq('时间流按时刻（不位首 MIT）', ordered.map(e => `${e.wfId}:${e.node.id}`), ['wfB:dup', 'wfA:a2', 'wfA:dup']);

state.topWfId = 'wfB';
state.topId = 'dup';
const r = app.resolveTodayStreamMit(pool);
L.eq('全局 top 跨项目配对 wfB', r.mitId, 'dup');
L.eq('全局 top  wfId 同源', r.mitWfId, 'wfB');

state.topId = 'm';
state.topWfId = 'wfA';
const untimedPool = [
  { node: { id: 'm', time: '', done: false, text: '无时刻MIT' }, wfId: 'wfA', wfName: '甲' },
  { node: { id: 't', time: '10:00', done: false, text: '有时刻' }, wfId: 'wfA', wfName: '甲' },
];
const untimed = app.todayTimelineStreamEntries(untimedPool, 'm', 'wfA');
L.eq('无 time 的 MIT 不进时间流', untimed.map(e => e.node.id), ['t']);

process.exit(L.summary('unit-v875-timeline-mit') ? 1 : 0);