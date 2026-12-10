/* v8.60：UX 旅程收口（引导 / 今日条 / 汇总口诀 / 规划分岔 / 首周备份）
   运行：node scripts/checks/verify-v860.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const modelJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const appJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/app.js'), 'utf8');

console.log('== v8.60 结构 ==');
L.assertContains('今日旅程条', 'todayJourneyBar', html);
L.assertContains('规划分岔', 'planJourneyHint', html);

console.log('\n== v8.60 新手引导文案 ==');
L.assertContains('侧栏每日节奏', '侧栏「每日节奏」', modelJs);
L.assertContains('导出备份', '导出备份', modelJs);
L.assertContains('换目标 CTA', 'renderTodayJourneyBar', uiJs);
L.assertContains('移动历史', 'journeyHist', uiJs);
L.assertContains('汇总口诀', 'thub-scope-mnemonic', uiJs);
L.assertContains('规划分岔渲染', 'renderPlanJourneyHint', uiJs);
L.assertContains('首周 demo 标记', 'startedWithDemo', appJs);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 8.6 ? L.ok : L.bad)('版本 ≥ 8.60', '当前 ' + curV);

process.exit(L.summary('verify-v860') ? 1 : 0);