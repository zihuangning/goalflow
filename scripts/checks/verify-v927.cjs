/* v9.27：回顾二级分区标题与选中态加强；副标题日期可缺省
   运行：node scripts/checks/verify-v927.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const ui = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const layout = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/layout.css'), 'utf8');
const mobile = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/mobile.css'), 'utf8');

console.log('== v9.27 回顾二级分区 ==');

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 9.27 ? L.ok : L.bad)('版本 ≥ 9.27', '当前 ' + curV);

L.assertFnContains('数据概览页内标题', 'openReview', 'review-pane-title">数据概览', ui);
L.assertFnContains('待处理事项页内标题', 'openReview', 'review-pane-title">待处理事项', ui);
L.assertFnContains('总结页内标题', 'openReview', 'review-pane-title">总结与下一步', ui);
L.assertFnContains('副标题日期守卫', 'openReview', "typeof dateKey === 'function'", ui);
L.assertContains('二级 Tab 选中底', '#view-review .ins-subnav-tab.wr-tab.on', layout);
L.assertContains('二级 Tab 用分段选中色', 'var(--seg-on-bg)', layout);
L.assertContains('移动二级 Tab 单行', '#view-review .ins-subnav-tab.wr-tab', mobile);

process.exit(L.summary('verify-v927') ? 1 : 0);
