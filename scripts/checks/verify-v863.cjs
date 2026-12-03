/* v8.63：顶栏完整日期 · 项目进度随过滤 · 侧栏时间流全项目
   运行：node scripts/checks/verify-v863.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');

console.log('== v8.63 今日顶栏/时间流 ==');
L.assertContains('peachProjectFocusWfId', 'function peachProjectFocusWfId', uiJs);
L.assertContains('workflowLeafProgress', 'function workflowLeafProgress', uiJs);
L.assertContains('侧栏全项目池', 'todayAggregatedPool({ respectFilter: false })', uiJs);
L.assertContains('时间流标签', '时间流 · 全项目', uiJs);
L.assertContains('完整日期', 'getFullYear()}年', uiJs);
L.assertContains('移动时间流单卡', 'peach-m-card--stream', uiJs);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 8.63 ? L.ok : L.bad)('版本 ≥ 8.63', '当前 ' + curV);

process.exit(L.summary('verify-v863') ? 1 : 0);