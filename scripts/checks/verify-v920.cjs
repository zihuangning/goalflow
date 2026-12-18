/* v9.20：layoutMode API + 今日模板拆分（peachDesk / peachMobile / legacy）
   运行：node scripts/checks/verify-v920.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');

console.log('== v9.20 layoutMode + 今日模板 ==');

L.assertContains('断点常量', 'GF_LAYOUT_BP', uiJs);
L.assertFnContains('layoutMode 暴露 mobile', 'layoutMode', 'mobile', uiJs);
L.assertFnContains('layoutMode peachDesk', 'layoutMode', 'peachDesk', uiJs);
L.assertFnContains('layoutMode peachMobile', 'layoutMode', 'peachMobile', uiJs);
L.assertFnContains('layoutMode legacyToday', 'layoutMode', 'legacyToday', uiJs);
L.assertFnContains('isMobileLayout 仍含 900 字面量', 'isMobileLayout', 'max-width: 900px', uiJs);
L.assertFnContains('isPeachMobile 仍含 900 字面量', 'isPeachMobile', 'max-width: 900px', uiJs);

L.assertFnContains('壳模板 peachDesk', 'todayExecShellHtml', 'peach-section--exec', uiJs);
L.assertFnContains('壳模板 peachMobile', 'todayExecShellHtml', 'peach-exec-tools', uiJs);
L.assertFnContains('壳模板 LEGACY 标注', 'todayExecShellHtml', 'LEGACY', uiJs);
L.assertFnContains('legacy MIT pin', 'todayLegacyMitPinHtml', 'today-mit-pin', uiJs);
L.assertFnContains('slots 编排入口', 'buildTodaySlotsMarkup', 'todayExecShellHtml', uiJs);
L.assertFnContains('renderToday 调编排', 'renderTodayPanel', 'buildTodaySlotsMarkup', uiJs);

L.assertFnContains('aside 模型一次计算', 'buildPeachAsideModel', 'energySlimHtml', uiJs);
L.assertFnContains('mobile stream 填充', 'fillTodayMobileStream', 'peach-m-card--day', uiJs);
L.assertFnContains('aside 调模型', 'renderTodayAside', 'buildPeachAsideModel', uiJs);
L.assertFnContains('aside 调 mobile 填充', 'renderTodayAside', 'fillTodayMobileStream', uiJs);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 9.20 ? L.ok : L.bad)('版本 ≥ 9.20', '当前 ' + curV);

process.exit(L.summary('verify-v920') ? 1 : 0);
