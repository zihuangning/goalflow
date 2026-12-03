/* v8.74：洞察子 Tab 网页 + 移动；回顾首位
   运行：node scripts/checks/verify-v874.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const layoutCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/layout.css'), 'utf8');

console.log('== v8.74 洞察子 Tab（回顾首位 · 桌面同构）==');
L.assertNotContains('子导航非仅移动', 'ins-subnav m-only', html);
L.assertContains('回顾标签', 'data-ins-tab="history"', html);
L.assertContains('回顾文案', '>回顾<', html);
const nav = html.match(/<nav class="ins-subnav"[\s\S]*?<\/nav>/);
if (!nav) L.bad('子导航存在', '未找到 ins-subnav');
else {
  const s = nav[0];
  const hist = s.indexOf('data-ins-tab="history"');
  const flow = s.indexOf('data-ins-tab="flow"');
  const quad = s.indexOf('data-ins-tab="quad"');
  (hist >= 0 && flow >= 0 && hist < flow ? L.ok : L.bad)('回顾在精力图前', 'order');
  (flow >= 0 && quad >= 0 && flow < quad ? L.ok : L.bad)('精力图在四象限前', 'order');
}
L.assertFnContains('默认回顾', 'insightsSubTabPref', "return 'history'", uiJs);
L.assertContains('桌面互斥', 'ins-tab-flow #quadPanel', layoutCss);
L.assertContains('桌面子导航', '.ins-subnav {', layoutCss);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 8.74 ? L.ok : L.bad)('版本 ≥ 8.74', '当前 ' + curV);

process.exit(L.summary('verify-v874') ? 1 : 0);