/* v8.76：汇总 MIT · 时间流按时间 · 空闲时段 · 叶子清单
   运行：node scripts/checks/verify-v876.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const layoutCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/layout.css'), 'utf8');

console.log('== v8.76 今日汇总/MIT/设置/侧栏 ==');
L.assertFnContains('汇总 MIT', 'renderTodayHubPanel', 'thub-mit', uiJs);
L.assertFnContains('汇总 MIT 块', 'renderTodayHubPanel', 'peachMitInlineHtml', uiJs);
L.assertFnContains('时间流遵守真实时序', 'todayTimelineStreamEntries', 'todayMergedScheduleEntries', uiJs);
L.assertFnNotContains('时间流不靠清单置顶', 'todayTimelineStreamEntries', 'isTodayListPinned', uiJs);
L.assertFnContains('设置读存 wins 数组', 'openSettingsModal', 'globalWorkdayWins', uiJs);
L.assertFnNotContains('空闲保存不拦全表单', 'openSettingsModal', 'bad = true', uiJs);
L.assertContains('叶子清单', '叶子清单', uiJs);
L.assertFnContains('叶子清单入口', 'renderPeachWorkflowBar', 'openProjectOverview', uiJs);
L.assertContains('汇总 MIT 样式', 'thub-mit', layoutCss);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 8.77 ? L.ok : L.bad)('版本 ≥ 8.77', '当前 ' + curV);

process.exit(L.summary('verify-v876') ? 1 : 0);