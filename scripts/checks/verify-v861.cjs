/* v8.61：UX 审计落地（弹窗 a11y / 导航 aria-current / rail 标签）
   运行：node scripts/checks/verify-v861.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const modelJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const layoutCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/layout.css'), 'utf8');

console.log('== v8.61 弹窗 a11y ==');
L.assertContains('attachModalA11y', 'function attachModalA11y', modelJs);
L.assertContains('buildModalHtml aria-modal', 'aria-modal="true"', modelJs);
L.assertContains('openModalMask teardown', 'teardownA11y', modelJs);
L.assertContains('搜索弹窗 aria-modal', 'search-modal" role="dialog" aria-modal="true"', uiJs);

console.log('\n== v8.61 导航 ==');
L.assertContains('syncNavAria', 'function syncNavAria', uiJs);
L.assertContains('aria-current', "setAttribute('aria-current', 'page')", uiJs);
L.assertContains('rail 今日 aria-label', 'data-nav="today" aria-label="今日行动"', html);
L.assertContains('ric 40px 宽', 'width: 40px', layoutCss);
L.assertContains('ric 40px 高', 'height: 40px', layoutCss);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 8.61 ? L.ok : L.bad)('版本 ≥ 8.61', '当前 ' + curV);

process.exit(L.summary('verify-v861') ? 1 : 0);