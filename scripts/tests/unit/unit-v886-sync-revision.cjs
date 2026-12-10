/* v8.86 单元：meta.sync + goalflow.deviceId，save/saveMeta 递增 revision
   运行：node scripts/tests/unit/unit-v886-sync-revision.cjs */
const L = require('../lib.cjs');
if (typeof global.localStorage === 'undefined') {
  const store = {};
  global.localStorage = {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; },
  };
}
const app = L.requireApp();
const state = app.__testState();

function ensureDomStub() {
  if (global.document && global.document.getElementById) return;
  global.document = { getElementById: id => id === 'toast' ? null : ({ checked: false, textContent: '' }) };
}

console.log('== 单元 · v8.86 sync revision ==');

app.ensureScoreMeta();
L.eq('初始化业务元数据不写设备 ID', global.localStorage.getItem('goalflow.deviceId'), null);

const oldMeta = { scoreLog: {}, dayNotes: {}, ritual: { morning: '08:30', evening: '21:30', on: true } };
app.setStoredMeta(oldMeta);
L.truthy('旧档缺 sync 时 setStoredMeta 补齐', state.meta.sync && state.meta.sync.revision === 0 && state.meta.sync.schemaVersion === 1);
L.eq('补齐 sync 仍不写 deviceId', global.localStorage.getItem('goalflow.deviceId'), null);
L.eq('补齐 sync 设备字段为空串', state.meta.sync.deviceId, '');

app.ensureSyncMeta();
L.eq('初始 revision 为 0', state.meta.sync.revision, 0);
L.eq('schemaVersion', state.meta.sync.schemaVersion, 1);

const r1 = app.bumpSyncRevision();
L.eq('bump 返回新 revision', r1, 1);
L.truthy('updatedAt ISO', typeof state.meta.sync.updatedAt === 'string' && state.meta.sync.updatedAt.includes('T'));

state.workflows = [{
  id: 'wf1', name: '测', archived: false,
  nodes: [{ id: 'root', text: 'r', parentId: null }, { id: 'a1', parentId: 'root', text: '叶', scale: 'day', done: false, im: 3, ur: 3 }],
}];
state.activeWorkflowId = 'wf1';
state.nodes = state.workflows[0].nodes;
state.topId = null;
state.topWfId = null;
ensureDomStub();
try { app.computeTree(state.nodes); } catch (e) { /* ignore */ }

const before = state.meta.sync.revision;
const metaKey = 'goalfocus.meta.v1';
const deviceKey = 'goalflow.deviceId';
const savedBefore = JSON.stringify(state.meta.sync);
const setItem = global.localStorage.setItem;
global.localStorage.removeItem(deviceKey);
global.localStorage.setItem = (key, value) => {
  if (key === metaKey) throw Error('模拟拒写记录');
  setItem(key, value);
};
try {
  L.eq('主档关联记录拒写时 save 失败', app.save(), false);
  L.eq('拒写回退内存同步版本', JSON.stringify(state.meta.sync), savedBefore);
  L.eq('拒写不留下设备 ID', global.localStorage.getItem(deviceKey), null);
  L.eq('拒写不留下项目主档', global.localStorage.getItem('goalfocus.workflows.v2'), null);
  L.eq('单独写入关联记录拒写时 saveMeta 失败', app.saveMeta(), false);
  L.eq('saveMeta 拒写不递增同步版本', JSON.stringify(state.meta.sync), savedBefore);
  L.eq('saveMeta 拒写不留下设备 ID', global.localStorage.getItem(deviceKey), null);
} finally {
  global.localStorage.setItem = setItem;
}
L.truthy('save 成功', app.save() === true);
L.eq('save 后 revision 只递增一次', state.meta.sync.revision, before + 1);
L.truthy('提交成功的设备 ID 与元数据一致', state.meta.sync.deviceId && global.localStorage.getItem(deviceKey) === state.meta.sync.deviceId);

state.meta.sync.revision = 5;
const mb = state.meta.sync.revision;
state.meta.prefs = state.meta.prefs || {};
state.meta.prefs.simpleMode = !state.meta.prefs.simpleMode;
L.truthy('saveMeta 成功', app.saveMeta() === true);
L.eq('saveMeta 后 revision 递增', state.meta.sync.revision, mb + 1);
L.truthy('相同内容再次保存成功', app.saveMeta() === true && app.save() === true);
L.eq('相同内容不递增', state.meta.sync.revision, mb + 1);

process.exit(L.summary('unit-v886-sync-revision') ? 1 : 0);