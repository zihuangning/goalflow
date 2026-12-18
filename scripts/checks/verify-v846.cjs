/* v8.46：模板强制同步名 / 捕捉后露出收件箱 / 进度条→完成未完成叶子
   运行：node scripts/checks/verify-v846.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const modelJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');
const featCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/features.css'), 'utf8');

console.log('== v8.46 核查 ==');

L.assertFnContains('模板切换强制写名称', 'openWorkflowMetaModal', "setForce('#wfmName'");
L.assertContains('has-inbox-pend CSS 例外', 'has-inbox-pend #zoneAttention', featCss);
L.assertFnContains('待澄清强制展开关注区', 'updateTodayZones', 'has-inbox-pend');
L.assertFnContains('捕捉后揭示收件箱', 'revealInboxClarify', 'inboxPanel');
L.assertFnContains('快速捕捉弹层走揭示', 'openQuickCaptureModal', 'revealInboxClarify()');
L.assertContains('peach 关注卡含收件箱', 'data-peach-inbox', uiJs);
L.assertFnContains('总览含未完成叶子', 'openProjectOverview', 'poLeafOpen');
L.assertFnContains('总览含已完成叶子', 'openProjectOverview', 'poLeafDone');
L.assertFnNotContains('进度条不再打开总览', 'renderPeachWorkflowBar', 'data-peach-po', uiJs);
L.assertFnContains('仅叶子清单打开总览', 'renderPeachWorkflowBar', 'data-peach-plan', uiJs);
L.assertContains('经典进度条可点总览', 'data-po="${w.id}"', uiJs);
L.assertContains('叶子列表样式', '.po-leaf-list', featCss);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 8.46 ? L.ok : L.bad)('版本 ≥ 8.46', '当前 ' + curV);

process.exit(L.summary('verify-v846') ? 1 : 0);
