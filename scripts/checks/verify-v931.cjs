/* v9.31：QA 六项 — 手机今日标题、MIT 空文案、空捕捉提示、周计划不占首屏、favicon、侧栏标题
   运行：node scripts/checks/verify-v931.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const ui = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const mobileCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/mobile.css'), 'utf8');
const layoutCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/layout.css'), 'utf8');

console.log('== v9.31 QA 六项 ==');

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 9.31 ? L.ok : L.bad)('版本 ≥ 9.31', '当前 ' + curV);

L.assertContains('favicon 链接', 'rel="icon"', html);
L.assertContains('手机今日行折行', '#todaySlots .today-row { flex-wrap: wrap; }', mobileCss);
L.assertContains('手机标题用可折行文本框', 'textarea class="today-txt-in"', ui);
L.assertContains('手机标题文本框折行', 'textarea.today-txt-in', mobileCss);
L.assertFnContains('弹层空捕捉提示', 'openQuickCaptureModal', "showToast('先写一句话')", ui);
L.assertFnContains('收件箱空捕捉提示', 'renderInboxCapture', "showToast('先写一句话')", ui);
L.assertContains('有清单但无 MIT 时说明习惯', '习惯和循环不计入 MIT', ui);
L.assertContains('真空清单仍提示解析', '还没有 MIT——先解析目标或载入示例。', ui);
L.assertFnNotContains('周一不再自动展开周计划', 'tickRitualAlarms', 'openWeekPlan()', ui);
L.assertFnContains('周一提醒选本周重点', 'tickRitualAlarms', '本周重点还没定', ui);
L.assertContains('侧栏标题占满卡片宽', 'flex:1 0 100%;order:1', layoutCss);
L.assertContains('回顾说明拆行', '含执行记录<br>同任务同日去重', ui);

process.exit(L.summary('verify-v931') ? 1 : 0);
