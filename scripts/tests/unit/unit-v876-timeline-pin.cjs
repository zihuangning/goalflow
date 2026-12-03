/* v8.77：时间流 MIT 恒在第一格（与今日 topId 同源）
   运行：node scripts/tests/unit/unit-v876-timeline-pin.cjs */
const L = require('../lib.cjs');
const app = L.requireApp();

console.log('== 单元 · v8.77 时间流 MIT 首项 ==');

const pool = [
  { node: { id: 'mit', time: '11:30', done: false, text: 'MIT' }, wfId: 'wf1', wfName: 'A' },
  { node: { id: 'early', time: '09:55', done: false, text: '早' }, wfId: 'wf1', wfName: 'A' },
  { node: { id: 'mid', time: '10:35', done: false, text: '中' }, wfId: 'wf1', wfName: 'A' },
];
const ordered = app.todayTimelineStreamEntries(pool, 'mit', 'wf1');
L.eq('MIT 首项，其余按时间', ordered.map(e => e.node.id), ['mit', 'early', 'mid']);

process.exit(L.summary('unit-v876-timeline-pin') ? 1 : 0);