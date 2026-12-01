/* v8.49：今日汇总 + 仅小满主题 + toast 关闭
   运行：node scripts/checks/verify-v849.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const modelJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');
const tokensJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-tokens.js'), 'utf8');
const appJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/app.js'), 'utf8');
const featCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/features.css'), 'utf8');

console.log('== v8.49 今日汇总 ==');
L.assertContains('汇总入口', 'id="sideTodayHub"', html);
L.assertContains('汇总弹层', 'id="todayHubModal"', html);
// v8.51+: 汇总改为内联 #todayHubPanel；openTodayScheduleHub → setTodaySubview('hub')
L.assertFnContains('openTodayScheduleHub 切 hub', 'openTodayScheduleHub', "setTodaySubview('hub')", uiJs);
L.assertFnContains('汇总块渲染', 'renderTodayHubPanel', 'todayHubWfBlockHtml', uiJs);
L.assertContains('点项目过滤（汇总改入口）', 'toggleTodayWfFilter', uiJs);
L.assertContains('内联汇总面板', 'id="todayHubPanel"', html);
L.assertContains('侧栏绑定', 'sideTodayHub', appJs);

console.log('\n== v8.49 仅小满 ==');
L.assertContains('DEFAULT peach', "DEFAULT_THEME = 'peach'", tokensJs);
(!/\blinear:\s*\{/.test(tokensJs) ? L.ok : L.bad)('tokens 无 linear THEMES', '仍含 linear 块');
(!html.includes('value="linear"') ? L.ok : L.bad)('index 无 linear 选项', '仍含 linear');
L.assertContains('内联 peach', "dataset.theme = 'peach'", html);

console.log('\n== v8.49 toast 关闭 ==');
L.assertFnContains('toast close', 'showToast', 'toast-close', modelJs);
L.assertContains('toast-close 样式', 'button.toast-close', featCss);
L.assertFnContains('到点提醒 duration', 'showTodayAlarm', 'showToast(message, dur)', uiJs);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 8.49 ? L.ok : L.bad)('版本 ≥ 8.49', '当前 ' + curV);

process.exit(L.summary('verify-v849') ? 1 : 0);