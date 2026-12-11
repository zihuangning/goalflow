const L = require('../../checks/lib.cjs');

(async () => {
  const notices = [];
  let confirms = 0, saves = 0, renders = 0, alerts = 0, systemNotices = 0;
  let onConfirm = () => { target.parentId = 'a'; }, saveOk = true;
  const drag = { id: 'a', text: '父节点' }, target = { id: 'b', text: '子节点', parentId: 'a' };
  const state = { activeWorkflowId: 'one', nodes: [drag, target] };
  function notify() { systemNotices++; }
  notify.permission = 'denied';
  notify.requestPermission = async () => { throw Error('系统请求失败'); };
  const feasibility = { projOver: true, projEst: 300, projCap: 180 };
  const banners = [], topbar = { parentNode: { insertBefore: banner => banners.push(banner) } };
  const ctx = L.buildCtx(['reparentNode', 'requestAlarmPermission', 'warnIfOverCapacity', 'showTodayAlarm'], {
    state, byId: id => state.nodes.find(n => n.id === id),
    Notification: notify, weekPlanFeasibility: () => feasibility, capacitySettings: () => ({}), globalCapacityHours: () => ({}),
    fmtHours: n => n / 60, esc: s => s, remindersOn: () => true,
    document: { querySelector: () => topbar, createElement: () => ({ querySelector: () => ({}) }) },
    setTimeout: () => {},
    confirmModal: async () => { confirms++; onConfirm(); return true; },
    save: () => { saves++; return saveOk; }, afterChange: () => { renders++; },
    alert: () => { alerts++; }, showToast: msg => notices.push(msg),
  });
  await ctx.reparentNode('a', 'b');
  (notices.some(s => s.includes('子树')) && !confirms && !drag.parentId ? L.ok : L.bad)('禁止成环时在页内提示');
  target.parentId = null;
  await ctx.reparentNode('a', 'b');
  (!drag.parentId && confirms === 1 && !saves ? L.ok : L.bad)('确认等待期间树关系变化时重新检查防环');
  target.parentId = null;
  target.scale = 'week';
  onConfirm = () => {};
  saveOk = false;
  await ctx.reparentNode('a', 'b');
  (!drag.parentId && !drag.scale && saves === 1 && !renders ? L.ok : L.bad)('移动落盘失败时恢复层级和尺度，不渲染为成功');
  saveOk = true;
  await ctx.reparentNode('a', 'b');
  (drag.parentId === 'b' && drag.scale === 'week' && saves === 2 && renders === 1 ? L.ok : L.bad)('合法拖拽仍能保存并刷新');
  (await ctx.requestAlarmPermission() === false && notices.some(s => s.includes('被拒绝')) ? L.ok : L.bad)('拒绝通知权限时仍有页内反馈');
  notify.permission = 'default';
  let permissionResult;
  try { permissionResult = await ctx.requestAlarmPermission(); } catch { permissionResult = 'rejected'; }
  (permissionResult === false && notices.some(s => /请求.*失败/.test(s)) ? L.ok : L.bad)('通知授权调用失败不留下未处理的拒绝');
  notify.permission = 'granted';
  (ctx.warnIfOverCapacity() && banners.some(b => /本项目.*超支 2 小时/.test(b.innerHTML)) ? L.ok : L.bad)('本项目超支用页内告警并显示超额');
  Object.assign(feasibility, { projOver: false, over: true, global: true, est: 600, cap: 300 });
  (ctx.warnIfOverCapacity() && banners.some(b => /全局.*超支 5 小时/.test(b.innerHTML)) && !alerts && !systemNotices
    ? L.ok : L.bad)('全局超支用页内告警，不调用原生 alert 或桌面通知');
  ctx.showTodayAlarm('到点提醒');
  (systemNotices === 1 ? L.ok : L.bad)('到点提醒仍可发送已授权的桌面通知');

  const aiState = { activeWorkflowId: 'one', nodes: [{ id: 'n1', text: '目标' }] };
  let todayStart = true;
  const decompose = L.buildCtx(['aiDecompose', 'validAITaskBatch', 'insertAITasks', 'warnIfOverCapacity'], {
    state: aiState, byId: id => aiState.nodes.find(n => n.id === id),
    weekPlanFeasibility: () => feasibility, capacitySettings: () => ({}), globalCapacityHours: () => ({}),
    fmtHours: n => n / 60, AI_DECOMPOSE_SYSTEM: '', buildAIDecomposeInput: text => text,
    aiDeadlineAnchor: () => new Date(), newNode: fields => ({ daysLeft: null, ...fields }),
    clamp: n => n, parseAIStart: t => t, applySuggestions: () => {}, setNodeDeadline: () => {},
    backfillAISchedule: nodes => { if (todayStart) nodes.forEach(n => { n.time = '09:00'; }); },
    stampNodeTimeDk: n => { n.timeDk = '2026-12-10'; }, save: () => true, afterChange: () => {},
    callLLM: async () => '{"tasks":[{"text":"分支","children":[{"text":"叶子"}]}]}',
    showToast: msg => { notices.push(msg); return { remove() {} }; },
    showTodayAlarm: msg => notices.push(msg), console,
  });
  feasibility.over = false;
  notices.length = 0;
  await decompose.aiDecompose('n1');
  (notices.filter(s => /已生成/.test(s)).length === 1 && /1 个叶子任务已排到今天/.test(notices.at(-1))
    ? L.ok : L.bad)('AI 拆解仅发一条成功提示，今日排期只算叶子');
  todayStart = false;
  notices.length = 0;
  await decompose.aiDecompose('n1');
  (notices.filter(s => /已生成/.test(s)).length === 1 && !notices.at(-1).includes('今天')
    ? L.ok : L.bad)('AI 没有排到今天的任务时仍会提示已生成');
  feasibility.over = true;
  notices.length = 0;
  await decompose.aiDecompose('n1');
  (/超支/.test(notices.at(-1)) && !notices.some(s => /✅/.test(s))
    ? L.ok : L.bad)('AI 超支的页内警告不会被成功提示覆盖');

  let expire, cleared = 0, signal, stall = true, status = 200, readErrorBody = false;
  const ai = L.buildCtx(['callLLM', 'lastLLMError'], {
    _llmLastError: '', getLLMKey: () => 'test-only', getLLMBaseUrl: () => '', resolveLLMChatUrl: () => 'https://api.deepseek.com/chat/completions', getLLMModel: () => 'deepseek-flash', AbortController,
    setTimeout: fn => { expire = fn; return 1; }, clearTimeout: () => { cleared++; },
    fetch: async (_url, init) => {
      signal = init.signal;
      if (status === 429) return { ok: false, status, json: async () => { readErrorBody = true; throw Error('非法 JSON'); } };
      if (!stall) return { ok: true, json: async () => ({ choices: [{ message: { content: '有效结果' } }] }) };
      if (!signal) throw Error('缺少取消信号');
      return { ok: true, json: () => new Promise((_, reject) => {
        signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
      }) };
    },
  });
  const hung = ai.callLLM('system', 'goal');
  await Promise.resolve();
  expire?.();
  (await hung === null && signal?.aborted && /超时/.test(ai.lastLLMError()) ? L.ok : L.bad)('AI 响应体挂起时也会取消并解释超时');
  stall = false;
  (await ai.callLLM('system', 'goal') === '有效结果' && !ai.lastLLMError() && cleared === 2 ? L.ok : L.bad)('正常请求可完成，超时和成功都清理计时器');
  status = 429;
  (await ai.callLLM('system', 'goal') === null && /限流.*429/.test(ai.lastLLMError()) && !readErrorBody && cleared === 3
    ? L.ok : L.bad)('已知 HTTP 错误无需等待响应体，仍保留具体原因');
  process.exitCode = L.summary('flow-webview-feedback') ? 1 : 0;
})().catch(err => { console.error(err); process.exitCode = 1; });
