/* v8.43 移动：⋯ 并入☰ / 能量沉底 / MIT 显开始时 / 删除勿通栏 / 弹窗 mh-x
   运行：node scripts/checks/verify-v843.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const modelJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');
const appJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/app.js'), 'utf8');
const mobileCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/mobile.css'), 'utf8');
const featCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/features.css'), 'utf8');

console.log('== v8.43 核查 ==');

L.assertContains('抽屉搜索', 'id="sideSearch"', html);
L.assertContains('抽屉明暗', 'id="sideMode"', html);
L.assertContains('wire sideSearch', 'sideSearch', appJs);
L.assertContains('移动藏 tb-more', '.tb-more { display: none', mobileCss);
L.assertFnContains('余力并入头卡', 'buildPeachAsideModel', 'peach-energy-slim');
L.assertFnContains('MIT+安排同卡', 'fillTodayMobileStream', 'peach-m-card--day');
L.assertFnContains('MIT 显示开始时间', 'peachMitInlineHtml', 'peach-mit-time');
L.assertFnContains('未排时文案', 'peachMitInlineHtml', '未排时');
(/today-del[\s\S]{0,120}width:\s*auto/.test(mobileCss) ? L.ok : L.bad)('删除钮非通栏 width:auto', '');
L.assertContains('mh-main 可收缩', '.modal-head .mh-main', featCss);
L.assertContains('modalHead 用 mh-main', 'mh-main', modelJs);
L.assertFnContains('confirm 绑 mh-x', 'confirmModal', '.mh-x');

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 8.43 ? L.ok : L.bad)('版本 ≥ 8.43', '当前 ' + curV);

process.exit(L.summary('verify-v843') ? 1 : 0);
