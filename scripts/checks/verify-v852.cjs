/* v8.52：项目 ▲▼ 后确认重排今日执行
   运行：node scripts/checks/verify-v852.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const appJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/app.js'), 'utf8');

console.log('== v8.52 项目顺位确认重排 ==');
L.assertFnContains('applyWorkflowTodayOrderMove', 'applyWorkflowTodayOrderMove', 'confirmModal', uiJs);
L.assertFnContains('暖桃 rank 走 apply', 'renderPeachWorkflowBar', 'applyWorkflowTodayOrderMove', uiJs);
L.assertContains('测试导出', 'applyWorkflowTodayOrderMove', appJs);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 8.52 ? L.ok : L.bad)('版本 ≥ 8.52', '当前 ' + curV);

process.exit(L.summary('verify-v852') ? 1 : 0);