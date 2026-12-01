/* v8.37：暖桃 X 壳（peach 三栏 + 今日侧栏时间流）
   运行：node scripts/checks/verify-v837.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const tokensJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-tokens.js'), 'utf8');
const layoutCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/layout.css'), 'utf8');
const tokensCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/tokens.css'), 'utf8');

console.log('== v8.37 核查 ==');

L.assertContains('index #todayAside', 'id="todayAside"', html);
L.assertContains('index #todayMobileStream', 'id="todayMobileStream"', html);
L.assertContains('index peach-topbar', 'peach-topbar', html);
L.assertContains('peach 默认主题', "dataset.theme = 'peach'", html);

L.assertContains('tokens.css peach theme', "[data-theme='peach']", tokensCss);
L.assertContains('gf-tokens THEMES.peach', 'peach:', tokensJs);

L.assertContains('layout peach-body grid', 'peach-body', layoutCss);
L.assertContains('layout hide rail peach', "[data-theme='peach'] .rail", layoutCss);
L.assertContains('layout peach timeline', 'peach-timeline', layoutCss);

L.assertFnContains('renderTodayAside', 'renderTodayAside', 'todayAsideEnergy');
L.assertFnContains('renderTodayTimelineStreamHtml', 'renderTodayTimelineStreamHtml', 'peach-t-item');
L.assertFnContains('renderTodayPanel 调 aside', 'renderTodayPanel', 'renderTodayAside');
L.assertContains('mountPeachShellChrome', 'mountPeachShellChrome', uiJs);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(+String(curV) >= 8.37 ? L.ok : L.bad)('版本 ≥ 8.37', '当前 ' + curV);

process.exit(L.summary('verify-v837') ? 1 : 0);