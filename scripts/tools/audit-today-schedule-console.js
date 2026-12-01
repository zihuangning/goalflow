/* 在 GoalFlow 页面（F12 控制台）粘贴整段运行，复制输出给 Agent 或自留 */
(function auditTodaySchedule() {
  const lines = [];
  const push = s => lines.push(s);
  const dk = dateKey();
  let issues = 0;
  const warn = m => { issues++; push('⚠ ' + m); };

  try {
    const f = dayPlanFeasibilityAll();
    push(`=== 今日跨项目 · ${dk} ===`);
    push(`估时 ${f.est}′ / 日容量 ${f.cap}′ / ${f.count} 项${f.over ? ` · 超负荷 +${f.est - f.cap}′` : ''}`);
    const g = globalCapacityHours && globalCapacityHours();
    push(g ? `全局空闲：工作日 ${g.workday}h · 周末 ${g.weekend}h` : '全局空闲：未配置（分母回落单项目日容量）');
  } catch (e) { push('容量计算失败: ' + e.message); }

  const allTimed = [];
  activeWorkflows().forEach(w => {
    if (w.archived) return;
    if (typeof wfStarted === 'function' && !wfStarted(w)) {
      push(`\n【${w.name}】未开始 — 跳过`);
      return;
    }
    recomputeSchedule(w.nodes || []);
    const pool = todayExecutionPoolFor(w.nodes || []);
    const timed = pool.filter(n => n.time && !n.done).sort((a, b) => String(a.time).localeCompare(String(b.time)));
    const ovf = pool.filter(n => n._overflow);
    const noT = pool.filter(n => !n.time && !n.done && !n._overflow);
    push(`\n【${w.name}】池${pool.length} · 有时${timed.length} · 无时${noT.length} · 溢出${ovf.length}`);
    timed.forEach(n => {
      const pdk = n.planDate ? String(n.planDate).slice(0, 10) : '';
      if (pdk && pdk > dk) warn(`${w.name}「${(n.text || '').slice(0, 16)}」time=${n.time} 但 planDate=${pdk}`);
      push(`  ${n.time} ${(n.text || '').slice(0, 32)} 估${n.estimateMinutes || '?'}′`);
      allTimed.push({ wf: w.name, time: n.time, text: n.text, est: n.estimateMinutes || 30 });
    });
    if (noT.length) {
      push('  (无开始时间)');
      noT.slice(0, 10).forEach(n => push(`    · ${(n.text || '').slice(0, 32)} 估${n.estimateMinutes || '?'}′`));
    }
    ovf.forEach(n => warn(`${w.name} 溢出「${(n.text || '').slice(0, 20)}」`));
  });

  const slots = {};
  allTimed.sort((a, b) => a.time.localeCompare(b.time));
  allTimed.forEach(t => {
    const k = t.time.slice(0, 5);
    (slots[k] = slots[k] || []).push(t);
  });
  Object.keys(slots).sort().forEach(k => {
    if (slots[k].length > 1) warn(`时刻 ${k} 重叠: ` + slots[k].map(x => x.wf + '/' + (x.text || '').slice(0, 10)).join(' · '));
  });

  try {
    const pool = todayAggregatedPool();
    const r = ensureTodayTimeResolved(pool);
    if (r.changed) push(`\n渲染前纠偏：${r.changed} 条时间被顺延（${r.moves.map(m => m.from + '→' + m.to).join(', ')})`);
  } catch (e) { /* 可选 */ }

  push(`\n告警 ${issues} 条`);
  const out = lines.join('\n');
  console.log(out);
  try { copy(out); console.log('\n(已 copy 到剪贴板)'); } catch (e) { }
  return out;
})();