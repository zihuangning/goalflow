/* v8.96：无默认项目 + AI 失败移除空壳 */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const model = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');
const ui = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');

L.assertFnContains('ensureWorkflows 不造默认项目', 'ensureWorkflows', 'state.activeWorkflowId = null');
L.assertFnNotContains('ensure 不再写默认目标', 'ensureWorkflows', "name: '默认目标'");
L.assertFnContains('removeWorkflowIfNoLeaves', 'removeWorkflowIfNoLeaves', 'workflowLeafCount', model);
L.assertFnContains('AI 失败移除空项目', 'autoDecomposeGoal', 'removeWorkflowIfNoLeaves', model);
L.assertFnNotContains('autoDecompose 不再要求多项目才删', 'autoDecomposeGoal', 'workflows.length > 1');
L.assertFnContains('clearAll 清空到 0 项目', 'clearAll', 'state.workflows = []', ui);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 8.96 ? L.ok : L.bad)('版本 ≥ 8.96', '当前 ' + curV);

process.exit(L.summary('verify-v896') ? 1 : 0);