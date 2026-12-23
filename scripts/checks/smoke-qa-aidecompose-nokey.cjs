/* Regression: ISSUE-002 — 无 Key 时 AI 拆解不得提示「正在拆解」
   Found by /qa on 2026-12-23
   Report: .gstack/qa-reports/qa-report-127-0-0-1-2026-12-23.md
   运行：node scripts/checks/smoke-qa-aidecompose-nokey.cjs */
const L = require('./lib.cjs');

console.log('== QA 冒烟 · 无 Key 拆解 ==');

const node = { id: 'n1', text: '打磨销售方法论' };
const stubs = {
  state: { activeWorkflowId: 'wf1' },
  byId: (id) => (id === 'n1' ? node : null),
  getLLMKey: () => stubs.__key,
  weekPlanFeasibility: () => ({ projEst: 0, cap: 8, est: 0 }),
  buildAIDecomposeInput: (t) => t,
  fmtHours: (n) => String(n),
  showToast: (msg) => { stubs.__toasts.push(msg); return { remove() { stubs.__removed++; } }; },
  callLLM: async () => { stubs.__llm++; return null; },
  lastLLMError: () => stubs.__err,
  AI_DECOMPOSE_SYSTEM: 'sys',
  showDecomposeGuide: (n, reason) => { stubs.__guides.push({ id: n && n.id, reason }); },
  insertAITasks: () => true,
  __key: '',
  __toasts: [],
  __guides: [],
  __llm: 0,
  __removed: 0,
  __err: '',
};

(async () => {
  const ctx = L.buildCtx(['aiDecompose'], stubs);
  await ctx.aiDecompose('n1');
  stubs.__llm === 0 ? L.ok('无 Key 不调用模型') : L.bad('无 Key 仍请求', String(stubs.__llm));
  stubs.__toasts.length === 0 ? L.ok('无 Key 不出现加载 toast') : L.bad('无 Key toast', JSON.stringify(stubs.__toasts));
  stubs.__guides.length === 1 && stubs.__guides[0].reason === '未配置 API Key'
    ? L.ok('无 Key 打开降级引导')
    : L.bad('引导', JSON.stringify(stubs.__guides));

  stubs.__key = 'sk-test';
  stubs.__toasts = [];
  stubs.__guides = [];
  stubs.__llm = 0;
  stubs.__err = '未配置 API Key';
  await ctx.aiDecompose('n1');
  stubs.__llm === 1 ? L.ok('有 Key 会请求模型') : L.bad('有 Key 未请求', String(stubs.__llm));
  stubs.__toasts.some((m) => String(m).includes('正在拆解'))
    ? L.ok('有 Key 才提示正在拆解')
    : L.bad('有 Key toast', JSON.stringify(stubs.__toasts));
  stubs.__removed === 1 ? L.ok('请求结束后撤掉加载 toast') : L.bad('未撤 toast', String(stubs.__removed));

  process.exit(L.summary('smoke-qa-aidecompose-nokey') ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
