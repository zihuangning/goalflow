/* v8.53：今日页双视口守卫（桌面 layout + 移动 mobile + JS 断口 900px）
   运行：node scripts/checks/verify-v853.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const layoutCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/layout.css'), 'utf8');
const mobileCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/mobile.css'), 'utf8');

console.log('== v8.53 断点口径一致 ==');
L.assertFnContains('isPeachMobile 900', 'isPeachMobile', 'max-width: 900px', uiJs);
L.assertFnContains('isMobileLayout 900', 'isMobileLayout', 'max-width: 900px', uiJs);

console.log('\n== 桌面 · 今日汇总/执行切换 ==');
L.assertContains('hub 显示规则', 'body.today-sub-hub .today-hub-panel', layoutCss);
L.assertContains('hub 藏执行区', 'body.today-sub-hub .today-exec-only', layoutCss);
L.assertContains('hub 藏旧脉搏', 'body.today-sub-hub #todayPulse', layoutCss);
L.assertContains('pth 可折行', '.pth-line{display:flex;flex-wrap:wrap', layoutCss);

console.log('\n== 移动 · 桃今日 hub/顶栏 ==');
L.assertContains('移动 hub min-width', "[data-theme='peach'] .today-hub-panel", mobileCss);
L.assertContains('移动 pth 触控', "[data-theme='peach'] .pth-mood-btn", mobileCss);
L.assertContains('移动 thub 防溢出', "[data-theme='peach'] .thub-page", mobileCss);
L.assertFnContains('移动藏旧脉搏块', 'renderPeachTodayPulse', 'renderPeachTodayHead', uiJs);

console.log('\n== 双视口共用 JS ==');
L.assertFnContains('hub 顶栏返回', 'peachProgressBlockHtml', 'pthBackExec', uiJs);
L.assertFnContains('setTodaySubview body', 'setTodaySubview', 'today-sub-hub', uiJs);
L.assertContains('侧栏汇总', 'id="sideTodayHub"', html);
L.assertContains('内联 hub 容器', 'id="todayHubPanel"', html);
L.assertContains('内联总览头', 'id="peachTodayHead"', html);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 8.53 ? L.ok : L.bad)('版本 ≥ 8.53', '当前 ' + curV);

process.exit(L.summary('verify-v853') ? 1 : 0);