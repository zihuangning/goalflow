/* v8.62：今日顶栏合并时间/进度/心情/状态 · 中部仅当前项目进度
   运行：node scripts/checks/verify-v862.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const mobileCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/mobile.css'), 'utf8');
const layoutCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/layout.css'), 'utf8');

console.log('== v8.62 顶栏今日条 ==');
L.assertContains('peachTopTodayStripHtml', 'function peachTopTodayStripHtml', uiJs);
L.assertContains('peachProjectProgressHtml', 'function peachProjectProgressHtml', uiJs);
L.assertContains('中部项目进度', 'pth-card--project', uiJs);
L.assertContains('移动单卡时间流', 'peach-m-card--stream', uiJs);

console.log('\n== v8.62 样式 ==');
L.assertContains('顶栏今日 CSS', 'peach-top-today', layoutCss);
L.assertContains('移动保留搜索', '#btnSearchMore', mobileCss);
L.assertContains('移动藏中部项目头', '[data-theme=\'peach\'] #peachTodayHead', mobileCss);
L.assertContains('移动藏项目头 display', 'display: none !important', mobileCss);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 8.62 ? L.ok : L.bad)('版本 ≥ 8.62', '当前 ' + curV);

process.exit(L.summary('verify-v862') ? 1 : 0);