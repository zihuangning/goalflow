/* v8.81：今日排程排序契约 —— compareHm、执行清单 vs 时间流（MIT 仅标不重排）
   运行：node scripts/tests/unit/unit-v881-schedule-sort.cjs */
const L = require('../lib.cjs');
if (typeof global.localStorage === 'undefined') {
  const store = {};
  global.localStorage = {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; },
  };
}

const app = L.requireApp();
const today = L.dkOf(new Date());

console.log('== 单元 · v8.81 排程排序契约 ==');

// ---- compareHm：9:00 vs 10:00 ----
L.truthy('9:00 < 10:00', app.compareHm('09:00', '10:00') < 0);
L.truthy('9:00 < 10:00（无前导零）', app.compareHm('9:00', '10:00') < 0);
L.eq('同时刻平', app.compareHm('10:00', '10:00'), 0);

// ---- sortTodayExecEntries：9/10、同时刻、未排时、置顶、溢出 ----
{
  const mk = (id, time, extra) => ({
    wfId: 'wf1',
    node: Object.assign({ id, time: time || '', slot: '', im: 3, ur: 3, done: false }, extra || {}),
  });
  const nineTen = app.sortTodayExecEntries([mk('b', '10:00'), mk('a', '9:00')], { pins: [] });
  L.eq('9:00 在 10:00 前', nineTen.map(e => e.node.id), ['a', 'b']);

  const tie = app.sortTodayExecEntries([mk('z', '10:00'), mk('y', '10:00')], { pins: [] });
  L.eq('同时刻保持相对顺序（stable sort）', tie.map(e => e.node.id), ['z', 'y']);

  const pins = ['wf1|pin'];
  const mix = app.sortTodayExecEntries([
    mk('t2', '14:00'),
    mk('u1', ''),
    mk('pin', '11:00'),
    mk('ov', '08:00', { _overflow: true }),
  ], { pins });
  const ids = mix.map(e => e.node.id);
  L.eq('置顶在最前', ids[0], 'pin');
  L.truthy('未排时在有时间之后', ids.indexOf('u1') > ids.indexOf('t2'));
  L.eq('溢出沉底', ids[ids.length - 1], 'ov');
}

// ---- 时间流 vs 执行：MIT 14:00 不应被 unshift 到首位 ----
{
  const pool = [
    { node: { id: 't09', time: '09:00', done: false, text: '早' }, wfId: 'wfA', wfName: '甲' },
    { node: { id: 't11', time: '11:00', done: false, text: '午' }, wfId: 'wfA', wfName: '甲' },
    { node: { id: 't14', time: '14:00', done: false, text: 'MIT' }, wfId: 'wfA', wfName: '甲' },
  ];
  const execIds = app.sortTodayExecEntries(pool, { pins: [] }).map(e => e.node.id);
  L.eq('执行清单纯时间序', execIds, ['t09', 't11', 't14']);

  const streamIds = app.todayTimelineStreamEntries(pool, 't14', 'wfA').map(e => e.node.id);
  L.eq('时间流与 merged 同序', streamIds, ['t09', 't11', 't14']);

  const html = app.renderTodayTimelineStreamHtml(pool, 't14', { mitWfId: 'wfA' });
  const mitPos = html.indexOf('peach-t-mit-tag');
  const t09Pos = html.indexOf('早');
  const t14Pos = html.indexOf('MIT');
  L.truthy('MIT 标签在 14:00 行而非首行', mitPos > t09Pos && t14Pos > t09Pos);
}

// ---- todaySchedulePoolAll 默认不挪动 MIT 时间 ----
{
  const state = app.__testState();
  state.workflows = [
    {
      id: 'wfA', name: '甲', archived: false, startDate: '', nodes: [
        { id: 'root', text: '根' },
        { id: 't09', parentId: 'root', text: '早', scale: 'day', time: '09:00', timeDk: today, im: 3, estimateMinutes: 30, done: false },
        { id: 't14', parentId: 'root', text: 'MIT', scale: 'day', time: '14:00', timeDk: today, im: 5, estimateMinutes: 30, done: false },
      ],
    },
  ];
  state.activeWorkflowId = 'wfA';
  state.nodes = state.workflows[0].nodes;
  state.topId = 't14';
  state.topWfId = 'wfA';
  state.meta = state.meta || {};
  state.meta.lastTodayDk = today;
  state.meta.capacity = { wfA: { wins: [{ start: '08:00', mins: 600 }] } };
  app.todaySchedulePoolAll({ skipPack: true });
  const mit = state.nodes.find(n => n.id === 't14');
  L.eq('查看池默认不 ensureMitLeads', mit.time, '14:00');
}

process.exit(L.summary('unit-v881-schedule-sort') ? 1 : 0);