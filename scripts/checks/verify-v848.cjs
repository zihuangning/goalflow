/* v8.48：弹窗脚栏靠右 + 今日项目顺序排期（并行会话合并）
   运行：node scripts/checks/verify-v848.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const featCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/features.css'), 'utf8');
const workflowJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-workflow.js'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const appJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/app.js'), 'utf8');
const rule = fs.readFileSync(path.join(L.ROOT, '.cursor/rules/10-frontend.mdc'), 'utf8');
const design = fs.readFileSync(path.join(L.ROOT, 'docs/DESIGN-SYSTEM.md'), 'utf8');

console.log('== v8.48 弹窗脚栏 ==');
L.assertContains('modal-foot justify flex-end', 'justify-content: flex-end', featCss);
L.assertFnContains('modalFootHtml 排序', 'modalFootHtml', 'footRank');
L.assertContains('前端规则写明靠右', '脚栏按钮强制靠右', rule);
L.assertContains('设计系统写明靠右', '脚栏强制靠右', design);
const m = uiJs.match(/<div class="modal-foot">([\s\S]*?)<\/div>\s*\$\{assembledHtml/);
const smartFoot = m ? m[1] : '';
L.assertContains('SMART 手写脚栏存在', 'id="mApply"', smartFoot);
const cancelPos = smartFoot.indexOf('id="mCancel"');
const applyPos = smartFoot.indexOf('id="mApply"');
(cancelPos >= 0 && applyPos > cancelPos ? L.ok : L.bad)('SMART 脚栏：关闭在采用之前', `cancel=${cancelPos} apply=${applyPos}`);

console.log('\n== v8.48 今日排期顺序 ==');
L.assertFnContains('今日顺序 prefs', 'syncTodayWfOrder', 'todayWfOrder', workflowJs);
L.assertFnContains('汇总按顺序', 'workflowsOrderedForToday', 'syncTodayWfOrder', workflowJs);
L.assertFnContains('逾期补做名额', 'allowOverdueMakeupForWorkflow', 'workflowTodayRank', workflowJs);
L.assertFnContains('汇总池用顺序', 'todayAggregatedPool', 'workflowsOrderedForToday');
L.assertFnContains('顺排按项目顺位', 'todayScheduleDraft', 'ranks.get(a.wfId)');
L.assertFnContains('预览和提交使用同一份规则', 'packTodayExecSchedule', 'todayScheduleDraft(opts)');
L.assertContains('测试导出排期 API', 'allowOverdueMakeupForWorkflow', appJs);
L.assertFnContains('桃主题点项过滤', 'renderPeachWorkflowBar', 'toggleTodayWfFilter', uiJs);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 8.48 ? L.ok : L.bad)('版本 ≥ 8.48', '当前 ' + curV);

process.exit(L.summary('verify-v848') ? 1 : 0);
