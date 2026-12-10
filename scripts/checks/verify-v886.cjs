/* v8.86：云同步预留 meta.sync / deviceId
   运行：node scripts/checks/verify-v886.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
const modelJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');

console.log('== v8.86 sync 预留 ==');
L.assertContains('deviceId 键', "GOALFLOW_DEVICE_ID_KEY = 'goalflow.deviceId'", modelJs);
L.assertFnContains('bumpSyncRevision', 'bumpSyncRevision', 'revision', modelJs);
L.assertFnNotContains('读取设备 ID 不写存储', 'ensureDeviceId', 'setItem', modelJs);
L.assertFnContains('同批提交设备 ID 和新元数据', 'prepareSyncCommit', 'entries.push([GOALFLOW_DEVICE_ID_KEY, sync.deviceId])', uiJs);
L.assertFnContains('saveMeta 准备同步版本', 'saveMeta', 'prepareSyncCommit', uiJs);
L.assertFnContains('save 准备同步版本', 'save', 'prepareSyncCommit', uiJs);
L.assertFnContains('setStoredMeta 补齐 sync', 'setStoredMeta', 'ensureSyncMeta', uiJs);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 8.88 ? L.ok : L.bad)('版本 ≥ 8.88', '当前 ' + curV);

process.exit(L.summary('verify-v886') ? 1 : 0);