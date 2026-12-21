/* 单元 · 提前完成前移边界：不足 10 分钟不询问；确认后后续时刻已变则不重排
   运行：node scripts/tests/unit/unit-pull-forward-bounds.cjs */
const Checks = require('../../checks/lib.cjs');
const L = require('../lib.cjs');

console.log('== 单元 · 提前完成前移边界 ==');

const RealDate = Date;
function FrozenDate(...args) {
  if (!args.length) return new RealDate(2026, 11, 21, 12, 0, 0);
  return new RealDate(...args);
}
FrozenDate.now = () => new RealDate(2026, 11, 21, 12, 0, 0).getTime();
FrozenDate.parse = RealDate.parse;
FrozenDate.UTC = RealDate.UTC;
FrozenDate.prototype = RealDate.prototype;

function hmToMin(hm) {
  const p = String(hm || '').split(':');
  if (p.length < 2) return null;
  return (+p[0]) * 60 + (+p[1] || 0);
}

function setup(laterTime) {
  const done = { id: 'n1', parentId: 'r', text: '刚完成', done: true, time: '11:40', estimateMinutes: 30 };
  const later = { id: 'n2', parentId: 'r', text: '后续', done: false, time: laterTime || '13:00', estimateMinutes: 30 };
  const wf = { id: 'wf1', name: '主', archived: false, nodes: [{ id: 'r', text: '根' }, done, later] };
  const stubs = {
    Date: FrozenDate,
    state: { workflows: [wf], meta: {} },
    nodeInWorkflow: (wfId, nodeId) => (wfId === 'wf1' ? wf.nodes.find((n) => n.id === nodeId) : null),
    hmToMin,
    dateKey: () => '2026-12-21',
    isSchedulableExecLeaf: (n) => !!(n && n.parentId && n.id !== 'r'),
    activeWorkflows: () => [wf],
    wfStarted: () => true,
    todayScheduleDraft: () => ({
      retained: false,
      rows: [{ from: '13:00', to: '12:15' }],
    }),
    compareHm: (a, b) => hmToMin(a) - hmToMin(b),
    schedulePreviewLines: () => ['后续 13:00 → 12:15'],
    __confirmCalls: 0,
    __packed: 0,
    __toasts: [],
    confirmModal: async () => { stubs.__confirmCalls++; return true; },
    packTodayExecSchedule: () => { stubs.__packed++; return { packed: 1 }; },
    showToast: (msg) => { stubs.__toasts.push(msg); },
  };
  const ctx = Checks.buildCtx(['offerPullForwardAfterEarlyFinish'], stubs);
  return { stubs, ctx, done, later };
}

(async () => {
  {
    const { stubs, ctx } = setup();
    const r = await ctx.offerPullForwardAfterEarlyFinish('wf1', 'n1', '11:39', 30);
    L.eq('提前不足 10 分钟不前移', r, false);
    L.eq('提前不足 10 分钟不弹确认', stubs.__confirmCalls, 0);
    L.eq('提前不足 10 分钟不重排', stubs.__packed, 0);
  }
  {
    const { stubs, ctx } = setup();
    const r = await ctx.offerPullForwardAfterEarlyFinish('wf1', 'n1', '', 30);
    L.eq('没有开始时刻不前移', r, false);
    L.eq('没有开始时刻不弹确认', stubs.__confirmCalls, 0);
  }
  {
    const { stubs, ctx, done } = setup();
    done.done = false;
    const r = await ctx.offerPullForwardAfterEarlyFinish('wf1', 'n1', '11:00', 30);
    L.eq('未完成任务不前移', r, false);
    L.eq('未完成任务不弹确认', stubs.__confirmCalls, 0);
  }
  {
    const { stubs, ctx } = setup();
    const pending = ctx.offerPullForwardAfterEarlyFinish('wf1', 'n1', '11:40', 30);
    L.eq('刚好提前 10 分钟会询问', stubs.__confirmCalls, 1);
    const r = await pending;
    L.eq('确认后按草稿前移', r, true);
    L.eq('确认后重排一次', stubs.__packed, 1);
  }
  {
    const { stubs, ctx, later } = setup();
    stubs.confirmModal = async () => {
      stubs.__confirmCalls++;
      later.time = '14:00';
      return true;
    };
    const ctx2 = Checks.buildCtx(['offerPullForwardAfterEarlyFinish'], stubs);
    const r = await ctx2.offerPullForwardAfterEarlyFinish('wf1', 'n1', '11:40', 30);
    L.eq('后续时刻变化后不前移', r, false);
    L.eq('后续时刻变化后不重排', stubs.__packed, 0);
    L.truthy('后续时刻变化后提示未重新排程', stubs.__toasts.some((m) => String(m).includes('后续任务已变化')));
    L.eq('后续任务时刻保持用户改动', later.time, '14:00');
  }
  {
    const { stubs, ctx } = setup();
    stubs.todayScheduleDraft = () => ({ retained: true, rows: [{ from: '13:00', to: '12:15' }] });
    const ctx2 = Checks.buildCtx(['offerPullForwardAfterEarlyFinish'], stubs);
    const r = await ctx2.offerPullForwardAfterEarlyFinish('wf1', 'n1', '11:40', 30);
    L.eq('草稿保留原排期时不询问', r, false);
    L.eq('草稿保留原排期时不弹确认', stubs.__confirmCalls, 0);
  }

  process.exit(L.summary('unit-pull-forward-bounds') ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
