/* v9.26：周期回顾顶栏对齐洞察分段 Tab；数据概览等二级分区可见
   运行：node scripts/checks/verify-v926.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const ui = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const layout = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/layout.css'), 'utf8');
const feat = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/features.css'), 'utf8');

console.log('== v9.26 周期回顾顶栏 ==');

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 9.26 ? L.ok : L.bad)('版本 ≥ 9.26', '当前 ' + curV);

L.assertContains('回顾视图', 'id="view-review"', html);
L.assertContains('回顾工作区', 'id="reviewWorkspace"', html);
L.assertNotContains('回顾页不再叠加大标题', '<h2><span class="idx">◔</span> 周期回顾</h2>', html);
L.assertFnContains('周期分段 Tab', 'openReview', 'ins-subnav wr-cycle', ui);
L.assertFnContains('内容分段 Tab', 'openReview', 'ins-subnav wr-tabs', ui);
L.assertFnContains('数据概览 Tab', 'openReview', 'data-tab="stats"', ui);
L.assertContains('回顾顶栏对齐洞察', '#view-review .ins-subnav.wr-tabs', layout);
L.assertContains('桌面概览四列', '#reviewWorkspace .wr-stats-grid', feat);

process.exit(L.summary('verify-v926') ? 1 : 0);
