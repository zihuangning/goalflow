/* v8.57：移动今日 IA —— 余力瘦条 / 进度并入头卡 / MIT+时间流同卡 / 洞察画布收高
   运行：node scripts/checks/verify-v857.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const mobileCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/mobile.css'), 'utf8');

console.log('== v8.57 移动今日信息架构 ==');
L.assertContains('进度块工厂', 'function peachProgressBlockHtml', uiJs);
L.assertContains('移动藏独立进度头', 'if (isPeachMobile()) { box.hidden = true; box.innerHTML = \'\'; return; }', uiJs);
L.assertContains('顶栏移动不挂裸芯片', 'if (!isPeachMobile())', uiJs);
L.assertContains('时间流可排 MIT', 'excludeMit', uiJs);
L.assertContains('MIT+安排同卡', 'peach-m-card--day', uiJs);
L.assertContains('余力瘦条', 'peach-energy-slim', uiJs);
L.assertContains('标签完成芯片', '完成 ${pc.doneN}', uiJs);

console.log('\n== v8.57 CSS ==');
L.assertContains('洞察画布收高', 'min-height: min(32vh, 240px)', mobileCss);
L.assertContains('移动藏 peachTodayHead', "[data-theme='peach'] #peachTodayHead { display: none !important; }", mobileCss);
L.assertContains('余力瘦条样式', '.peach-energy-slim', mobileCss);
L.assertContains('今日安排卡', '.peach-m-card--day', mobileCss);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 8.57 ? L.ok : L.bad)('版本 ≥ 8.57', '当前 ' + curV);

process.exit(L.summary('verify-v857') ? 1 : 0);
