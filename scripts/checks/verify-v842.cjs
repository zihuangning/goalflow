/* v8.42 桌面 peach：项目编辑、MIT 突出、链路去重影、今日铺满、脉搏置顶
   运行：node scripts/checks/verify-v842.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const layoutCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/layout.css'), 'utf8');
const featCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/features.css'), 'utf8');

console.log('== v8.42 核查 ==');

L.assertFnContains('peach 项目编辑钮', 'renderPeachWorkflowBar', 'data-peach-edit');
L.assertFnContains('peach 编辑打开设置', 'renderPeachWorkflowBar', "openWorkflowMetaModal('edit'");
L.assertContains('peach-proj-edit 样式', '.peach-proj-edit', layoutCss);
L.assertContains('MIT 左色条', '.peach-hero::before', layoutCss);
L.assertContains('今日铺满中栏', 'max-width:none', layoutCss);
L.assertContains('链路 chain-on 去 inset 重影', 'box-shadow:none !important', layoutCss);
L.assertContains('链路 dim 不用整体 opacity', '.today-row--peach.chain-dim', layoutCss);
L.assertContains('脉搏 head 类', 'today-pulse--head', html);
L.assertContains('脉搏 head 样式', '.today-pulse--head', featCss);

{
  const todaySec = html.slice(html.indexOf('id="view-today"'), html.indexOf('id="view-plan"'));
  const pulseAt = todaySec.indexOf('id="todayPulse"');
  const panelAt = todaySec.indexOf('id="todayPanel"');
  (pulseAt >= 0 && panelAt > pulseAt ? L.ok : L.bad)('脉搏在执行区之前', 'pulse@' + pulseAt + ' panel@' + panelAt);
}

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 8.42 ? L.ok : L.bad)('版本 ≥ 8.42', '当前 ' + curV);

process.exit(L.summary('verify-v842') ? 1 : 0);
