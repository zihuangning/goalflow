/* v8.51：汇总内联 + 顶部一行进度/心情
   运行：node scripts/checks/verify-v851.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const layoutCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/layout.css'), 'utf8');

console.log('== v8.51 今日汇总内联 ==');
L.assertContains('内联面板', 'id="todayHubPanel"', html);
L.assertFnContains('setTodaySubview', 'setTodaySubview', 'renderTodayHubPanel', uiJs);
L.assertFnContains('openHub 内联', 'openTodayScheduleHub', 'setTodaySubview', uiJs);
L.assertContains('hub 模式 CSS', 'today-sub-hub', layoutCss);

console.log('\n== v8.51 顶部一行 ==');
L.assertContains('peachTodayHead', 'id="peachTodayHead"', html);
L.assertFnContains('进度主行', 'peachProgressBlockHtml', 'pth-line--main', uiJs);
L.assertFnContains('head 调项目进度', 'renderPeachTodayHead', 'peachProjectProgressHtml', uiJs);
L.assertFnContains('桃隐藏顶栏叶%', 'renderProgress', 'isPeachTheme', uiJs);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 8.51 ? L.ok : L.bad)('版本 ≥ 8.51', '当前 ' + curV);

process.exit(L.summary('verify-v851') ? 1 : 0);