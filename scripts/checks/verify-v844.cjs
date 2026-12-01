/* v8.44 移动：闪电捕捉弹层 / 洞察头收紧 / PNG 不压图 / 晚总结后今日不空
   运行：node scripts/checks/verify-v844.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const featCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/features.css'), 'utf8');
const mobileCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/mobile.css'), 'utf8');

console.log('== v8.44 核查 ==');

L.assertFnContains('快速捕捉弹层', 'openQuickCaptureModal', 'qcInput');
L.assertFnContains('quickCapture 走弹层', 'quickCapture', 'openQuickCaptureModal');
L.assertFnContains('晚总结收工检测', 'eveningWrappedToday', 'eveningDispo');
L.assertFnContains('完成记录进时间流', 'todayDoneStreamHtml', 'executionLog');
// v8.47+: 继续 = 明日空闲 planDate（tmr + 'T' + hm），不再裸写 dateKey(addDays…)
L.assertContains('晚总结继续→明日 planDate', "n.planDate = tmr + 'T' + (hm || '00:00')", uiJs);
L.assertContains('晚总结继续算明日 key', 'dateKey(addDays(today0(), 1))', uiJs);
L.assertFnContains('peach 收工态文案', 'renderTodayAside', '今夜已收工');
L.assertContains('导出工具条', 'canvas-toolbar', html);
L.assertContains('btnExport 存在', 'id="btnExport"', html);

const wrapIdx = html.indexOf('id="canvasWrap"');
const exportIdx = html.indexOf('id="btnExport"');
(exportIdx >= 0 && wrapIdx >= 0 && exportIdx < wrapIdx ? L.ok : L.bad)(
  'btnExport 在 canvasWrap 之前（不叠在图上）',
  'export@' + exportIdx + ' wrap@' + wrapIdx
);

L.assertContains('ex-btn 非 absolute 叠层', 'position: static', featCss);
L.assertContains('洞察藏副文案', '#view-insights .canvas-head .sub', mobileCss);
L.assertContains('洞察藏节奏条', '#view-insights #rhythm', mobileCss);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 8.44 ? L.ok : L.bad)('版本 ≥ 8.44', '当前 ' + curV);

process.exit(L.summary('verify-v844') ? 1 : 0);
