/* v9.35–9.36：QA ISSUE-003 — 桑基标签省略号、缩短折行、碰撞标签可放到条右侧
   运行：node scripts/checks/verify-v935.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const model = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');
const feat = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/features.css'), 'utf8');

console.log('== v9.35 桑基标签 ==');

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 9.35 ? L.ok : L.bad)('版本 ≥ 9.35', '当前 ' + curV);

L.assertContains('折行上限缩短', 'MAXLABEL = 10', model);
L.assertFnContains('超长标签省略', 'wrapLabel', '…', model);
L.assertFnNotContains('满两行后不再丢弃剩余却不加省略', 'wrapLabel', 'if (lines.length === 2) break', model);
L.assertContains('分支碰撞放到条右侧', '上方不够时放到条右侧并顺次下移', model);
L.assertContains('叶子标签同列防叠', 'colRightBottom[d] != null && ty < colRightBottom[d] + 4', model);
L.assertContains('标签超出画布时加高 SVG', 'svg.setAttribute(\'height\', H2)', model);
L.assertContains('桑基标签略缩小', '.nlabel {\n    font-family: var(--font-ui);\n    fill: var(--ink);\n    font-size: 12.5px;', feat);
L.assertContains('桑基标签底板', '.nlabel-bg', feat);
L.assertContains('渲染标签底板', 'nlabel-bg', model);

process.exit(L.summary('verify-v935') ? 1 : 0);
