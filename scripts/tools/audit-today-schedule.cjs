/* 排期审计：读取 GoalFlow 导出的 JSON（💾 备份数据），输出各项目今日池与时间线问题
   用法：node scripts/tools/audit-today-schedule.cjs path/to/backup.json
   或在控制台运行 scripts/tools/audit-today-schedule-console.js 内容后把输出贴给 Agent */
const fs = require('fs');
const path = require('path');
const { requireApp, summary } = require('../tests/lib.cjs');

const file = process.argv[2];
if (!file) {
  console.error('用法: node scripts/tools/audit-today-schedule.cjs <export.json>');
  process.exit(1);
}

const raw = JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
const app = requireApp();
const g = global;

// 兼容完整导出包 { workflows, meta } 或 workflows 数组
const workflows = Array.isArray(raw.workflows) ? raw.workflows
  : Array.isArray(raw) ? raw
  : (raw.data && raw.data.workflows) || [];
const meta = raw.meta || raw.data?.meta || {};

if (!workflows.length) {
  console.error('未找到 workflows');
  process.exit(1);
}

g.state = g.state || {};
g.state.workflows = workflows;
g.state.meta = meta;
g.state.activeWorkflowId = raw.activeWorkflowId || meta.activeWorkflowId || workflows[0].id;
const wf = workflows.find(w => w.id === g.state.activeWorkflowId) || workflows[0];
g.state.nodes = (wf.nodes || []).slice();
if (typeof g.ensureWorkflows === 'function') g.ensureWorkflows();
if (typeof g.flushActiveWorkflow === 'function') g.flushActiveWorkflow();

const dk = g.dateKey();
const feas = g.dayPlanFeasibilityAll();
console.log('\n=== 今日跨项目容量 ===');
console.log(`估时合计 ${feas.est}′ · 日容量 ${feas.cap}′ · 任务 ${feas.count} 个${feas.over ? ` · ⚠ 超负荷 +${feas.est - feas.cap}′` : ''}`);

let issues = 0;
function issue(msg) { issues++; console.log('  ⚠ ' + msg); }

g.activeWorkflows().forEach(w => {
  if (w.archived) return;
  if (typeof g.wfStarted === 'function' && !g.wfStarted(w)) {
    console.log(`\n【${w.name || w.id}】未开始（startDate 在未来）— 不进今日池`);
    return;
  }
  const nodes = w.nodes || [];
  if (typeof g.recomputeSchedule === 'function') g.recomputeSchedule(nodes);
  const pool = g.todayExecutionPoolFor(nodes);
  const timed = pool.filter(n => n.time && !n.done).sort((a, b) => String(a.time).localeCompare(String(b.time)));
  const ovf = pool.filter(n => n._overflow);
  const noTime = pool.filter(n => !n.time && !n.done && !n._overflow);
  console.log(`\n【${w.name || w.id}】今日池 ${pool.length} · 已排时 ${timed.length} · 无时间 ${noTime.length} · 溢出 ${ovf.length}`);
  timed.forEach(n => {
    const pdk = n.planDate ? String(n.planDate).slice(0, 10) : '';
    if (pdk && pdk > dk) issue(`${n.time}「${(n.text || '').slice(0, 20)}」仍有未来 planDate=${pdk}（v8.44 应用打开后会清）`);
    console.log(`  ${n.time}  ${(n.text || '').slice(0, 36)}  估${n.estimateMinutes || '?'}′${n._overflow ? ' 🌊' : ''}`);
  });
  if (noTime.length) {
    console.log('  — 未设开始时间（按重要度排序，不进时间轴）—');
    noTime.slice(0, 12).forEach(n => console.log(`    · ${(n.text || '').slice(0, 36)} 估${n.estimateMinutes || '?'}′`));
    if (noTime.length > 12) console.log(`    … 另有 ${noTime.length - 12} 项`);
  }
  ovf.forEach(n => issue(`溢出「${(n.text || '').slice(0, 24)}」估${n.estimateMinutes}′`));
});

// 跨项目时间撞车（展示层可能未全局纠偏）
const allTimed = [];
g.activeWorkflows().forEach(w => {
  if (w.archived || (typeof g.wfStarted === 'function' && !g.wfStarted(w))) return;
  g.todayExecutionPoolFor(w.nodes || []).forEach(n => {
    if (n.time && !n.done) allTimed.push({ wf: w.name, time: n.time, text: n.text, est: n.estimateMinutes || 30 });
  });
});
allTimed.sort((a, b) => a.time.localeCompare(b.time) || a.wf.localeCompare(b.wf));
const bySlot = {};
allTimed.forEach(t => {
  const k = t.time.slice(0, 5);
  (bySlot[k] = bySlot[k] || []).push(t);
});
Object.keys(bySlot).sort().forEach(k => {
  if (bySlot[k].length > 1) {
    issue(`时刻 ${k} 跨项目重叠 ${bySlot[k].length} 项：` + bySlot[k].map(x => `${x.wf}/${(x.text || '').slice(0, 12)}`).join(' · '));
  }
});

console.log(`\n=== 汇总：${issues} 条告警 ===\n`);
process.exit(issues ? 1 : 0);