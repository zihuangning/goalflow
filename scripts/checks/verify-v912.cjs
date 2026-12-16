/* v9.12：独立排期、项目提交与预览。行为覆盖见 unit-planning-boundaries。 */
const L = require('./lib.cjs');
const { APP_LOGIC_PARTS, readConcat } = require('../app-scripts.cjs');
for (const [file, functions] of [
  ['gf-scheduler.js', ['planDaySlots', 'convertDuePlanDate', 'todayScheduleDraft', 'workflowDayLoad']],
  ['gf-workflow.js', ['commitWorkflowChanges', 'deleteWorkflow', 'setTodayTaskTime']],
]) {
  const rel = 'assets/js/' + file;
  (APP_LOGIC_PARTS.includes(rel) ? L.ok : L.bad)(file + ' 已接入业务清单');
  const src = readConcat([rel]);
  for (const fn of functions) (L.grabFn(fn, src) ? L.ok : L.bad)(file + ' 包含 ' + fn);
}
for (const fn of ['planDaySlots', 'firstScheduleSlot', 'workflowDayLoad']) {
  for (const key of ['state.', 'document.', 'save(', 'localStorage']) L.assertFnNotContains(fn + ' 不依赖 ' + key, fn, key);
}
L.assertFnNotContains('提醒计算不落盘', 'ensureRemindDefaults', 'save(');
L.assertFnContains('确认前校验预览', 'packTodayExecSchedule', 'sameScheduleDraft');
L.assertFnContains('时间锁随任务保存', 'serializeNodes', 'timeLockDk');
L.assertFnContains('汇总展示项目负荷', 'todayHubWfBlockHtml', 'workflowDayLoad');
L.assertFnContains('汇总自动排程先预览', 'bindTodayHubPanel', 'schedulePreviewLines');

/* v9.12：周计划 / 周回顾 / 提前完成取消 / 今日无横向溢出 Story */
const fs = require('fs');
const path = require('path');
const catalog = JSON.parse(fs.readFileSync(path.join(L.ROOT, 'scripts/qa/stories/_catalog.json'), 'utf8'));
const suites = JSON.parse(fs.readFileSync(path.join(L.ROOT, 'scripts/qa/story-suites.json'), 'utf8'));
const scripts = fs.readFileSync(path.join(L.ROOT, 'scripts/e2e/lib/story-scripts.cjs'), 'utf8');

const derived = [
  'story-journey-week-plan-commit.json',
  'story-journey-week-plan-empty.json',
  'story-journey-review-week-open.json',
  'story-journey-pull-forward-cancel.json',
  'story-journey-mobile-no-hscroll.json',
];

console.log('== v9.12 节奏与窄屏 Story ==');
const runnable = new Set(catalog.runnableStoryFiles || []);
derived.forEach((f) => {
  runnable.has(f) ? L.ok(`catalog ${f}`) : L.bad(`catalog 缺 ${f}`, '');
});
(catalog.targetStoryCount >= 77 ? L.ok : L.bad)('targetStoryCount ≥ 77', String(catalog.targetStoryCount));
const rhythm = suites.suites?.rhythm?.stories || [];
derived.forEach((f) => {
  rhythm.includes(f) ? L.ok(`rhythm ${f}`) : L.bad(`rhythm 缺 ${f}`, '');
});
['openWeekPlanPanel', 'openWeekReviewPage', 'assertWeekPlanCommitted', 'armPullForwardPrompt', 'assertNoPageHScroll'].forEach((name) => {
  const n = scripts.split(name).length - 1;
  (n >= 2 ? L.ok : L.bad)(`${name} 双 map`, String(n));
});

process.exit(L.summary('verify-v912') ? 1 : 0);
