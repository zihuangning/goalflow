/* v8.78：仪式文案通俗化 + 需要关注常驻
   运行：node scripts/checks/verify-v878.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const modelJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');

console.log('== v8.78 文案 + 关注区 ==');
L.assertContains('侧栏每日节奏', '每日节奏', html);
L.assertNotContains('侧栏无仪式', '<div class="slabel">仪式</div>', html);
L.assertContains('复盘清单', '复盘清单', uiJs);
L.assertFnContains('关注区构建', 'buildPeachAttentionAsideHtml', 'peach-attn-empty', uiJs);
L.assertFnContains('移动关注常驻', 'fillTodayMobileStream', 'peach-m-card--attn', uiJs);
L.assertContains('晨晚记录', '晨晚记录', html);
L.assertContains('onboard 每日节奏', '每日节奏', modelJs);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 8.78 ? L.ok : L.bad)('版本 ≥ 8.78', '当前 ' + curV);

process.exit(L.summary('verify-v878') ? 1 : 0);