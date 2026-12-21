/**
 * Story 旅程指标探针（localStorage + 今日 DOM），供 expect.probe 断言。
 */

function compareHm(a, b) {
  const p = (s) => {
    const x = String(s || '').split(':');
    return (+x[0] || 0) * 60 + (+x[1] || 0);
  };
  return p(a) - p(b);
}

/** 在浏览器内执行，返回可 JSON 化的探针 */
function storyProbePageFn() {
  const pad = (s) => String(s || '').slice(0, 5);
  const execTimes = [...document.querySelectorAll('#todaySlots .today-row')].map((row) => {
    const inp = row.querySelector('input.today-time');
    if (inp && inp.value) return pad(inp.value);
    const metas = [...row.querySelectorAll('.today-meta')];
    const clock = metas.find((m) => (m.textContent || '').includes('🕐'));
    return clock ? pad(clock.textContent.replace(/🕐\s*/, '')) : '';
  }).filter(Boolean);

  const streamSel = document.querySelector('#todayAsideTimeline')
    ? '#todayAsideTimeline .peach-t-time'
    : '#todayMobileStream .peach-t-time';
  const streamTimes = [...document.querySelectorAll(streamSel)].map((e) => pad(e.textContent));

  let wfPayload = null;
  let metaPayload = null;
  try { wfPayload = JSON.parse(localStorage.getItem('goalfocus.workflows.v2') || 'null'); } catch (e) { /* */ }
  try { metaPayload = JSON.parse(localStorage.getItem('goalfocus.meta.v1') || 'null'); } catch (e) { /* */ }

  const pomo = typeof state !== 'undefined' && state.pomo ? {
    nodeId: state.pomo.nodeId,
    wfId: state.pomo.wfId,
    active: state.pomo.active,
    paused: state.pomo.paused,
    minutes: state.pomo.minutes,
  } : null;

  const allNodeTexts = [];
  const taskStates = [];
  try {
    (wfPayload && wfPayload.workflows || []).forEach((wf) => {
      (wf.nodes || []).forEach((n) => {
        allNodeTexts.push(String(n.text || ''));
        taskStates.push({ wfId: wf.id, nodeId: n.id, done: n.done, actualMinutes: n.actualMinutes ?? 0 });
      });
    });
  } catch (e) { /* ignore */ }

  let planDateKey = null;
  let planDateKeyTomorrow = null;
  let goodThingsToday = [];
  let dayNoteToday = '';
  let tomorrowMit = null;
  let profileDisplayName = '';
  let inboxPendingCount = 0;
  let inboxPendingTexts = [];
  let inboxSnoozedCount = 0;
  let energyBucketScore = 0;
  let energyBucketKey = '';
  const projectWins = {};
  try {
    if (typeof dateKey === 'function') {
      planDateKey = dateKey();
      if (typeof addDays === 'function' && typeof today0 === 'function') {
        planDateKeyTomorrow = dateKey(addDays(today0(), 1));
      }
    }
    const meta = metaPayload || {};
    profileDisplayName = (meta.profile && meta.profile.displayName) || '';
    const nowMs = Date.now();
    const inbox = meta.inbox || [];
    inboxPendingTexts = inbox
      .filter((i) => i.status === 'inbox' && !(i.snoozeUntil && i.snoozeUntil > nowMs))
      .map((i) => String(i.text || ''));
    inboxPendingCount = inboxPendingTexts.length;
    inboxSnoozedCount = inbox.filter((i) => i.status === 'inbox' && i.snoozeUntil && i.snoozeUntil > nowMs).length;
    if (planDateKey) {
      goodThingsToday = (meta.goodThings && meta.goodThings[planDateKey]) || [];
      dayNoteToday = (meta.dayNotes && meta.dayNotes[planDateKey]) || '';
    }
    tomorrowMit = meta.tomorrowMit || null;
    const cap = meta.capacity || {};
    Object.keys(cap).forEach((id) => {
      const wins = cap[id] && cap[id].wins;
      if (!Array.isArray(wins)) return;
      projectWins[id] = wins.map((w) => ({ start: String(w.start || ''), mins: +w.mins || 0 }));
    });
    if (typeof energyBucketNow === 'function' && planDateKey && meta.energyLog) {
      energyBucketKey = energyBucketNow();
      const dayEn = meta.energyLog[planDateKey] || {};
      energyBucketScore = dayEn[energyBucketKey] || 0;
    }
  } catch (e) { /* ignore */ }

  const ritual = document.getElementById('ritualModal');
  const ritualOpen = !!(ritual && ritual.classList.contains('show'));
  const eveningMitChecked = ritualOpen
    ? (ritual.querySelector('input[name="rtMitPick"]:checked') || {}).value || null
    : null;
  const shell = document.querySelector('.app-shell');
  const mtab = document.querySelector('.mtab');
  const h1 = document.getElementById('appTitleText');
  let h1Display = '';
  let h1ClipPath = '';
  try {
    if (h1) {
      const cs = getComputedStyle(h1);
      h1Display = cs.display;
      h1ClipPath = cs.clipPath || cs.webkitClipPath || '';
    }
  } catch (e) { /* ignore */ }
  const moodAriaLabels = [...document.querySelectorAll('.peach-top-mood')].map(
    (btn) => btn.getAttribute('aria-label') || ''
  );
  let modalFootBtnMinHeight = null;
  try {
    const footBtn = document.querySelector('#ritualModal.show .modal-foot .gf-btn');
    if (footBtn) modalFootBtnMinHeight = parseFloat(getComputedStyle(footBtn).minHeight) || 0;
  } catch (e) { /* ignore */ }
  const greetingCrumb = (document.getElementById('crumbSection') || {}).textContent?.trim() || '';
  const greetingSub = (document.getElementById('appTitleSub') || {}).textContent?.trim() || '';

  // 新存档尚无当日桶是正常空账；读不到存档或明细损坏不能视为成功撤销。
  const dayEntries = (key) => {
    if (!planDateKey || !metaPayload || typeof metaPayload !== 'object' || Array.isArray(metaPayload)) return null;
    const log = metaPayload[key];
    if (log === undefined) return [];
    if (!log || typeof log !== 'object' || Array.isArray(log)) return null;
    const day = log[planDateKey];
    if (day === undefined) return [];
    if (!Array.isArray(day?.entries) || day.entries.some(e => !e || typeof e !== 'object')) return null;
    return day.entries.map(({ wfId, nodeId, kind, score, minutes }) => ({ wfId, nodeId, kind, score, minutes }));
  };

  return {
    taskStates,
    mit: typeof state !== 'undefined' ? { wfId: state.topWfId, nodeId: state.topId } : null,
    executionsToday: dayEntries('executionLog'),
    scoresToday: dayEntries('scoreLog'),
    execTimes,
    streamTimes,
    todayWfFilter: localStorage.getItem('goalflow.todayWfFilter'),
    workflowCount: (wfPayload && wfPayload.workflows || []).length,
    activeWorkflowId: wfPayload && wfPayload.activeWorkflowId,
    pomoBarVisible: !!(document.getElementById('pomoBar') && document.getElementById('pomoBar').offsetParent),
    pomoTaskText: (document.querySelector('#pomoBar .pomo-task') || {}).textContent?.trim() || '',
    pomo,
    workflows: (wfPayload && wfPayload.workflows || []).map((w) => ({
      id: w.id,
      name: w.name,
      nodeCount: (w.nodes || []).length,
    })),
    planDateKey,
    planDateKeyTomorrow,
    goodThingsToday,
    dayNoteToday,
    tomorrowMit,
    tomorrowMitCleared: !!metaPayload && metaPayload.tomorrowMit == null,
    ritualModalOpen: ritualOpen,
    eveningMitPickChecked: eveningMitChecked,
    morningMitPreLabel: ritualOpen && !!ritual.querySelector('.rt-pre-tag'),
    ritualTitle: ritualOpen ? (ritual.querySelector('.mh-tt') || {}).textContent?.trim() || '' : '',
    ritualKeepLabel: ritualOpen ? (document.getElementById('rtOk') || {}).textContent?.trim() || '' : '',
    ritualMitLineText: ritualOpen ? (ritual.querySelector('.rt-mit') || {}).textContent?.trim() || '' : '',
    activeElementId: document.activeElement && document.activeElement.id ? document.activeElement.id : '',
    shellInert: !!(shell && shell.hasAttribute('inert')),
    mtabInert: !!(mtab && mtab.hasAttribute('inert')),
    hasMainLandmark: !!document.querySelector('main.main'),
    h1Display,
    h1ClipPath,
    greetingCrumb,
    greetingSub,
    moodAriaLabels,
    modalFootBtnMinHeight,
    profileDisplayName,
    inboxPendingCount,
    inboxPendingTexts,
    inboxSnoozedCount,
    energyBucketScore,
    energyBucketKey,
    allNodeTexts,
    projectWins,
    journeyScopeDismissed: !!(metaPayload && metaPayload.journey && metaPayload.journey.scopeHintDismissed),
    mobileScopeStripVisible: !!document.querySelector('#peachMobileJourney .journey-strip--scope'),
  };
}

async function collectStoryProbes(page) {
  return page.evaluate(storyProbePageFn);
}

/**
 * @param {object} probe - collectStoryProbes 结果
 * @param {object} expectProbe
 */
function checkProbeExpect(probe, expectProbe) {
  const failures = [];
  if (!expectProbe) return failures;
  if (!probe) return ['未采集到旅程探针'];

  if (expectProbe.execTimes != null) {
    const exp = expectProbe.execTimes;
    const got = probe.execTimes || [];
    if (JSON.stringify(got) !== JSON.stringify(exp)) {
      failures.push(`执行清单时刻序 期望 ${JSON.stringify(exp)}，实际 ${JSON.stringify(got)}`);
    }
  }
  if (expectProbe.execTimesExcludes != null) {
    for (const t of expectProbe.execTimesExcludes) {
      if ((probe.execTimes || []).includes(t)) {
        failures.push(`执行清单不应含时刻 ${t}，实际 ${JSON.stringify(probe.execTimes)}`);
      }
    }
  }
  if (expectProbe.execTimesMonotonic === true) {
    const got = [...(probe.execTimes || [])];
    const sorted = [...got].sort(compareHm);
    if (JSON.stringify(got) !== JSON.stringify(sorted)) {
      failures.push(`执行清单未按时刻升序: ${JSON.stringify(got)}`);
    }
  }
  if (expectProbe.streamContains != null) {
    for (const t of expectProbe.streamContains) {
      if (!(probe.streamTimes || []).includes(t)) failures.push(`时间流缺少时刻 ${t}`);
    }
  }
  if (expectProbe.streamOrder != null && expectProbe.streamOrder.length === 2) {
    const [a, b] = expectProbe.streamOrder;
    const st = probe.streamTimes || [];
    if (st.indexOf(a) < 0 || st.indexOf(b) < 0 || st.indexOf(a) >= st.indexOf(b)) {
      failures.push(`时间流顺序期望 ${a} 在 ${b} 前，实际 ${JSON.stringify(st)}`);
    }
  }
  if (expectProbe.workflowCountMin != null && (probe.workflowCount || 0) < expectProbe.workflowCountMin) {
    failures.push(`项目数 < ${expectProbe.workflowCountMin}`);
  }
  if (expectProbe.workflowCountExact != null && (probe.workflowCount || 0) !== expectProbe.workflowCountExact) {
    failures.push(`项目数期望 ${expectProbe.workflowCountExact}，实际 ${probe.workflowCount || 0}`);
  }
  if (expectProbe.nodeCountMin != null) {
    const w = (probe.workflows || []).find((x) => x.id === probe.activeWorkflowId);
    const n = w && w.nodeCount ? w.nodeCount : 0;
    if (n < expectProbe.nodeCountMin) failures.push(`活动项目节点数 ${n} < ${expectProbe.nodeCountMin}`);
  }
  const exact = (name, actual, expected) => {
    if (expected != null && actual !== expected) failures.push(`${name} 期望 ${expected}，实际 ${actual}`);
  };
  if (expectProbe.mit) {
    exact('首要任务所属项目', probe.mit?.wfId, expectProbe.mit.wfId);
    exact('首要任务', probe.mit?.nodeId, expectProbe.mit.nodeId);
  }
  exact('番茄条可见', probe.pomoBarVisible, expectProbe.pomoBarVisible);
  exact('番茄项目', probe.pomo?.wfId, expectProbe.pomoWfId);
  exact('番茄任务', probe.pomo?.nodeId, expectProbe.pomoNodeId);
  exact('番茄进行中', probe.pomo?.active, expectProbe.pomoActive);
  exact('番茄暂停', probe.pomo?.paused, expectProbe.pomoPaused);
  exact('番茄时长', probe.pomo?.minutes, expectProbe.pomoMinutes);
  exact('今日执行记录数', probe.executionsToday?.length, expectProbe.todayExecutionCount);
  exact('今日评分条数', probe.scoresToday?.length, expectProbe.todayScoreCount);
  if (expectProbe.taskLedger != null) {
    const specs = Array.isArray(expectProbe.taskLedger) ? expectProbe.taskLedger : [expectProbe.taskLedger];
    if (!specs.length) failures.push('缺少任务记账期望');
    for (const spec of specs) {
      const { wfId, nodeId } = spec || {};
      const key = `${wfId}|${nodeId}`;
      const matches = e => e.wfId === wfId && e.nodeId === nodeId;
      const nodes = (probe.taskStates || []).filter(matches);
      if (!wfId || !nodeId || nodes.length !== 1) {
        failures.push(`存档中无法唯一定位任务 ${key}`);
        continue;
      }
      if (!Array.isArray(probe.executionsToday) || !Array.isArray(probe.scoresToday)) {
        failures.push(`无法读取 ${key} 的今日执行日志或评分账`);
        continue;
      }
      const scores = probe.scoresToday.filter(matches);
      const done = scores.filter(e => e.kind === 'done');
      const pomo = scores.filter(e => e.kind === 'pomo');
      const actual = {
        ...nodes[0],
        executionCount: probe.executionsToday.filter(matches).length,
        doneCount: done.length,
        donePoints: done.reduce((sum, e) => sum + e.score, 0),
        pomoCount: pomo.length,
        pomoPoints: pomo.reduce((sum, e) => sum + e.score, 0),
        pomoMinutes: pomo.reduce((sum, e) => sum + e.minutes, 0),
      };
      for (const [field, expected] of Object.entries(spec)) {
        if (!Object.hasOwn(actual, field) || expected == null) failures.push(`${key} 无效记账断言 ${field}`);
        else exact(`${key}.${field}`, actual[field], expected);
      }
    }
  }
  if (expectProbe.pomoTaskContains != null) {
    const t = probe.pomoTaskText || '';
    if (!t.includes(expectProbe.pomoTaskContains)) {
      failures.push(`番茄任务文案应含「${expectProbe.pomoTaskContains}」，实际「${t}」`);
    }
  }
  if (expectProbe.todayWfFilter != null && probe.todayWfFilter !== expectProbe.todayWfFilter) {
    failures.push(`todayWfFilter 期望 ${expectProbe.todayWfFilter}，实际 ${probe.todayWfFilter}`);
  }
  if (expectProbe.activeWorkflowId != null && probe.activeWorkflowId !== expectProbe.activeWorkflowId) {
    failures.push(`activeWorkflowId 期望 ${expectProbe.activeWorkflowId}，实际 ${probe.activeWorkflowId}`);
  }
  if (expectProbe.goodThingsToday != null) {
    const got = probe.goodThingsToday || [];
    if (JSON.stringify(got) !== JSON.stringify(expectProbe.goodThingsToday)) {
      failures.push(`今日三件好事 期望 ${JSON.stringify(expectProbe.goodThingsToday)}，实际 ${JSON.stringify(got)}`);
    }
  }
  if (expectProbe.dayNoteContains != null) {
    const note = probe.dayNoteToday || '';
    if (!note.includes(expectProbe.dayNoteContains)) {
      failures.push(`今日总结应含「${expectProbe.dayNoteContains}」，实际「${note}」`);
    }
  }
  if (expectProbe.dayNoteNotContains != null) {
    const note = probe.dayNoteToday || '';
    if (note.includes(expectProbe.dayNoteNotContains)) {
      failures.push(`今日总结不应含「${expectProbe.dayNoteNotContains}」，实际「${note}」`);
    }
  }
  if (expectProbe.tomorrowMitNodeId != null) {
    const tm = probe.tomorrowMit || {};
    if (tm.nodeId !== expectProbe.tomorrowMitNodeId) {
      failures.push(`tomorrowMit.nodeId 期望 ${expectProbe.tomorrowMitNodeId}，实际 ${tm.nodeId}`);
    }
  }
  if (expectProbe.tomorrowMitWfId != null) {
    const tm = probe.tomorrowMit || {};
    if (tm.wfId !== expectProbe.tomorrowMitWfId) {
      failures.push(`tomorrowMit.wfId 期望 ${expectProbe.tomorrowMitWfId}，实际 ${tm.wfId}`);
    }
  }
  if (expectProbe.tomorrowMitForTomorrow === true) {
    const tm = probe.tomorrowMit || {};
    if (!probe.planDateKeyTomorrow || tm.forDate !== probe.planDateKeyTomorrow) {
      failures.push(`tomorrowMit.forDate 应为明日 ${probe.planDateKeyTomorrow}，实际 ${tm.forDate}`);
    }
  }
  if (expectProbe.eveningMitPickChecked != null) {
    if (probe.eveningMitPickChecked !== expectProbe.eveningMitPickChecked) {
      failures.push(`晚总结 MIT 单选期望 ${expectProbe.eveningMitPickChecked}，实际 ${probe.eveningMitPickChecked}`);
    }
  }
  if (expectProbe.ritualModalOpen === false && probe.ritualModalOpen) {
    failures.push('仪式弹窗应已关闭');
  }
  if (expectProbe.ritualModalOpen === true && !probe.ritualModalOpen) {
    failures.push('仪式弹窗应打开');
  }
  exact('昨晚预选标记', probe.morningMitPreLabel, expectProbe.morningMitPreLabel);
  exact('旅程 scope 已关闭', probe.journeyScopeDismissed, expectProbe.journeyScopeDismissed);
  exact('移动 scope 条可见', probe.mobileScopeStripVisible, expectProbe.mobileScopeStripVisible);
  exact('预选记录已清空', probe.tomorrowMitCleared, expectProbe.tomorrowMitCleared);
  if (expectProbe.profileDisplayName != null && probe.profileDisplayName !== expectProbe.profileDisplayName) {
    failures.push(`称呼 displayName 期望「${expectProbe.profileDisplayName}」，实际「${probe.profileDisplayName}」`);
  }
  if (expectProbe.inboxPendingCount != null && probe.inboxPendingCount !== expectProbe.inboxPendingCount) {
    failures.push(`收件箱待澄清数 期望 ${expectProbe.inboxPendingCount}，实际 ${probe.inboxPendingCount}`);
  }
  if (expectProbe.inboxPendingMin != null && (probe.inboxPendingCount || 0) < expectProbe.inboxPendingMin) {
    failures.push(`收件箱待澄清数应 ≥ ${expectProbe.inboxPendingMin}，实际 ${probe.inboxPendingCount}`);
  }
  if (expectProbe.inboxPendingContains != null) {
    const texts = probe.inboxPendingTexts || [];
    if (!texts.some((t) => t.includes(expectProbe.inboxPendingContains))) {
      failures.push(`收件箱应含「${expectProbe.inboxPendingContains}」，实际 ${JSON.stringify(texts)}`);
    }
  }
  if (expectProbe.inboxSnoozedMin != null && (probe.inboxSnoozedCount || 0) < expectProbe.inboxSnoozedMin) {
    failures.push(`收件箱稍后数应 ≥ ${expectProbe.inboxSnoozedMin}，实际 ${probe.inboxSnoozedCount}`);
  }
  if (expectProbe.energyBucketScore != null && probe.energyBucketScore !== expectProbe.energyBucketScore) {
    failures.push(`当前时段心情分 期望 ${expectProbe.energyBucketScore}，实际 ${probe.energyBucketScore}（桶 ${probe.energyBucketKey}）`);
  }
  if (expectProbe.workflowNameContains != null) {
    const wfId = expectProbe.workflowId || probe.activeWorkflowId;
    const w = (probe.workflows || []).find((x) => x.id === wfId);
    const name = (w && w.name) || '';
    if (!name.includes(expectProbe.workflowNameContains)) {
      failures.push(`项目 ${wfId} 名称应含「${expectProbe.workflowNameContains}」，实际「${name}」`);
    }
  }
  if (expectProbe.projectWindow != null) {
    const spec = expectProbe.projectWindow;
    const wins = (probe.projectWins && probe.projectWins[spec.wfId]) || [];
    const hit = wins.some((w) => w.start === spec.start && w.mins === spec.mins);
    if (!hit) failures.push(`项目 ${spec.wfId} 时段期望 ${spec.start} / ${spec.mins} 分钟，实际 ${JSON.stringify(wins)}`);
  }
  if (expectProbe.hasNodeTextContains != null) {
    const needle = expectProbe.hasNodeTextContains;
    const texts = probe.allNodeTexts || [];
    if (!texts.some((t) => t.includes(needle))) {
      failures.push(`树上应有节点文案含「${needle}」，实际节点文案 ${JSON.stringify(texts.slice(0, 12))}`);
    }
  }
  if (expectProbe.ritualTitleContains != null) {
    const t = probe.ritualTitle || '';
    if (!t.includes(expectProbe.ritualTitleContains)) {
      failures.push(`晨晚标题应含「${expectProbe.ritualTitleContains}」，实际「${t}」`);
    }
  }
  if (expectProbe.ritualKeepContains != null) {
    const t = probe.ritualKeepLabel || '';
    if (!t.includes(expectProbe.ritualKeepContains)) {
      failures.push(`保持按钮应含「${expectProbe.ritualKeepContains}」，实际「${t}」`);
    }
  }
  if (expectProbe.ritualMitLineContains != null) {
    const t = probe.ritualMitLineText || '';
    if (!t.includes(expectProbe.ritualMitLineContains)) {
      failures.push(`MIT 行应含「${expectProbe.ritualMitLineContains}」，实际「${t}」`);
    }
  }
  if (expectProbe.greetingContains != null) {
    const g = `${probe.greetingCrumb || ''} ${probe.greetingSub || ''}`;
    if (!g.includes(expectProbe.greetingContains)) {
      failures.push(`顶栏问候应含「${expectProbe.greetingContains}」，实际 crumb「${probe.greetingCrumb}」 sub「${probe.greetingSub}」`);
    }
  }
  if (expectProbe.ritualFocusId != null && probe.activeElementId !== expectProbe.ritualFocusId) {
    failures.push(`仪式焦点期望 #${expectProbe.ritualFocusId}，实际 #${probe.activeElementId || '(无 id)'}`);
  }
  if (expectProbe.shellInert != null && !!probe.shellInert !== expectProbe.shellInert) {
    failures.push(`.app-shell inert 期望 ${expectProbe.shellInert}，实际 ${!!probe.shellInert}`);
  }
  if (expectProbe.mtabInert != null && !!probe.mtabInert !== expectProbe.mtabInert) {
    failures.push(`.mtab inert 期望 ${expectProbe.mtabInert}，实际 ${!!probe.mtabInert}`);
  }
  if (expectProbe.hasMainLandmark === true && !probe.hasMainLandmark) {
    failures.push('应存在 <main class="main"> landmark');
  }
  if (expectProbe.h1NotDisplayNone === true && probe.h1Display === 'none') {
    failures.push(`#appTitleText 不应 display:none，实际 ${probe.h1Display}`);
  }
  if (expectProbe.h1ClipPath === true) {
    const cp = String(probe.h1ClipPath || '');
    if (!/inset/i.test(cp)) failures.push(`h1 应使用 clip 隐藏，实际 clip-path「${cp}」`);
  }
  if (expectProbe.moodAriaLabelContains != null) {
    const labels = probe.moodAriaLabels || [];
    if (!labels.some((l) => l.includes(expectProbe.moodAriaLabelContains))) {
      failures.push(`心情钮 aria-label 应含「${expectProbe.moodAriaLabelContains}」，实际 ${JSON.stringify(labels)}`);
    }
  }
  if (expectProbe.modalFootBtnMinHeightGte != null) {
    const h = probe.modalFootBtnMinHeight;
    if (h == null || h < expectProbe.modalFootBtnMinHeightGte) {
      failures.push(`仪式脚栏按钮 min-height 应 ≥ ${expectProbe.modalFootBtnMinHeightGte}px，实际 ${h}`);
    }
  }

  return failures;
}

async function checkNodeTime(page, wfId, nodeId, prefix) {
  return page.evaluate(({ wfId, nodeId, prefix }) => {
    try {
      const j = JSON.parse(localStorage.getItem('goalfocus.workflows.v2') || '{}');
      const wf = (j.workflows || []).find((w) => w.id === wfId);
      const n = (wf && wf.nodes || []).find((x) => x.id === nodeId);
      return !!(n && String(n.time || '').startsWith(prefix));
    } catch (e) { return false; }
  }, { wfId, nodeId, prefix });
}

/** @param {{ wfId, nodeId, field, contains?, equals? }} spec */
async function checkNodeField(page, spec) {
  return page.evaluate(({ wfId, nodeId, field, contains, equals, relativeDate }) => {
    try {
      const j = JSON.parse(localStorage.getItem('goalfocus.workflows.v2') || '{}');
      const wf = (j.workflows || []).find((w) => w.id === wfId);
      const n = (wf && wf.nodes || []).find((x) => x.id === nodeId);
      if (!n) return { ok: false, reason: 'node_missing', value: '' };
      const value = String(n[field] ?? '');
      if (relativeDate === 'nextSunday') {
        const d = new Date();
        d.setDate(d.getDate() + 7 + (7 - d.getDay()) % 7);
        d.setHours(0, 0, 0, 0);
        if (n[field] !== d.getTime()) return { ok: false, reason: `期望下周日 ${d.toLocaleDateString()}`, value };
        return { ok: true, value: d.toLocaleDateString() };
      }
      if (equals != null && (typeof equals === 'string' ? value : n[field]) !== equals) return { ok: false, reason: 'equals', value };
      if (contains != null && !value.includes(contains)) return { ok: false, reason: 'contains', value };
      return { ok: true, value };
    } catch (e) { return { ok: false, reason: 'error', value: '' }; }
  }, spec);
}

const PROBE_DIFF_KEYS = [
  'execTimes', 'streamTimes', 'todayWfFilter', 'workflowCount', 'activeWorkflowId',
  'pomoBarVisible', 'pomoTaskText', 'pomo',
  'taskStates', 'executionsToday', 'scoresToday', 'mit',
  'goodThingsToday', 'dayNoteToday', 'tomorrowMit', 'eveningMitPickChecked',
  'profileDisplayName', 'inboxPendingCount', 'inboxPendingTexts', 'inboxSnoozedCount', 'energyBucketScore',
  'projectWins',
];

function probeDelta(before, after) {
  const delta = {};
  const b = before || {};
  const a = after || {};
  for (const k of PROBE_DIFF_KEYS) {
    const bv = JSON.stringify(b[k]);
    const av = JSON.stringify(a[k]);
    if (bv !== av) delta[k] = { before: b[k], after: a[k] };
  }
  return delta;
}

module.exports = {
  storyProbePageFn,
  collectStoryProbes,
  checkProbeExpect,
  checkNodeTime,
  checkNodeField,
  compareHm,
  probeDelta,
  PROBE_DIFF_KEYS,
};