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
  } : null;

  const allNodeTexts = [];
  try {
    (wfPayload && wfPayload.workflows || []).forEach((wf) => {
      (wf.nodes || []).forEach((n) => { allNodeTexts.push(String(n.text || '')); });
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

  return {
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
    ritualModalOpen: ritualOpen,
    eveningMitPickChecked: eveningMitChecked,
    morningMitPreLabel: ritualOpen && !!ritual.querySelector('.rt-pre-tag'),
    profileDisplayName,
    inboxPendingCount,
    inboxPendingTexts,
    inboxSnoozedCount,
    energyBucketScore,
    energyBucketKey,
    allNodeTexts,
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
  if (!expectProbe || !probe) return failures;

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
  if (expectProbe.pomoBarVisible === true && !probe.pomoBarVisible) {
    failures.push('番茄条未显示');
  }
  if (expectProbe.pomoWfId != null && (probe.pomo || {}).wfId !== expectProbe.pomoWfId) {
    failures.push(`番茄 wfId 期望 ${expectProbe.pomoWfId}，实际 ${(probe.pomo || {}).wfId}`);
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
  if (expectProbe.morningMitPreLabel === true && !probe.morningMitPreLabel) {
    failures.push('晨计划应显示「昨晚预选」标记');
  }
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
  if (expectProbe.hasNodeTextContains != null) {
    const needle = expectProbe.hasNodeTextContains;
    const texts = probe.allNodeTexts || [];
    if (!texts.some((t) => t.includes(needle))) {
      failures.push(`树上应有节点文案含「${needle}」，实际节点文案 ${JSON.stringify(texts.slice(0, 12))}`);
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
  return page.evaluate(({ wfId, nodeId, field, contains, equals }) => {
    try {
      const j = JSON.parse(localStorage.getItem('goalfocus.workflows.v2') || '{}');
      const wf = (j.workflows || []).find((w) => w.id === wfId);
      const n = (wf && wf.nodes || []).find((x) => x.id === nodeId);
      if (!n) return { ok: false, reason: 'node_missing', value: '' };
      const value = String(n[field] ?? '');
      if (equals != null && value !== equals) return { ok: false, reason: 'equals', value };
      if (contains != null && !value.includes(contains)) return { ok: false, reason: 'contains', value };
      return { ok: true, value };
    } catch (e) { return { ok: false, reason: 'error', value: '' }; }
  }, spec);
}

const PROBE_DIFF_KEYS = [
  'execTimes', 'streamTimes', 'todayWfFilter', 'workflowCount', 'activeWorkflowId',
  'pomoBarVisible', 'pomoTaskText', 'pomo',
  'goodThingsToday', 'dayNoteToday', 'tomorrowMit', 'eveningMitPickChecked',
  'profileDisplayName', 'inboxPendingCount', 'inboxPendingTexts', 'inboxSnoozedCount', 'energyBucketScore',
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