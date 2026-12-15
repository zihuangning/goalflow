/* v9.06：AI 插入子任务不因「每天」文案误标 recur / 习惯
   运行：node scripts/tests/unit/unit-v906-ai-habit-guard.cjs */
const L = require('../lib.cjs');
const Lc = require('../../checks/lib.cjs');

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const baseSuggestStubs = {
  clamp,
  parseDeadline: () => ({ label: '', date: null, daysLeft: null, overdue: false }),
  deadlineUrgency: () => null,
  inferScale: () => 'day',
  inferRecur: (t) => /每天/.test(t || ''),
  parseTimesPerWeek: () => 0,
  parseEstimateMinutes: () => null,
  ensureVE: () => {},
  parseMetrics: (t, node) => { if (/习惯|打卡/.test(t || '')) node.role = node.role || 'habit'; },
  ensureMetrics: () => {},
};

console.log('== 单元 · v9.06 AI 习惯误判防护 ==');

{
  const ctx = Lc.buildCtx(['applySuggestions'], baseSuggestStubs);
  const plain = { im: 3, ur: 3, scale: 'day', role: '', recur: false };
  ctx.applySuggestions(plain, '每天整理客户跟进表 30 分钟', { skipRecur: true, skipHabitRole: true });
  L.truthy('skipRecur+skipHabitRole → 非 recur', !plain.recur);
  L.truthy('skipHabitRole → 非 habit role', plain.role !== 'habit');

  const sniff = { im: 3, ur: 3, scale: 'day', role: '', recur: false };
  ctx.applySuggestions(sniff, '每天喝水');
  L.truthy('默认 applySuggestions 仍嗅探 recur', sniff.recur === true);
}

{
  const root = { id: 'n1', text: '副业 MVP', parentId: null, scale: 'month' };
  const state = { nodes: [root], activeWorkflowId: 'wf1' };
  const stubs = Object.assign({}, baseSuggestStubs, {
    state,
    byId: (id) => state.nodes.find(n => n.id === id),
    showToast: () => {},
    showTodayAlarm: () => {},
    save: () => true,
    afterChange: () => {},
    warnIfOverCapacity: () => false,
    newNode: (o) => Object.assign({
      recur: false, role: '', scale: 'day', daysLeft: null, estimateMinutes: null,
      time: '', planDate: '', timeDk: '', slot: '', parentId: null, im: 3, ur: 3,
    }, o),
    parseAIStart: (s) => String(s || '').trim() || '',
    aiDeadlineAnchor: () => new Date('2026-12-15T00:00:00'),
    dateKey: (d) => {
      const x = d || new Date('2026-12-15T00:00:00');
      const p = (n) => String(n).padStart(2, '0');
      return x.getFullYear() + '-' + p(x.getMonth() + 1) + '-' + p(x.getDate());
    },
    today0: () => new Date('2026-12-15T00:00:00'),
    setNodeDeadline: (n, raw) => {
      const dk = String(raw || '').slice(0, 10);
      n.deadline = dk;
      n.daysLeft = dk ? 3 : null;
    },
    backfillAISchedule: () => {},
    stampNodeTimeDk: () => {},
    console,
  });
  const ctx = Lc.buildCtx([
    'validAITaskBatch', 'applySuggestions', 'insertAITasks',
  ], stubs);

  const ok1 = ctx.insertAITasks('n1', [{
    text: '每天推进获客话术（第 1 天稿）',
    im: 4, ur: 3,
    date: '2026-12-18',
    start: '19:30',
    duration: 45,
    everyday: false,
  }]);
  L.truthy('insert 有 date 待办成功', ok1 === true);
  const leaf1 = state.nodes.find(n => n.parentId === 'n1');
  L.truthy('everyday:false → recur false', leaf1 && !leaf1.recur);
  L.truthy('保留 planDate 或 time', leaf1 && (leaf1.planDate || leaf1.time));

  state.nodes = [root];
  const ok2 = ctx.insertAITasks('n1', [{
    text: '晚间 10 分钟日复盘',
    im: 3, ur: 2,
    start: '21:00',
    duration: 10,
    everyday: true,
  }]);
  L.truthy('习惯插入成功', ok2 === true);
  const leaf2 = state.nodes.find(n => n.parentId === 'n1');
  L.truthy('everyday → recur', leaf2 && leaf2.recur === true);
  L.truthy('everyday → role habit', leaf2 && leaf2.role === 'habit');
  L.truthy('习惯有 time', leaf2 && leaf2.time === '21:00');
}

process.exit(L.summary('unit-v906-ai-habit-guard') ? 1 : 0);