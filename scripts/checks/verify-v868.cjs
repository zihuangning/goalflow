/* v8.68：移动洞察精力图 — 头 grid / 图区 order / title-row 不撑高
   运行：node scripts/checks/verify-v868.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const mobCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/mobile.css'), 'utf8');

console.log('== v8.68 洞察布局 ==');
L.assertContains('canvas-panel flex', '#view-insights .canvas-panel', mobCss);
L.assertContains('title-row 不撑高', '#view-insights .canvas-title-row', mobCss);
L.assertContains('图区 order 2', '#view-insights .canvas-wrap', mobCss);
L.assertContains('toolbar order 3', 'order: 3', mobCss);
L.assertContains('zoombarSelect 移动', 'grid-area: zsel', mobCss);
L.assertFnContains('图区高度下限', 'syncMobileCanvasWrapHeight', 'const floor = 168', uiJs);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 8.68 ? L.ok : L.bad)('版本 ≥ 8.68', '当前 ' + curV);

process.exit(L.summary('verify-v868') ? 1 : 0);