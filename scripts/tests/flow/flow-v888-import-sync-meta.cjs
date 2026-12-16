/* 流程：完整备份恢复时 meta.sync 补齐与 revision 递增
   运行：node scripts/tests/flow/flow-v888-import-sync-meta.cjs */
const L = require('../lib.cjs');
const { APP_SCRIPT_PARTS, readConcat } = require('../../app-scripts.cjs');

const MAIN = 'goalfocus.workflows.v2';
const META = 'goalfocus.meta.v1';
const DEVICE = 'goalflow.deviceId';
const root = { id: 'root', parentId: null, text: '根' };
const leaf = (id) => ({ id, parentId: 'root', text: id });
const tree = (nodes) => ({ activeWorkflowId: 'wf1', workflows: [{ id: 'wf1', name: '项目', nodes }] });
const full = (nodes, meta = {}) => {
  const copy = structuredClone(nodes);
  return { app: 'goalflow', version: 10, ...tree(copy), nodes: copy, meta };
};
const setup = new Function('localStorage', 'alert', 'notice', 'download', 'fakeDocument', 'URL',
  'let document;\n' + readConcat(APP_SCRIPT_PARTS) + `
    document = fakeDocument;
    confirmModal = async () => { notice.confirms++; return notice.confirm; };
    afterChange = () => {};
    showToast = msg => notice.messages.push(msg);
    URL.createObjectURL = blob => { download.blob = blob; return 'blob:test'; };
    return { state, load, save, importBackupText };
  `);
function fixture(initial = {}) {
  const disk = new Map(Object.entries(initial).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  const notice = { confirms: 0, confirm: true, messages: [] };
  const download = {};
  const app = setup({
    getItem: key => disk.get(key) ?? null,
    setItem: (key, value) => disk.set(key, String(value)),
    removeItem: key => disk.delete(key),
  }, msg => notice.messages.push(msg), notice, download,
  { createElement: () => ({ click() {} }) }, {});
  return { ...app, disk, notice, read: key => JSON.parse(disk.get(key) || 'null') };
}

async function main() {
  const baseNodes = [root, leaf('a')];
  const withSync = full(baseNodes, {
    scoreLog: {},
    dayNotes: {},
    ritual: { morning: '08:30', evening: '21:30', on: true },
    sync: { schemaVersion: 1, revision: 10, deviceId: 'device-from-backup', updatedAt: '2020-01-01T00:00:00.000Z' },
  });
  const f = fixture({ [MAIN]: tree([root, leaf('keep')]), [META]: { scoreLog: {}, dayNotes: {} } });
  f.load();
  L.eq('导入前本机无 deviceId', f.disk.get(DEVICE), undefined);
  await f.importBackupText(JSON.stringify(withSync));
  L.eq('恢复带 sync 的备份后 revision 递增一次', f.state.meta.sync.revision, 11);
  L.eq('落盘 meta.sync.revision', f.read(META).sync.revision, 11);
  L.truthy('恢复提交写入 deviceId', f.disk.get(DEVICE) && f.state.meta.sync.deviceId === f.disk.get(DEVICE));

  const g = fixture({ [MAIN]: tree([root]), [META]: { scoreLog: {}, dayNotes: {}, ritual: { morning: '08:30', evening: '21:30', on: true } } });
  g.load();
  const noSync = full([root, leaf('b')], {
    scoreLog: {},
    dayNotes: {},
    ritual: { morning: '08:30', evening: '21:30', on: true },
  });
  await g.importBackupText(JSON.stringify(noSync));
  L.eq('无 sync 字段的备份恢复后首笔提交 revision 为 1', g.state.meta.sync.revision, 1);
  L.eq('落盘补齐当前 sync 格式', g.read(META).sync.schemaVersion, 2);
  L.eq('旧备份恢复不触发后台上传', g.read(META).sync.pending, false);

  process.exitCode = L.summary('flow-v888-import-sync-meta') ? 1 : 0;
}
main().catch(e => { console.error(e); process.exitCode = 1; });