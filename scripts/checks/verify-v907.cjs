/* v9.07：本地优先 + 可选后台同步
   运行：node scripts/checks/verify-v907.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
const modelJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const appJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/app.js'), 'utf8');
const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');

console.log('== v9.07 cloud sync ==');
L.assertContains('serverRevision 字段', 'serverRevision', modelJs);
L.assertContains('schema v2', 'SYNC_SCHEMA_VERSION = 2', modelJs);
L.assertFnContains('scheduleCloudPush', 'scheduleCloudPush', 'pushCloudState', modelJs);
L.assertFnContains('exportSyncSnapshot', 'exportSyncSnapshot', 'workflowsPayload', uiJs);
L.assertFnContains('save 调度同步', 'save', 'scheduleCloudPush', uiJs);
L.assertContains('设置后台同步', '可选后台同步', uiJs);
L.assertContains('启动钩子', 'initCloudSyncHooks', appJs);

const vs = [...html.matchAll(/\?v=([\d.]+)/g)].map(m => parseFloat(m[1]));
(vs.length >= 6 && vs.every(v => v >= 9.09) ? L.ok : L.bad)('index 全部 ?v≥9.09', '当前 ' + vs.join('/'));

process.exit(L.summary('verify-v907') ? 1 : 0);