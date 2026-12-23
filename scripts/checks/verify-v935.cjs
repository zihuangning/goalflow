/* v9.35：QA ISSUE-003 — 桑基标签省略号 + 分支标签不再退到右侧压下一列
   运行：node scripts/checks/verify-v935.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const model = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');

console.log('== v9.35 桑基标签 ==');

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 9.35 ? L.ok : L.bad)('版本 ≥ 9.35', '当前 ' + curV);

L.assertFnContains('超长标签省略', 'wrapLabel', '…', model);
L.assertFnNotContains('满两行后不再丢弃剩余却不加省略', 'wrapLabel', 'if (lines.length === 2) break', model);
L.assertContains('分支碰撞不再退到右侧', '分支标签留在本列条上方', model);
L.assertNotContains('旧的右侧退让注释已去掉', '若与同列上一个标签碰撞则退到右侧', model);
L.assertContains('标签超出画布时加高 SVG', 'svg.setAttribute(\'height\', H2)', model);

process.exit(L.summary('verify-v935') ? 1 : 0);
