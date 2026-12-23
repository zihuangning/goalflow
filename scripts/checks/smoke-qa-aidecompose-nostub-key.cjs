/* Regression: ISSUE-002 — aiDecompose 在桩未注入 getLLMKey 时不得 ReferenceError
   Found by /qa on 2026-12-23
   Report: .gstack/qa-reports/qa-report-127-0-0-1-2026-12-23.md
   运行：node scripts/checks/smoke-qa-aidecompose-nostub-key.cjs */
const L = require('./lib.cjs');

console.log('== QA 冒烟 · 无 getLLMKey 桩仍可拆解 ==');

const node = { id: 'n1', text: '打磨销售方法论' };
const stubs = {
  state: { activeWorkflowId: 'wf1' },
  byId: (id) => (id === 'n1' ? node : null),
  weekPlanFeasibility: () => ({ projEst: 0, cap: 8, est: 0 }),
  buildAIDecomposeInput: (t) => t,
  fmtHours: (n) => String(n),
  showToast: (msg) => { stubs.__toasts.push(msg); return { remove() { stubs.__removed++; } }; },
  callLLM: async () => { stubs.__llm++; return '{"tasks":[{"text":"列意向清单"}]}'; },
  lastLLMError: () => '',
  AI_DECOMPOSE_SYSTEM: 'sys',
  showDecomposeGuide: (n, reason) => { stubs.__guides.push({ id: n && n.id, reason }); },
  insertAITasks: () => { stubs.__inserts++; return true; },
  __toasts: [],
  __guides: [],
  __llm: 0,
  __removed: 0,
  __inserts: 0,
};

(async () => {
  let threw = '';
  try {
    const ctx = L.buildCtx(['aiDecompose'], stubs);
    await ctx.aiDecompose('n1');
  } catch (e) {
    threw = String(e && e.message || e);
  }
  threw === '' ? L.ok('未注入 getLLMKey 不抛错') : L.bad('未注入 getLLMKey 抛错', threw);
  stubs.__llm === 1 ? L.ok('缺桩时仍走模型请求') : L.bad('缺桩未请求', String(stubs.__llm));
  stubs.__toasts.some((m) => String(m).includes('正在拆解'))
    ? L.ok('缺桩时仍可出现加载 toast')
    : L.bad('缺桩 toast', JSON.stringify(stubs.__toasts));
  stubs.__inserts === 1 ? L.ok('缺桩时成功结果仍写入') : L.bad('缺桩未写入', String(stubs.__inserts));
  stubs.__guides.length === 0 ? L.ok('缺桩成功路径不打开降级引导') : L.bad('误开引导', JSON.stringify(stubs.__guides));

  process.exit(L.summary('smoke-qa-aidecompose-nostub-key') ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
