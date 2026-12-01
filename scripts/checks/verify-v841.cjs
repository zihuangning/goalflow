/* v8.41 移动今日收紧：唯一⋯ / 藏四 Tab·四格脉搏 / 能量卡常显 / 瘦脉搏
   运行：node scripts/checks/verify-v841.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const appJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/app.js'), 'utf8');
const mobileCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/mobile.css'), 'utf8');
const featCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/features.css'), 'utf8');

console.log('== v8.41 核查 ==');

L.assertContains('btnSearchMore in ⋯', 'id="btnSearchMore"', html);
(/gf-btn--ghost d-only" id="btnSearch"/.test(html) ? L.ok : L.bad)('btnSearch 桌面 d-only', '');
L.assertContains('wire btnSearchMore', 'btnSearchMore', appJs);
L.assertFnContains('pulse hide mobile peach', 'renderPeachTodayPulse', 'isPeachMobile()');
L.assertFnContains('sub hide mobile peach', 'renderPeachTodaySub', 'isPeachMobile()');
L.assertFnContains('mobile energy card top', 'renderTodayAside', 'peach-m-card--energy');
L.assertFnContains('slim pulse progress', 'renderTodayPulse', 'pulse-progress');
L.assertContains('hide peach-nav mobile', '.peach-nav { display: none', mobileCss);
L.assertContains('peach-m-card style', '.peach-m-card', mobileCss);
L.assertContains('slim pulse grid', 'minmax(0, 1fr) minmax(0, 1.6fr)', featCss);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 8.41 ? L.ok : L.bad)('版本 ≥ 8.41', '当前 ' + curV);

process.exit(L.summary('verify-v841') ? 1 : 0);
