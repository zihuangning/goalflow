/* 流程：用真实拼接脚本验证本机存档、完整备份与目标树快照的读写边界。 */
const L = require('../lib.cjs');
const { APP_SCRIPT_PARTS, readConcat } = require('../../app-scripts.cjs');

const MAIN = 'goalfocus.workflows.v2';
const BAK = 'goalfocus.workflows.bak';
const META = 'goalfocus.meta.v1';
const FLAT = 'goalfocus.v4';
const SNAP = 'goalfocus.snapshots.v1';
const dk = L.dkOf(new Date());
const yesterday = L.dkOf(L.daysAgo(1));
const old = '2020-01-02';
const root = { id: 'root', parentId: null, text: '根' };
const leaf = (id, fields = {}) => ({ id, parentId: 'root', text: id, ...fields });
const tree = (nodes, fields = {}) => ({
  activeWorkflowId: 'wf1', workflows: [{ id: 'wf1', name: '项目', nodes, ...fields }],
});
const full = (nodes, meta = {}, fields = {}) => {
  const copy = structuredClone(nodes);
  return { app: 'goalflow', version: 10, ...tree(copy, fields), nodes: copy, meta };
};
const setup = new Function('localStorage', 'alert', 'notice', 'download', 'fakeDocument', 'URL',
  'let document;\n' + readConcat(APP_SCRIPT_PARTS) + `
    document = fakeDocument;
    confirmModal = async () => { notice.confirms++; return notice.confirm; };
    afterChange = () => {};
    showToast = msg => notice.messages.push(msg);
    URL.createObjectURL = blob => { download.blob = blob; return 'blob:test'; };
    return { state, load, save, saveMeta, rolloverTodayState, importBackupText,
      exportBackup, restoreSnapshot, pushSnapshot, storageReport,
      writeFile: handle => { _fsHandle = handle; return fsWrite(true); } };
  `);
function fixture(initial = {}) {
  const disk = new Map(Object.entries(initial).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  const notice = { confirms: 0, confirm: true, messages: [] };
  const download = {};
  const app = setup({
    getItem: key => disk.get(key) ?? null,
    setItem: (key, value) => {
      if (notice.failKey === key) { notice.failKey = null; throw Error('测试：配额已满'); }
      disk.set(key, String(value));
    },
    removeItem: key => disk.delete(key),
  }, msg => notice.messages.push(msg), notice, download,
  { createElement: () => ({ click() {} }) }, {});
  return { ...app, disk, notice, download, read: key => JSON.parse(disk.get(key) || 'null') };
}

async function main() {
  const emptyTree = { activeWorkflowId: null, workflows: [] };
  const zero = fixture({ [MAIN]: emptyTree, [BAK]: tree([root, leaf('old')]) });
  zero.load();
  L.eq('明确的零项目存档不能回退旧备份', [zero.state.workflows.length, zero.state.activeWorkflowId], [0, null]);
  const restoreEmpty = fixture({ [MAIN]: tree([root, leaf('old')]) });
  restoreEmpty.load();
  await restoreEmpty.importBackupText(JSON.stringify({ ...full([]), ...emptyTree }));
  L.eq('明确的空备份可恢复', [restoreEmpty.notice.confirms, restoreEmpty.read(MAIN)], [1, emptyTree]);
  for (const entry of ['save', 'saveMeta']) {
    const sync = fixture({ [MAIN]: tree([root, leaf('task')]), [META]: { prefs: { cloudSync: { enabled: true } }, sync: { revision: 4, pending: false } } });
    sync.load();
    sync.state.meta.dayNotes[dk] = '未保存';
    sync.notice.failKey = META;
    L.eq(entry + ' 拒写不得标记后台待推送', [sync[entry](), sync.state.meta.sync.pending, sync.state.meta.sync.revision], [false, false, 4]);
  }
  for (const [label, change, reason] of [
    ['空项目不能带非空活动镜像', p => { Object.assign(p, emptyTree); }, /镜像|nodes/],
    ['重复项目 ID', p => { p.workflows.push({ ...p.workflows[0] }); }, /重复.*项目 ID/i],
    ['活动项目不存在', p => { p.activeWorkflowId = 'ghost'; }, /activeWorkflowId.*不存在/i],
    ['重复节点 ID', p => { p.workflows[0].nodes.push(leaf('a')); }, /重复.*ID/i],
    ['父节点不存在', p => { p.workflows[0].nodes[1].parentId = 'ghost'; }, /parentId.*不存在/i],
    ['父节点环', p => { p.workflows[0].nodes[0].parentId = 'a'; }, /环/],
    ['镜像不一致', p => { p.nodes = [{ ...root, text: '不一致' }, leaf('a')]; }, /镜像/],
    ['不存在的公历日期', p => { p.workflows[0].startDate = '2025-02-29'; }, /startDate.*日期/],
    ['非法计划时刻', p => { p.workflows[0].nodes[1].time = '24:00'; }, /time.*时间/],
    ['无效活跃引用', p => { p.meta.tomorrowMit = { wfId: 'wf1', nodeId: 'gone', forDate: dk }; }, /tomorrowMit.*不存在/],
  ]) {
    const f = fixture({ [MAIN]: tree([root, leaf('keep')]) });
    f.load();
    const before = f.disk.get(MAIN);
    const p = full([root, leaf('a')]);
    change(p);
    await f.importBackupText(JSON.stringify(p));
    L.eq(label + '：不确认、不覆盖内存或磁盘', [f.notice.confirms, f.state.nodes.at(-1).id, f.disk.get(MAIN)], [0, 'keep', before]);
    L.truthy(label + '：说明具体原因', f.notice.messages.some(m => reason.test(m)));
  }

  const rawTree = tree([root, leaf('bad', { planDate: '2000-02-30T25:30' }), leaf('stale', { time: '09:00', timeDk: yesterday })]);
  const rawMeta = { lastTodayDk: yesterday, tomorrowMit: { forDate: dk, wfId: 'wf1', nodeId: 'ghost' },
    executionLog: { [old]: { entries: [{ wfId: 'removed', nodeId: 'removed', text: '历史' }] } } };
  const f = fixture({ [MAIN]: rawTree, [META]: rawMeta });
  f.load();
  L.eq('读取有异常的旧档本身不改写或迁移', [f.disk.get(MAIN), f.disk.get(META), f.disk.has(BAK)],
    [JSON.stringify(rawTree), JSON.stringify(rawMeta), false]);
  f.rolloverTodayState();
  f.state.nodes.find(n => n.id === 'stale').text = '合法编辑';
  f.state.meta.dayNotes[dk] = '合法记录';
  f.save();
  const saved = f.read(MAIN).workflows[0].nodes;
  L.truthy('旧档报告具体异常', f.notice.messages.some(m => /planDate/.test(m)) && f.notice.messages.some(m => /tomorrowMit/.test(m)));
  L.eq('正常换日与显式编辑保存，同时原始异常计划原样保留',
    [saved.find(n => n.id === 'stale').time, saved.find(n => n.id === 'stale').text, saved.find(n => n.id === 'bad').planDate],
    ['', '合法编辑', rawTree.workflows[0].nodes[1].planDate]);
  L.eq('未编辑的异常节点不被补默认值或改写', saved.find(n => n.id === 'bad'), rawTree.workflows[0].nodes[1]);
  L.eq('旧活跃引用和历史原样保留，合法 meta 仍落盘',
    [f.read(META).tomorrowMit, f.read(META).executionLog, f.read(META).dayNotes[dk]],
    [rawMeta.tomorrowMit, rawMeta.executionLog, '合法记录']);
  const before = f.disk.get(MAIN);
  f.state.nodes.find(n => n.id === 'stale').time = '97:30';
  f.save();
  L.eq('不把新引入的坏时间写入本机主键', f.disk.get(MAIN), before);
  f.state.nodes.find(n => n.id === 'stale').time = '12:30';
  f.save();
  L.eq('修正新错误后可以重试保存', f.read(MAIN).workflows[0].nodes.find(n => n.id === 'stale').time, '12:30');
  f.state.meta.todaySkips[dk] = ['wf1|new-ghost'];
  L.eq('不把新引入的坏活动引用写入 meta', [f.saveMeta(), f.read(META).todaySkips[dk]], [false, undefined]);

  const structurallyBad = fixture({ [MAIN]: tree([root, null, leaf('a', { parentId: 'b' }), leaf('b', { parentId: 'a' }), leaf('keep')]) });
  structurallyBad.load();
  structurallyBad.state.nodes = structurallyBad.state.nodes.filter(n => n.id !== 'keep');
  structurallyBad.state.nodes.push(leaf('added'));
  L.eq('旧树含坏节点和环时，删除、追加健康节点依旧可保存', structurallyBad.save(), true);
  const reloadedTree = structurallyBad.read(MAIN).workflows[0].nodes;
  L.eq('旧坏节点和原环关系落盘仍完整', [reloadedTree[1], reloadedTree[2].parentId, reloadedTree[3].parentId, reloadedTree.at(-1).id],
    [null, 'b', 'a', 'added']);

  const malformed = '{这不是 JSON';
  const r = fixture({ [MAIN]: malformed, [BAK]: tree([root, leaf('fallback')]) });
  r.load();
  r.save();
  L.eq('主档无法解析时可读取备份，但不迁移覆盖异常原文', [r.state.nodes.at(-1).id, r.disk.get(MAIN)], ['fallback', malformed]);
  r.state.nodes.at(-1).text = '从备份继续编辑';
  r.save();
  const restarted = fixture(Object.fromEntries(r.disk));
  restarted.load();
  L.eq('不覆盖不可解析原文，合法编辑仍可重新读回', [restarted.state.nodes.at(-1).text, restarted.disk.get(MAIN)], ['从备份继续编辑', malformed]);

  const history = {
    executionLog: { [old]: { entries: [{ wfId: 'removed', nodeId: 'gone', text: '历史' }] } },
    weekPlans: { [old]: { rocks: [{ wfId: 'removed', nodeId: 'gone' }] } },
  };
  const p = fixture({ [MAIN]: tree([root]), [META]: { dayNotes: { [dk]: '导入前' } } });
  p.load();
  const empty = full([], history, { archived: true, archivedAt: 1760000000000 });
  await p.importBackupText(JSON.stringify(empty));
  L.eq('完整备份可恢复空的活动项目、归档字段和已删除目标的历史',
    [p.state.nodes, p.read(MAIN).workflows[0].archived, p.read(META).executionLog, p.read(META).weekPlans],
    [[], true, history.executionLog, history.weekPlans]);
  L.eq('完整恢复不混入旧 meta', p.read(META).dayNotes[dk], undefined);
  p.exportBackup();
  const exported = p.download.blob && JSON.parse(await p.download.blob.text());
  L.eq('导出和恢复共用完整备份契约', [exported?.nodes, exported?.workflows[0].archived, exported?.meta.weekPlans], [[], true, history.weekPlans]);
  let written = '';
  await p.writeFile({ queryPermission: async () => 'granted', createWritable: async () => ({
    write: async text => { written = text; }, close: async () => {},
  }) });
  const file = JSON.parse(written || '{}');
  L.eq('文件落盘也保存完整备份而非仅目标树', [file.app, file.nodes, file.meta?.weekPlans], ['goalflow', [], history.weekPlans]);
  const nonEmpty = [root, leaf('due', { deadlineDate: Date.parse('2029-01-02T03:04:05.000Z') })];
  const fileCopy = fixture({ [MAIN]: tree([root]) });
  fileCopy.load();
  const mixed = full(nonEmpty, {});
  mixed.workflows.push({ id: 'wf2', nodes: [{ ...root }, leaf('due')] });
  L.eq('跨项目可复用节点 ID，合法毫秒期限不应因校验丢失', await fileCopy.importBackupText(JSON.stringify(mixed)), true);
  L.truthy('合法毫秒期限重载后仍存在', fileCopy.read(MAIN).workflows[0].nodes[1].deadlineDate);

  const wrongSnapshot = fixture({ [MAIN]: tree([root, leaf('current')]),
    [SNAP]: [{ at: 1, payload: JSON.stringify(full([root])) }, { at: 2, payload: 'not json' }] });
  wrongSnapshot.load();
  await wrongSnapshot.restoreSnapshot(1);
  L.eq('完整备份不能走快照恢复契约', [wrongSnapshot.notice.confirms, wrongSnapshot.state.nodes.at(-1).id], [0, 'current']);
  L.truthy('坏快照报告契约错误', wrongSnapshot.notice.messages.some(m => /快照不能包含完整备份字段/.test(m)));
  wrongSnapshot.pushSnapshot(true);
  L.eq('创建快照不覆盖历史坏快照，且新快照只含目标树',
    [wrongSnapshot.read(SNAP).find(x => x.at === 2).payload, Object.keys(JSON.parse(wrongSnapshot.read(SNAP)[0].payload))],
    ['not json', ['activeWorkflowId', 'workflows']]);

  const s = fixture({ [MAIN]: tree([root, leaf('current')]), [META]: {
    todayListPins: { [old]: ['wf1|current'], [dk]: ['wf1|current', 'wf1|unrelated-old'] },
    tomorrowMit: { wfId: 'wf1', nodeId: 'current', forDate: dk },
    habitStreaks: { 'wf1|current': { cur: 3, log: { [old]: { done: true } } } },
    dayNotes: { [dk]: '保留当前文字' },
  }, [SNAP]: [{ at: 1, payload: JSON.stringify(tree([root, leaf('snapshot')])) }] });
  s.load();
  await s.restoreSnapshot(1);
  const restored = s.read(META);
  L.eq('目标树快照只撤回此替换造成的活跃悬空引用', [restored.tomorrowMit, restored.todayListPins[dk]], [null, ['wf1|unrelated-old']]);
  L.eq('目标树快照不改写历史和当前文字',
    [restored.todayListPins[old], restored.habitStreaks['wf1|current'], restored.dayNotes[dk]],
    [['wf1|current'], { cur: 3, log: { [old]: { done: true } } }, '保留当前文字']);

  const q = fixture({ [MAIN]: tree([root, leaf('before')]), [META]: { dayNotes: { [dk]: '原内容' } } });
  q.load();
  const original = Object.fromEntries(q.disk);
  q.notice.failKey = META;
  await q.importBackupText(JSON.stringify(full([root, leaf('after')], { dayNotes: { [dk]: '新内容' } })));
  L.eq('完整备份落盘失败时恢复内存与各存储键', [q.state.nodes.at(-1).id, Object.fromEntries(q.disk)], ['before', original]);
  L.truthy('完整备份落盘失败时不提示成功', q.notice.messages.some(m => /保存失败|写入失败/.test(m)) && q.notice.messages.every(m => !/已恢复/.test(m)));

  process.exitCode = L.summary('flow-storage-boundaries') ? 1 : 0;
}
main().catch(e => { console.error(e); process.exitCode = 1; });
