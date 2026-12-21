/* v9.24：示例条单一主按钮、今日换一批可见、跨日说明留到关掉
   运行：node scripts/checks/verify-v924.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const ui = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const css = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/mobile.css'), 'utf8');

console.log('== v9.24 旅程三处 ==');

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 9.24 ? L.ok : L.bad)('版本 ≥ 9.24', '当前 ' + curV);

L.assertContains('示例条主按钮', 'id="journeyGoPlan"', ui);
L.assertNotContains('示例条不再并列打开项目', 'journeyOpenDrawer', ui);
L.assertContains('桌面 MIT 行换一批', 'today-row-quick--mit', ui);
L.assertContains('移动时间流头换一批', 'peach-m-card-h-acts', ui);
L.assertContains('移动头绑定 skipTodayMit', 'skipTodayMit()', L.grabFn('bindPeachMobileChrome', ui));
L.assertContains('晨计划跨日说明不自动消失', "showToast('日期已变化，请重新打开晨计划', 0)", ui);
L.assertContains('晚总结跨日说明不自动消失', "showToast('日期已变化，请保留草稿并重新打开晚总结', 0)", ui);
L.assertContains('移动标题与按钮同一行', '.peach-m-card-h-acts', css);

process.exit(L.summary('verify-v924') ? 1 : 0);
