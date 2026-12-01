/* v8.35：收敛冗余入口
   - 侧栏四视图删除（rail/mtab 唯一）
   - 顶栏⋯ 去掉回顾/设置（侧栏权威）
   - 规划页去备份 JSON / 去 AI CTA；AI 去 aiOpenPlan（子导航够）
   - 闹钟菜单去晨晚周历史（侧栏权威），只留通知
   - 去掉 progressChipFoot（脉搏已含进度）
   运行：node scripts/checks/verify-v835.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
/* ROOT 供 v8.51 后备份入口断言 */

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const appJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/app.js'), 'utf8');
const mobCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/mobile.css'), 'utf8');

console.log('== v8.35 核查 ==');

// 侧栏无四视图
L.assertNotContains('侧栏无视图组标题', 'class="slabel d-only">视图', html);
L.assertNotContains('侧栏无 data-nav today', 'class="si on d-only" data-nav="today"', html);
L.assertContains('rail 仍有今日', 'class="ric on" data-nav="today"', html);
L.assertContains('mtab 仍有今日', 'mtab-btn on" data-nav="today"', html);

// 顶栏去回顾/设置
L.assertNotContains('顶栏无 btnWeekReview', 'id="btnWeekReview"', html);
L.assertNotContains('顶栏无 btnSettings', 'id="btnSettings"', html);
L.assertContains('侧栏周回顾权威', 'id="sideWeekReview"', html);
L.assertContains('侧栏设置权威', 'id="sideSettings"', html);
L.assertContains('横幅仍可开回顾', 'id="btnReviewBanner"', html);

// 规划/AI 交叉 CTA
L.assertNotContains('规划无备份 JSON2', 'id="btnExportJson2"', html);
L.assertNotContains('规划无去 AI 按钮', "switchView('ai')\">🤖", html);
L.assertNotContains('AI 无 aiOpenPlan', 'id="aiOpenPlan"', html);
L.assertContains('AI 子导航仍在', 'data-ai-plan="plan"', html);
// v8.51：备份迁入基础设置（顶栏不再放导出 JSON）
L.assertContains('备份在设置内', 'setExportJson', fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8'));

// 闹钟菜单瘦身
L.assertFnContains('闹钟菜单无晨计划项', 'renderTodayAlarmBar', 'btnRitualTimes');
L.assertFnNotContains('闹钟菜单无晨计划按钮', 'renderTodayAlarmBar', 'btnMorningRitual');
L.assertFnNotContains('闹钟菜单无晚总结', 'renderTodayAlarmBar', 'btnEveningRitual');
L.assertFnNotContains('闹钟菜单无周回顾条', 'renderTodayAlarmBar', 'btnWeekReviewBar');
L.assertFnNotContains('闹钟菜单无历史', 'renderTodayAlarmBar', 'btnHistory');
L.assertFnContains('通知菜单文案', 'renderTodayAlarmBar', '通知 ▾');

// 进度脚条移除
L.assertNotContains('无 progressChipFoot', 'id="progressChipFoot"', html);
L.assertFnNotContains('renderProgress 不再写 foot', 'renderProgress', 'progressChipFoot');
L.assertContains('脉搏仍在', 'id="todayPulse"', html);
(/\.today-pulse--head|\.today-pulse--foot/.test(mobCss) ? L.ok : L.bad)('today-pulse head/foot 样式', '');

// 绑定卫生
L.assertNotContains('app 不再绑 btnWeekReview', "getElementById('btnWeekReview')", appJs);
L.assertNotContains('app 不再绑 btnExportJson2', 'btnExportJson2', appJs);
L.assertContains('bindRit sideSettings', "bindRit('sideSettings'", appJs);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(String(curV) === '8.35' || +curV >= 8.35 ? L.ok : L.bad)('版本 ≥ 8.35', '当前 ' + curV);

process.exit(L.summary('verify-v835') ? 1 : 0);
