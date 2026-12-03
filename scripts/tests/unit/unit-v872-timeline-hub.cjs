/* v8.72：todayMergedScheduleEntries 与汇总「今日排期」同滤同序
   运行：node scripts/tests/unit/unit-v872-timeline-hub.cjs */
const L = require('../lib.cjs');
const app = L.requireApp();

console.log('== 单元 · v8.72 时间流与汇总排期 ==');

const poolFix = [
  { node: { id: 'b1', time: '14:00', done: false, text: 'B午' }, wfId: 'wfB', wfName: 'B' },
  { node: { id: 'a1', time: '09:00', done: false, text: 'A早' }, wfId: 'wfA', wfName: 'A' },
  { node: { id: 'x', time: '', done: false, text: '未排' }, wfId: 'wfA', wfName: 'A' },
  { node: { id: 'd', time: '11:00', done: true, text: '已完成' }, wfId: 'wfA', wfName: 'A' },
];
const merged = app.todayMergedScheduleEntries(poolFix);
L.eq('仅含已排时未完成且按时间', merged.map(e => e.node.id), ['a1', 'b1']);

process.exit(L.summary('unit-v872-timeline-hub') ? 1 : 0);