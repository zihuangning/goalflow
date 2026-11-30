/* v8.36：周计划/回顾准确性
   - computePeriodStats 跨 activeWorkflows
   - timeAuditBetween 日历窗；Q2/草稿同窗
   - wrSave rocksDoneSnapshot；历史优先快照
   - purgeNodeRefs wfId+nodeId；候选排除 habit/recur
   运行：node scripts/checks/verify-v836.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const appJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/app.js'), 'utf8');

console.log('== v8.36 核查 ==');

L.assertFnContains('跨流聚合 activeWorkflows', 'computePeriodStats', 'activeWorkflows().forEach');
L.assertFnContains('跨流标记', 'computePeriodStats', 'crossWorkflow: true');
L.assertFnContains('周期树内判定', 'isUnderTopInTree', 'x.id === n.id');

L.assertFnContains('timeAuditBetween 存在', 'timeAuditBetween', 'for (let t = t0; t < t1; t += 86400000)');
L.assertFnContains('timeAudit 委托 Between', 'timeAudit', 'timeAuditBetween(start, end)');
L.assertFnContains('autoWeekDraft 同窗审计', 'autoWeekDraft', 'timeAuditBetween(st.range.start, st.range.end)');
L.assertFnContains('openReview Q2 同窗', 'openReview', 'timeAuditBetween(st.range.start, st.range.end)');

L.assertFnContains('履约快照函数', 'rocksDoneSnapshot', 'nodeInWorkflow(r.wfId, r.nodeId)');
L.assertFnContains('快照或 live', 'rockDoneFromSnapOrLive', 'snapRow');
L.assertFnContains('wrSave 写快照', 'openReview', 'entry.rocksDoneSnapshot = rocksDoneSnapshot');
L.assertFnContains('wrSave 写回 weekPlans', 'openReview', 'plan.rocksDoneSnapshot = entry.rocksDoneSnapshot');
L.assertFnContains('historyWeekPlans 合并回顾快照', 'historyWeekPlans', 'rev.rocksDoneSnapshot');
L.assertFnContains('历史 tab 优先快照', 'historyTabBodyHtml', 'useSnap');

L.assertFnContains('purge 双键', 'purgeNodeRefs', 'r.wfId === wfId');
L.assertFnContains('候选排除 habit', 'weekPlanCandidates', "n.role === 'habit'");
L.assertFnContains('候选排除 recur', 'weekPlanCandidates', 'n.recur');

L.assertContains('导出 timeAuditBetween', 'timeAuditBetween', appJs);
L.assertContains('导出 rocksDoneSnapshot', 'rocksDoneSnapshot', appJs);
L.assertContains('导出 purgeNodeRefs', 'purgeNodeRefs', appJs);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(String(curV) === '8.36' || +curV >= 8.36 ? L.ok : L.bad)('版本 ≥ 8.36', '当前 ' + curV);

process.exit(L.summary('verify-v836') ? 1 : 0);
