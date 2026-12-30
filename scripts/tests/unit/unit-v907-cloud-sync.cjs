/* v9.07 单元：后台同步纯函数（envelope / ifRevision / 自动拉取判定）
   运行：node scripts/tests/unit/unit-v907-cloud-sync.cjs */
const L = require('../lib.cjs');
const app = L.requireApp();

console.log('== 单元 · v9.07 cloud sync ==');

L.eq('normalizeApiBase 去尾斜杠', app.normalizeApiBase('http://127.0.0.1:8091/'), 'http://127.0.0.1:8091');
L.eq('pickIfRevision 正常', app.pickIfRevision({ serverRevision: 3 }, false), 3);
L.eq('pickIfRevision 强制', app.pickIfRevision({ serverRevision: 3 }, true), -1);

const okEnv = app.parseGoalflowEnvelope(200, JSON.stringify({ code: 0, msg: 'ok', data: { serverRevision: 2 } }));
L.truthy('成功 envelope', okEnv.ok && okEnv.data.serverRevision === 2);

const cf = app.parseGoalflowEnvelope(409, JSON.stringify({ code: 40950, msg: '冲突', data: { serverRevision: 7 } }));
L.truthy('409 envelope', cf.conflict && cf.serverRevision === 7);

L.truthy('应自动拉取', app.shouldAutoPullServerNewer(1, 3, false) === true);
L.eq('pending 时不自动拉', app.shouldAutoPullServerNewer(1, 3, true), false);
L.eq('云端不新于本地', app.shouldAutoPullServerNewer(5, 3, false), false);
L.eq('本机从未同步不自动覆盖', app.shouldAutoPullServerNewer(0, 3, false), false);

const state = app.__testState();
// 决策表：未建立基线、待上传均优先阻止覆盖，版本相同不拉取。
for (const [local, remote, clean, dirty] of [
  [0, 0, false, false], [0, 1, false, false], [-1, 1, false, false],
  [2, 1, false, false], [2, 2, false, false], [2, 3, true, false],
  [2, null, false, false], [null, 3, false, false],
]) {
  for (const pending of [false, true]) {
    L.eq('拉取决策 ' + JSON.stringify({local, remote, pending}),
      app.shouldAutoPullServerNewer(local, remote, pending), pending ? dirty : clean);
  }
}
app.ensureScoreMeta();
app.ensureCloudSyncPrefs();
state.meta.prefs.cloudSync.enabled = false;
L.eq('默认未启用', app.cloudSyncEnabled(), false);
state.meta.prefs.cloudSync.enabled = true;
state.meta.prefs.cloudSync.apiBase = 'http://127.0.0.1:8091';
L.eq('配置后启用', app.cloudSyncEnabled(), true);

process.exit(L.summary('unit-v907-cloud-sync') ? 1 : 0);
