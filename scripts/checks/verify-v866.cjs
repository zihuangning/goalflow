/* v8.66：移动顶栏双行 / MIT 左圆勾 / 洞察图区留白
   运行：node scripts/checks/verify-v866.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const mobCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/mobile.css'), 'utf8');
const layCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/layout.css'), 'utf8');

console.log('== v8.66 移动顶栏 ==');
L.assertFnContains('移动双行顶栏', 'peachTopTodayStripHtml', 'peach-top-today--m2');
L.assertFnContains('移动无日期', 'peachTopTodayStripHtml', 'if (mobile)');

console.log('\n== v8.66 MIT 行 ==');
L.assertFnContains('MIT 左圆勾', 'peachMitInlineHtml', 'peach-t-check');
L.assertFnContains('专注最右', 'peachMitInlineHtml', 'peach-t-actions');
L.assertContains('MIT 行样式', 'peach-t-item--mit-row', layCss);

console.log('\n== v8.66 洞察图 ==');
L.assertContains('藏 spacer', '.canvas-head .spacer-min', mobCss);
L.assertContains('sync 高度', 'function syncMobileCanvasWrapHeight', uiJs);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 8.66 ? L.ok : L.bad)('版本 ≥ 8.66', '当前 ' + curV);

process.exit(L.summary('verify-v866') ? 1 : 0);