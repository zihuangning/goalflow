/* v8.65：顶栏全项目汇总 · 容量保存 · 侧栏全天轴 · MIT 突出 · 规划切项目
   运行：node scripts/checks/verify-v865.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const layoutCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/layout.css'), 'utf8');

console.log('== v8.65 今日汇总/时间流/规划 ==');
L.assertContains('顶栏全叶汇总', 'allWorkflowsLeafProgress', uiJs);
L.assertContains('顶栏不用单项目条', 'peach-top-leaf', uiJs);
L.assertNotContains('顶栏单项目块', 'peach-top-wf-name', uiJs);
L.assertContains('清空时段归零', 'wd.length ? winsTotalHours(wd) : 0', uiJs);
L.assertNotContains('无全天轴', 'renderPeachDayTimelineRailHtml', uiJs);
L.assertContains('时间流列表', 'peach-timeline">${streamInner}', uiJs);
L.assertFnContains('MIT 标签', 'renderTodayTimelineStreamHtml', 'peach-t-mit-tag', uiJs);
L.assertContains('规划视图切项目', "view === 'plan' || view === 'ai'", uiJs);
L.assertContains('中部跟 activeWorkflow', 'state.activeWorkflowId', uiJs);
L.assertContains('MIT 列表样式', '.peach-t-item.mit{', layoutCss);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 8.65 ? L.ok : L.bad)('版本 ≥ 8.65', '当前 ' + curV);

process.exit(L.summary('verify-v865') ? 1 : 0);