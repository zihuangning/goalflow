/* v9.38：QA ISSUE-004 — 移动主列给固定底栏让位，规划标题不再画进 mtab
   运行：node scripts/checks/verify-v938.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const mobile = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/mobile.css'), 'utf8');

console.log('== v9.38 移动底栏让位 ==');

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 9.38 ? L.ok : L.bad)('版本 ≥ 9.38', '当前 ' + curV);

L.assertContains('主列给底栏留白', '.main {\n    padding-bottom: calc(56px + env(safe-area-inset-bottom, 0px));\n    box-sizing: border-box;\n}', mobile);
L.assertContains('滚动区仍保留底栏内边距', '.main-scroll { padding-bottom: calc(72px + env(safe-area-inset-bottom, 0px)); }', mobile);

process.exit(L.summary('verify-v938') ? 1 : 0);
