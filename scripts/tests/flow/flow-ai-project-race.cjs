const L = require('../lib.cjs');
const Checks = require('../../checks/lib.cjs');
const original = { id: 'a', nodes: [{ id: 'n1', text: '甲目标' }] };
const other = { id: 'b', nodes: [{ id: 'n1', text: '乙目标' }] };
const state = { activeWorkflowId: 'a', nodes: original.nodes };
let finish;
let inserts = 0;
const notes = [];
const ctx = Checks.buildCtx(['aiDecompose'], {
  state,
  byId: id => state.nodes.find(n => n.id === id),
  workflowById: id => [original, other].find(w => w.id === id),
  weekPlanFeasibility: () => ({ projEst: 0, cap: 60, est: 0 }),
  fmtHours: n => n / 60,
  buildAIDecomposeInput: text => text,
  AI_DECOMPOSE_SYSTEM: '',
  showToast: msg => { notes.push(msg); return { remove() {} }; },
  callLLM: () => new Promise(resolve => { finish = resolve; }),
  insertAITasks: () => { inserts++; },
});
(async () => {
  const task = ctx.aiDecompose('n1');
  state.activeWorkflowId = 'b';
  state.nodes = other.nodes;
  finish('{"tasks":[{"text":"属于甲"}]}');
  await task;
  L.eq('响应回来时不能写入切换后的同 ID 目标', inserts, 0);
  L.truthy('放弃过期结果有可见反馈', notes.some(n => /项目或目标已变化/.test(n)));
  const edited = ctx.aiDecompose('n1');
  other.nodes[0].text = '乙目标已改名';
  finish('{"tasks":[{"text":"属于旧目标"}]}');
  await edited;
  L.eq('同一项目的目标文案改动也使结果过期', inserts, 0);
  const current = ctx.aiDecompose('n1');
  finish('{"tasks":[{"text":"属于当前目标"}]}');
  await current;
  L.eq('未发生变更时仍应用 AI 子任务', inserts, 1);
  process.exitCode = L.summary('flow-ai-project-race') ? 1 : 0;
})().catch(err => { console.error(err); process.exitCode = 1; });
