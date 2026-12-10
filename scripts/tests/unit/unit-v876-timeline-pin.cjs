/* 时间流固定 MIT 仅标记，不改变实际排期顺序
   运行：node scripts/tests/unit/unit-v876-timeline-pin.cjs */
const L = require('../lib.cjs');
const app = L.requireApp();

console.log('== 单元 · 时间流固定 MIT 保留时序 ==');

const pool = [
  { node: { id: 'mit', time: '11:30', done: false, text: 'MIT' }, wfId: 'wf1', wfName: 'A' },
  { node: { id: 'early', time: '09:55', done: false, text: '早' }, wfId: 'wf1', wfName: 'A' },
  { node: { id: 'mid', time: '10:35', done: false, text: '中' }, wfId: 'wf1', wfName: 'A' },
];
const ordered = app.todayTimelineStreamEntries(pool, 'mit', 'wf1');
L.eq('固定 MIT 也保持实际时间顺序', ordered.map(e => e.node.id), ['early', 'mid', 'mit']);
const html = app.renderTodayTimelineStreamHtml(pool, 'mit', { mitWfId: 'wf1' });
L.truthy('原位置仍标记 MIT', html.includes('data-stream-id="mit"') && html.indexOf('data-stream-id="mit"') < html.indexOf('peach-t-mit-tag'));

process.exit(L.summary('unit-v876-timeline-pin') ? 1 : 0);