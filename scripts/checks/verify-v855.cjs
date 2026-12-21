/* v8.55：移动今日 IA —— 余力瘦条 / 进度并入头卡 / MIT+时间流同卡 / 洞察画布收高
   运行：node scripts/checks/verify-v855.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const mobileCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/mobile.css'), 'utf8');

console.log('== v8.55 底栏五键 ==');
L.assertContains('捕捉键', 'id="mtabCapture"', html);
L.assertContains('捕捉样式类', 'mtab-capture', html);
(/data-nav="plan"[\s\S]*?mtabCapture[\s\S]*?data-nav="insights"/.test(html) ? L.ok : L.bad)('底栏序 规划→捕捉→洞察', '');

console.log('\n== v8.55 移动今日信息架构 ==');
L.assertContains('进度块工厂', 'function peachProgressBlockHtml', uiJs);
L.assertContains('移动藏独立进度头', 'if (isPeachMobile()) { box.hidden = true; box.replaceChildren(); return; }', uiJs);
L.assertFnContains('顶栏概况条', 'renderAppTitle', 'peachTopTodayStripHtml()', uiJs);
L.assertFnContains('时间流 MIT 仅标签', 'renderTodayTimelineStreamHtml', 'peach-t-mit-tag', uiJs);
L.assertContains('MIT+安排同卡', 'peach-m-card--day', uiJs);
L.assertContains('余力瘦条', 'peach-energy-slim', uiJs);
L.assertContains('顶栏今日进度', 'doneN}/${totalN', uiJs);

console.log('\n== v8.55 CSS ==');
L.assertContains('洞察画布收高', 'min-height: min(42vh, 280px)', mobileCss);
L.assertContains('移动藏 peachTodayHead', "[data-theme='peach'] #peachTodayHead", mobileCss);
L.assertContains('peachTodayHead display none', 'display: none !important', mobileCss);
L.assertContains('余力瘦条样式', '.peach-energy-slim', mobileCss);
L.assertContains('今日安排卡', '.peach-m-card--day', mobileCss);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 8.55 ? L.ok : L.bad)('版本 ≥ 8.55', '当前 ' + curV);

process.exit(L.summary('verify-v855') ? 1 : 0);
