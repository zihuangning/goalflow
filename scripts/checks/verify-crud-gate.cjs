/* 增删改默认门禁 —— 高信号结构守卫（非事后审计 alone）。
   对照 docs/dev/crud-checklist.md
   运行：node scripts/checks/verify-crud-gate.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

console.log('== 增删改门禁 verify-crud-gate ==');

const checklist = path.join(L.ROOT, 'docs', 'dev', 'crud-checklist.md');
fs.existsSync(checklist) ? L.ok('清单文档存在 docs/dev/crud-checklist.md') : L.bad('清单文档缺失', checklist);

const agents = fs.readFileSync(path.join(L.ROOT, 'AGENTS.md'), 'utf8');
agents.includes('crud-checklist.md') ? L.ok('AGENTS.md 指向增删改清单') : L.bad('AGENTS.md 未指向 crud-checklist');

const scen = fs.readFileSync(path.join(L.ROOT, 'docs', 'dev', 'agent-scenario-workflows.md'), 'utf8');
scen.includes('crud-checklist.md') ? L.ok('场景工作流指向增删改清单') : L.bad('agent-scenario-workflows 未指向清单');

// 工厂 / 期限 / 级联 / 确认 入口仍在
['newNode', 'setNodeDeadline', 'purgeNodeRefs', 'purgeWorkflowRefs', 'purgeCurrentTreeRefs', 'confirmModal', 'promoteNodeToToday'].forEach(fn => {
  L.grabFn(fn) ? L.ok('函数存在 ' + fn) : L.bad('缺少函数 ' + fn);
});

// 整树替换三处必须先 purgeCurrentTreeRefs
L.assertFnContains('doParse 整树替换前 purge', 'doParse', 'purgeCurrentTreeRefs()');
L.assertFnContains('AI 分解整树替换前 purge', 'autoDecomposeGoal', 'purgeCurrentTreeRefs()');
L.assertFnContains('模板应用整树替换前 purge', 'applyWorkflowTemplate', 'purgeCurrentTreeRefs()');

// 删除级联
L.assertFnContains('deleteNode 调 purgeNodeRefs', 'deleteNode', 'purgeNodeRefs(');
L.assertFnContains('clearAll 调 purgeWorkflowRefs', 'clearAll', 'purgeWorkflowRefs(');
L.assertFnContains('clearAll 用 confirmModal', 'clearAll', 'confirmModal');

// 原生 confirm：仅允许 confirmModal 内 window.confirm 降级
const app = L.APP_JS;
const cmBody = L.grabFn('confirmModal') || '';
const cmIdx = app.indexOf(cmBody);
const reConfirm = /\bconfirm\s*\(/g;
const outside = [];
let m;
while ((m = reConfirm.exec(app))) {
  if (cmIdx >= 0 && m.index >= cmIdx && m.index < cmIdx + cmBody.length) continue;
  outside.push(app.slice(Math.max(0, m.index - 40), m.index + 24).replace(/\s+/g, ' '));
}
outside.length === 0
  ? L.ok('业务路径无裸 confirm(（仅 confirmModal 可降级）')
  : L.bad('发现裸 confirm(', outside.join(' | ').slice(0, 200));

// 期限：业务热路径须走 setNodeDeadline（抽查晚总结改期 / 提到今天）
L.assertFnContains('promoteNodeToToday 走 setNodeDeadline', 'promoteNodeToToday', 'setNodeDeadline');
L.assertContains('存在 setNodeDeadline 定义', 'function setNodeDeadline');

// state.nodes = 整树替换：doParse 已断言 purge；另禁止「仅赋值无 purge」的已知危险模式注释仍在
L.assertContains('v8.9 整树替换注释护栏', '整树替换会让旧节点 id 全部作废');

// P1 挂钩（习惯→KR / 滚存 / 导出等入口存在则一并守）
['advanceLinkedKrOnHabitDone', 'linkHabitToKr', 'batchPromoteUnfinishedToToday', 'planTimeBoardColumns',
  'todayFocusSetCount', 'buildWeeklyMarkdownReport', 'buildYearWrappedMarkdown', 'reviewActiveKrSteps'].forEach(fn => {
  L.grabFn(fn) ? L.ok('P1 函数 ' + fn) : L.bad('缺少 P1 函数 ' + fn);
});

process.exit(L.summary('verify-crud-gate') ? 1 : 0);
