/* v9.28：peach 移动旅程条、晨计划保持/调整说明、换一批 vs 换预选
   运行：node scripts/checks/verify-v928.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const ui = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const mobileCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/mobile.css'), 'utf8');

console.log('== v9.28 旅程 UX 四处 ==');

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 9.28 ? L.ok : L.bad)('版本 ≥ 9.28', '当前 ' + curV);

L.assertContains('peach 移动旅程容器', 'peach-m-journey', ui);
L.assertContains('移动旅程构建', 'buildTodayJourneyStripsHtml({ peachMobile: true })', ui);
L.assertContains('移动旅程绑定', 'bindTodayJourneyStrips(mobile)', ui);
L.assertContains('晨计划保持 vs 调整', 'rt-keep-vs-adjust', ui);
L.assertContains('晨计划换预选文案', 'id="rtMitSwap"', ui);
L.assertContains('换预选非换一个', '换预选', ui);
L.assertNotContains('晨计划仍写换一个', 'id="rtMitSwap">换一个', ui);
L.assertContains('换一批统一 title 常量', 'MIT_SKIP_BTN_TITLE', ui);
L.assertContains('执行帮助对照换预选', '换预选', L.grabFn('todayRowHtml', ui) ? ui : '');
L.assertContains('移动样式旅程条', '.peach-m-journey', mobileCss);

process.exit(L.summary('verify-v928') ? 1 : 0);