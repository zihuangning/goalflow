/* v8.13 英雄卡去重 —— 常驻字符串核查。
   起因：英雄卡「★ 当下最重要」与今日行动 MIT pin 展示同一节点，执行栈 #2/#3 又与清单重复，用户反馈「两边重复怪怪的」。
   ① renderHero 整函数移除；index.html 移除 #hero（heroWrap 保留 pomoBar/metricsStrip）
   ② topId 裁定归一 syncTop（VIEW_GROUP.today 首位，替代原 renderHero 的副作用）
   ③ 番茄启动器承接：MIT pin 头部 #pomoLen 时长下拉（25/50/90）+ 行内 🍅 读下拉值（不再写死 25）
   ④ 📌 取消固定承接：topPin 命中时 MIT pin 头部出 btnUnpinTop（原英雄卡唯一取消入口）
   ⑤ 📊 得分分解承接：MIT pin 下 mit-score-fold 折叠（prog/mp/pace/sprint pills + 正负分明细）
   ⑥ 清单「② 次重要」：pickNextTopId 纯函数（排除 MIT/done/溢出，并列取先）+ todayRowHtml opts.nextTop 徽章高亮
   运行：node scripts/checks/verify-v813.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/features.css'), 'utf8');

console.log('== v8.13 核查 ==');

// ① 英雄卡移除
L.assertNotContains('renderHero 函数已移除', 'function renderHero()');
L.assertNotContains('英雄卡番茄按钮已移除', 'btnPomo25');
L.assertNotContains('英雄卡编辑表单已移除', 'heroEditForm');
L.assertNotContains('英雄卡执行栈已移除', 'hero-stack');
L.assertNotContains('index.html 无 #hero 元素', 'id="hero"', html);
L.assertContains('heroWrap 保留（pomoBar/metricsStrip 容器）', 'id="heroWrap"', html);
L.assertContains('番茄进度条保留', 'id="pomoBar"', html);
L.assertContains('度量条保留', 'id="metricsStrip"', html);
L.assertFnNotContains('startPomo 不再回渲英雄卡', 'startPomo', 'renderHero');
L.assertFnNotContains('finishPomo 不再回渲英雄卡', 'finishPomo', 'renderHero');

// ② topId 裁定归一
L.assertContains('VIEW_GROUP today 以 syncTop 开头', 'today: () => [syncTop, renderFocus');
L.assertFnContains('syncTop 仍用全局候选', 'syncTop', 'heroGlobalCandidates(schedulePool)');
L.assertFnContains('今日面板先用全局池裁定 MIT', 'renderTodayPanel', 'syncTop(poolFull)');

// ③ 番茄启动器承接
L.assertContains('MIT 区时长下拉', 'id="pomoLen"');
// v8.21: 默认番茄走 prefs.pomoMinutes，option 带条件 selected —— 锁文案片段
L.assertContains('90′ 深潜选项保留（v8.17 起带「深潜」中文）', '🌊 90′ 深潜');
L.assertContains('MIT 番茄 option value=90', 'option value="90"', L.APP_JS);
{
  const control = { value: '90' };
  const button = { dataset: { wf: 'other', pomo: 'n2' } };
  const root = {
    querySelector: sel => sel === '#pomoLen' ? control : null,
    querySelectorAll: sel => sel === '[data-pomo]' ? [button] : [],
  };
  let actual;
  const ctx = L.buildCtx(['bindTodayPanel', 'startTaskFocus'], {
    document: { getElementById: id => id === 'pomoLen' ? control : null, querySelector: root.querySelector },
    state: { activeWorkflowId: 'current', meta: { prefs: { pomoMinutes: 50 } } },
    startPomo: (minutes, opts) => { actual = [minutes, opts && opts.wfId, opts && opts.nodeId]; },
  });
  ctx.bindTodayPanel(root);
  if (button.onclick) button.onclick();
  (actual && actual[0] === 90 && actual[1] === 'other' && actual[2] === 'n2' ? L.ok : L.bad)(
    '行内 🍅 读下拉时长并传任务双键', `期望 [90,"other","n2"]，得到 ${JSON.stringify(actual)}`);
}
L.assertFnNotContains('行内 🍅 不再写死 25', 'bindTodayPanel', 'startPomo(25)');
L.assertContains('🍅 按钮提示时长来源', '时长取 MIT 区下拉');

// ④ 取消固定承接
L.assertContains('MIT 区取消固定按钮', 'id="btnUnpinTop"');
L.assertFnContains('btnUnpinTop 绑定在 renderTodayPanel', 'renderTodayPanel', '已取消固定，交回算法排序');

// ⑤ 得分分解承接
L.assertContains('MIT 得分折叠', 'mit-score-fold');
L.assertFnContains('得分分解复用 focusScoreParts', 'todayLegacyMitPinHtml', 'focusScoreParts(mitN)');
L.assertFnContains('冲刺 pill 迁移', 'todayLegacyMitPinHtml', 'pill-sprint');
L.assertFnContains('节奏 pill 迁移', 'todayLegacyMitPinHtml', 'paceStatus(mitN)');

// ⑥ ② 次重要高亮
L.assertFnContains('pickNextTopId 排除溢出', 'pickNextTopId', 'n._overflow');
L.assertFnContains('pickNextTopId 排除 MIT 自身', 'pickNextTopId', 'excludeId');
L.assertFnContains('pickNextTopId 按算法分取最高', 'pickNextTopId', 'focusScore(n)');
L.assertFnContains('todayRowHtml 支持 nextTop 选项', 'todayRowHtml', "opts.nextTop ? 'next-top'");
L.assertFnContains('todayRowHtml ② 徽章', 'todayRowHtml', 'next-top-badge');
L.assertFnContains('计算次重要时只排除池内的 MIT', 'renderTodayPanel', 'pickNextTopId(inPool, inPool.some(isMitEntry) ? mitId : null)');
L.assertFnContains('清单 MIT 匹配项目和节点双键', 'renderTodayPanel', 'ent.wfId === mitEntry.wfId && ent.node.id === mitId');
// v8.23: nextTop 经 opts 对象传入（兼 listPinned）
L.assertFnContains('renderTodayPanel 行传 nextTop', 'todayExecOrderedRowsHtml', 'opts.nextTop = true');

// ⑦ 样式 + 导出 + 版本
L.assertContains('next-top 行样式', '.today-row.next-top {', css);
L.assertContains('② 徽章样式', '.next-top-badge {', css);
L.assertContains('MIT 头行样式', '.mit-pin-head {', css);
L.assertContains('得分折叠样式', '.mit-score-fold {', css);
L.assertContains('时长下拉样式', '.mit-pomo-len {', css);
L.assertContains('取消固定样式', '.mit-unpin {', css);
L.assertContains('导出 pickNextTopId', 'pickNextTopId,');
// 滚动版本守卫：跟随 index.html 当前版本（v8.14 升版教训：写死 8.13 必红——与 verify-v810 同模式）
const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 4 && new Set([...html.matchAll(/\?v=([\d.]+)/g)].map(m => m[1])).size === 1 ? L.ok : L.bad)('index.html 版本号一致且 ≥4 处（' + curV + ' ×' + vCount + '）', '实际 ' + vCount);

process.exit(L.summary('verify-v813') ? 1 : 0);
