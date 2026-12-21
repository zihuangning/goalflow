/* 单元 · 日历导出：无事件提示、定时/期限/循环叶子、完成与父节点排除、跨项目 UID
   运行：node scripts/tests/unit/unit-export-ics.cjs */
const L = require('../lib.cjs');
const storage = new Map();
if (typeof global.localStorage === 'undefined') {
  global.localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key),
  };
}

const app = L.requireApp();
const state = app.__testState();

const toast = {
  innerHTML: '',
  classList: { add() {}, remove() {} },
  querySelector: () => ({ onclick: null }),
};
const downloads = [];
let lastBlob = '';
global.Blob = class Blob {
  constructor(parts) { lastBlob = (parts || []).join(''); }
};
global.URL = { createObjectURL: () => 'blob:goalflow-ics' };

function classListStub() {
  const s = new Set();
  return {
    add: (c) => s.add(c),
    remove: (c) => s.delete(c),
    contains: (c) => s.has(c),
    toggle() {},
  };
}
const els = { toast };
global.document = {
  documentElement: { dataset: { theme: 'peach', mode: 'light' }, classList: classListStub() },
  body: { classList: classListStub(), dataset: {}, appendChild() {} },
  getElementById: (id) => {
    if (els[id]) return els[id];
    const el = {
      id, textContent: '', innerHTML: '', value: '', hidden: false, style: {},
      classList: classListStub(),
      querySelector: () => null, querySelectorAll: () => [],
      addEventListener() {}, removeEventListener() {},
      setAttribute() {}, getAttribute() { return null; },
      appendChild() {}, replaceChildren() {}, focus() {}, click() {},
    };
    els[id] = el;
    return el;
  },
  querySelector: () => null,
  querySelectorAll: () => [],
  createElement: () => ({
    href: '',
    download: '',
    style: {},
    classList: classListStub(),
    setAttribute() {},
    appendChild() {},
    click() { downloads.push({ href: this.href, download: this.download, body: lastBlob }); },
  }),
  addEventListener() {},
};
global.window = global.window || { matchMedia: () => ({ matches: false }) };

console.log('== 单元 · exportICS ==');

function reset(workflows) {
  downloads.length = 0;
  lastBlob = '';
  toast.innerHTML = '';
  state.workflows = workflows;
  state.activeWorkflowId = workflows[0] ? workflows[0].id : null;
  state.nodes = workflows[0] ? workflows[0].nodes : [];
}

function root() {
  return { id: 'r', text: '根', im: 5, ur: 4 };
}
function leaf(partial) {
  return Object.assign({
    parentId: 'r', im: 5, ur: 4, estimateMinutes: 30, done: false,
  }, partial);
}

reset([{ id: 'wfA', name: '甲', archived: false, nodes: [root()] }]);
app.exportICS();
L.eq('没有可导出叶子时不下载', downloads.length, 0);
L.truthy('没有可导出叶子时提示', toast.innerHTML.includes('没有可导出的提醒'));

{
  const timed = leaf({ id: 't1', text: '写周报,初稿', time: '09:30', deadlineDate: '2026-12-22' });
  const due = leaf({ id: 'd1', text: '交材料', deadlineDate: '2026-12-25' });
  const done = leaf({ id: 'x1', text: '已完成', time: '11:00', done: true });
  const parent = leaf({ id: 'p1', text: '父任务', time: '08:00' });
  const child = leaf({ id: 'c1', parentId: 'p1', text: '子叶子', time: '10:00' });
  const other = leaf({ id: 't1', text: '乙侧同号', time: '14:00' });
  reset([
    { id: 'wfA', name: '甲', archived: false, nodes: [root(), timed, due, done, parent, child] },
    { id: 'wfB', name: '乙', archived: false, nodes: [root(), other] },
  ]);
  app.exportICS();
  L.eq('有事件时下载一次', downloads.length, 1);
  const body = downloads[0] && downloads[0].body;
  L.truthy('日历头', body && body.startsWith('BEGIN:VCALENDAR'));
  L.truthy('定时叶子带时刻', body.includes('UID:wfA-t1-t@goalflow.local') && body.includes('DTSTART:'));
  L.truthy('摘要含项目名前缀并转义逗号', body.includes('SUMMARY:[甲] 写周报\\,初稿'));
  L.truthy('期限叶子用日期值', body.includes('UID:wfA-d1-d@goalflow.local') && body.includes('DTSTART;VALUE=DATE:20261225'));
  L.truthy('完成叶子不导出', !body.includes('已完成'));
  L.truthy('有子节点的父任务不导出', !body.includes('UID:wfA-p1-'));
  L.truthy('子叶子导出', body.includes('UID:wfA-c1-t@goalflow.local'));
  L.truthy('跨项目同号叶子用各自项目 UID', body.includes('UID:wfB-t1-t@goalflow.local') && body.includes('SUMMARY:[乙] 乙侧同号'));
  L.truthy('下载文件名是提醒日历', /^goalflow-reminders-\d{4}-\d{2}-\d{2}\.ics$/.test(downloads[0].download));
}

{
  // isRecurringTask：有 recurrence.type，且不是 habit / recur 习惯轨
  const rec = leaf({
    id: 'r1', text: '每周例会', recurrence: { type: 'daily' }, deadlineDate: '2026-12-21',
  });
  L.truthy('夹具被识别为循环任务', app.isRecurringTask(rec));
  reset([{ id: 'wfA', name: '甲', archived: false, nodes: [root(), rec] }]);
  app.exportICS();
  const body = downloads[0] && downloads[0].body;
  L.truthy('无时刻的循环叶子走日期事件', body && body.includes('UID:wfA-r1-r@goalflow.local'));
  L.truthy('循环规则写入 RRULE', body && body.includes('RRULE:FREQ=DAILY'));
}

process.exit(L.summary('unit-export-ics') ? 1 : 0);
