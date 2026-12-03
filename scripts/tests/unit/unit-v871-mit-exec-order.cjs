/* v8.71 单元：执行清单 MIT 与时间序一致性
   背景（漏测原因）：
   ① unit-today-sort 只测 sortTodayExecEntries 纯函数，不覆盖 renderTodayPanel 曾把 mitId 剔出 taskPool 再置顶插入
   ② unit-v847 测 packTodayExecSchedule 在 MIT 无 time 时优先占窗，未覆盖「MIT 已有较晚 time、同伴更早」
   ③ verify-v871 为字符串守卫，无行为断言
   运行：node scripts/tests/unit/unit-v871-mit-exec-order.cjs */
const L = require('../lib.cjs');
const app = L.requireApp();
const state = app.__testState();

console.log('== 单元 · v8.71 MIT 执行清单时序 ==');

function hmToMin(hm) {
  const p = String(hm || '').split(':');
  return (+p[0] || 0) * 60 + (+p[1] || 0);
}

function mkEnt(id, time, extra) {
  return {
    wfId: 'wf1',
    wfName: '主',
    node: Object.assign({
      id, parentId: 'root', text: id, time: time || '', timeDk: L.dkOf(new Date()),
      estimateMinutes: 45, done: false, im: 4, ur: 3, scale: 'day',
    }, extra || {}),
  };
}

function resetNodes() {
  state.activeWorkflowId = 'wf1';
  state.topId = 'mit';
  state.topWfId = 'wf1';
  state.workflows = [{
    id: 'wf1', name: '主', archived: false,
    nodes: [
      { id: 'root', text: '根' },
      { id: 'mit', parentId: 'root', text: 'MIT任务', scale: 'day', time: '10:35', estimateMinutes: 45, done: false, timeDk: L.dkOf(new Date()) },
      { id: 'early', parentId: 'root', text: '早任务', scale: 'day', time: '09:00', estimateMinutes: 45, done: false, timeDk: L.dkOf(new Date()) },
    ],
  }];
  state.nodes = state.workflows[0].nodes;
  state.meta = state.meta || {};
  state.meta.capacity = {
    globalWorkdayWins: [{ start: '08:00', mins: 600 }],
    globalWeekendWins: [],
    wf1: { wins: [{ start: '08:00', mins: 600 }] },
  };
}

// ---- sortTodayExecEntries：MIT 与同伴同池时必须按 time 升序（不得 UI 层另置顶）----
{
  const pool = [mkEnt('mit', '10:35'), mkEnt('early', '09:00')];
  const ordered = app.sortTodayExecEntries(pool, { pins: [] });
  L.eq('同池按开始时间升序 early 在 mit 前', ordered.map(e => e.node.id), ['early', 'mit']);
}

// ---- ensureMitLeadsSchedule：MIT 晚于池中最早项时应前移到更早空隙 ----
resetNodes();
{
  const pool = [
    { node: state.nodes.find(n => n.id === 'mit'), wfId: 'wf1', wfName: '主' },
    { node: state.nodes.find(n => n.id === 'early'), wfId: 'wf1', wfName: '主' },
  ];
  const mitEntry = pool[0];
  const moved = app.ensureMitLeadsSchedule(mitEntry, pool);
  L.truthy('MIT 晚于同伴 → 应前移', moved === true);
  L.truthy('前移后 MIT 不晚于 09:00', hmToMin(mitEntry.node.time) <= hmToMin('09:00'));
}

// ---- ensureMitLeadsSchedule：已领先则不改正 ----
resetNodes();
{
  state.nodes.find(n => n.id === 'mit').time = '08:30';
  const pool = [
    { node: state.nodes.find(n => n.id === 'mit'), wfId: 'wf1' },
    { node: state.nodes.find(n => n.id === 'early'), wfId: 'wf1' },
  ];
  L.truthy('MIT 已最早 → 不改', app.ensureMitLeadsSchedule(pool[0], pool) === false);
  L.eq('时间保持', state.nodes.find(n => n.id === 'mit').time, '08:30');
}

// ---- ensureMitLeadsSchedule：无同伴 time → 不改 ----
resetNodes();
{
  state.nodes.find(n => n.id === 'early').time = '';
  const pool = [
    { node: state.nodes.find(n => n.id === 'mit'), wfId: 'wf1' },
    { node: state.nodes.find(n => n.id === 'early'), wfId: 'wf1' },
  ];
  L.truthy('池中无更早 time → 不改', app.ensureMitLeadsSchedule(pool[0], pool) === false);
}

// ---- 展示口径：排序后任意相邻有 time 的项应非降序（回归「MIT 置顶 + 按时间下列」裂痕）----
{
  const pool = [
    mkEnt('c', '14:00'),
    mkEnt('mit', '10:35'),
    mkEnt('a', '09:00', { _overflow: false }),
    mkEnt('b', '11:00'),
  ];
  const ordered = app.sortTodayExecEntries(pool, { pins: [] });
  let prev = -1;
  let monotonic = true;
  ordered.forEach(e => {
    if (!e.node.time) return;
    const m = hmToMin(e.node.time);
    if (m < prev) monotonic = false;
    prev = m;
  });
  L.truthy('全池 time 升序（含 MIT）', monotonic);
}

process.exit(L.summary('unit-v871-mit-exec-order') ? 1 : 0);