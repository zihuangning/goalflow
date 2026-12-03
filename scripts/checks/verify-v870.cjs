/* v8.70：时间流恢复竖向列表 · 仅首项 MIT 加重
   运行：node scripts/checks/verify-v870.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');

console.log('== v8.70 时间流列表 ==');
L.assertNotContains('无 rail', 'renderPeachDayTimelineRailHtml', uiJs);
L.assertNotContains('无未排分区', 'peach-timeline--unsched', uiJs);
L.assertFnContains('MIT 行加重', 'renderTodayTimelineStreamHtml', "isMit ? ' mit'", uiJs);
L.assertContains('侧栏列表', '<div class="peach-timeline">${streamInner}</div>', uiJs);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 8.70 ? L.ok : L.bad)('版本 ≥ 8.70', '当前 ' + curV);

process.exit(L.summary('verify-v870') ? 1 : 0);