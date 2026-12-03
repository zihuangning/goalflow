/* v8.59：今日汇总态点项目 → 退出 hub 并应用过滤
   运行：node scripts/tests/unit/unit-v859-hub-filter-exit.cjs */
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

function classListStub() {
  const s = new Set();
  return {
    add: (c) => s.add(c),
    remove: (c) => s.delete(c),
    toggle: (c, on) => {
      if (typeof on === 'boolean') { if (on) s.add(c); else s.delete(c); return on; }
      if (s.has(c)) { s.delete(c); return false; }
      s.add(c); return true;
    },
    contains: (c) => s.has(c),
  };
}

const bodyClass = classListStub();
const hubEl = {
  _hidden: true,
  removeAttribute(n) { if (n === 'hidden') this._hidden = false; },
  setAttribute(n) { if (n === 'hidden') this._hidden = true; },
  innerHTML: '',
  querySelectorAll: () => [],
  querySelector: () => null,
};
const sideBtn = { classList: classListStub() };
const noopEl = () => ({
  classList: classListStub(),
  style: {},
  hidden: false,
  innerHTML: '',
  textContent: '',
  value: '',
  checked: false,
  dataset: {},
  querySelectorAll: () => [],
  querySelector: () => null,
  removeAttribute() {},
  setAttribute() {},
  addEventListener() {},
  removeEventListener() {},
  appendChild() {},
  focus() {},
  click() {},
});

global.document = {
  body: { classList: bodyClass, dataset: {}, appendChild() {} },
  documentElement: { dataset: { theme: 'peach', mode: 'light' }, classList: classListStub() },
  getElementById: (id) => {
    if (id === 'todayHubPanel') return hubEl;
    if (id === 'sideTodayHub') return sideBtn;
    return noopEl();
  },
  querySelector: () => null,
  querySelectorAll: () => [],
  createElement: () => noopEl(),
  addEventListener() {},
};

console.log('== 单元 · v8.59 汇总后点项目退出 hub ==');

state.meta = state.meta || {};
state.meta.prefs = state.meta.prefs || {};
state.workflows = [
  { id: 'wfA', name: '甲', archived: false, nodes: [{ id: 'root', text: 'r' }] },
  { id: 'wfB', name: '乙', archived: false, nodes: [{ id: 'root', text: 'r' }] },
];
state.activeWorkflowId = 'wfA';
state.nodes = state.workflows[0].nodes;
app.clearTodayWfFilter();

app.setTodaySubview('hub');
L.truthy('进入汇总 body 类', bodyClass.contains('today-sub-hub'));
L.truthy('汇总面板可见', !hubEl._hidden);

app.toggleTodayWfFilter('wfB');
L.truthy('退出汇总 body 类', !bodyClass.contains('today-sub-hub'));
L.eq('过滤到乙', app.todayWfFilterId(), 'wfB');
L.truthy('汇总面板隐藏', hubEl._hidden);

app.toggleTodayWfFilter('wfB');
L.eq('再点同一项目仍保持过滤', app.todayWfFilterId(), 'wfB');
L.truthy('仍留在 exec', !bodyClass.contains('today-sub-hub'));

process.exit(L.summary('unit-v859-hub-filter-exit') ? 1 : 0);
