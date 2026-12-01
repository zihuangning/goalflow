/* 单元 · v8.45 习惯触发线索匹配 / 进度口径
   运行：node scripts/tests/unit/unit-v845-habit-anchor.cjs */
const L = require('../lib.cjs');
const app = L.requireApp();

console.log('== 单元 · v8.45 习惯线索 ==');

L.truthy('匹配 · 文案含线索', app.textMatchesHabitAnchor('吃完早餐出门', '早餐'));
L.truthy('匹配 · 完全相等', app.textMatchesHabitAnchor('早餐', '早餐'));
L.truthy('匹配 · 线索带「后」归一', app.textMatchesHabitAnchor('早餐', '早餐后'));
L.eq('不匹配 · 无关文案', app.textMatchesHabitAnchor('开会', '早餐'), false);
L.eq('不匹配 · 空线索', app.textMatchesHabitAnchor('早餐', ''), false);

const s = app.__testState();
s.meta = s.meta || {};
s.meta.habitAnchorFired = {};
s.meta.executionLog = {};
s.workflows = [{
  id: 'wf1', name: '测', nodes: [
    { id: 'root', text: '根', parentId: null },
    { id: 'h1', text: '拉伸', parentId: 'root', recur: true, role: 'habit', anchor: '早餐', done: false, scale: 'day' },
  ]
}];
s.activeWorkflowId = 'wf1';
s.nodes = s.workflows[0].nodes;

const fired = app.fireHabitAnchorsFromText('早餐后刷手机');
L.eq('触发 1 条习惯', fired.length, 1);
L.truthy('已标记今日触发', app.habitAnchorFiredToday('wf1', 'h1'));
L.eq('重复文案不再触发', app.fireHabitAnchorsFromText('早餐').length, 0);

process.exit(L.summary('unit-v845-habit-anchor') ? 1 : 0);
