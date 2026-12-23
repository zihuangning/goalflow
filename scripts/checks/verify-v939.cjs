/* v9.39：QA ISSUE-005 — 余力卡 est 是预估合计，文案不得写成「已排」
   运行：node scripts/checks/verify-v939.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const ui = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');

console.log('== v9.39 余力预估口径 ==');

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 9.39 ? L.ok : L.bad)('版本 ≥ 9.39', '当前 ' + curV);

L.assertFnContains('桌面余力卡写预估', 'buildPeachAsideModel', '预估 ${d.est}′', ui);
L.assertFnContains('手机余力条写预估', 'buildPeachAsideModel', '预估 ${d.est}′ · 容量', ui);
L.assertFnNotContains('余力卡不再把估时叫已排', 'buildPeachAsideModel', '已排 ${d.est}′', ui);
L.assertFnContains('时间流仍按已排时刻计数', 'fillTodayMobileStream', '已排 ${timedN}', ui);

process.exit(L.summary('verify-v939') ? 1 : 0);
