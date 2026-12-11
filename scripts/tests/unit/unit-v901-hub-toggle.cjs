/* v9.01：今日汇总入口 toggle（再点退回执行，不误改过滤）
   运行：node scripts/tests/unit/unit-v901-hub-toggle.cjs */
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
  dataset: { theme: 'peach', mode: 'light' },
  querySelectorAll: () => [],
  querySelector: () => null,
  removeAttribute() {},
  setAttribute() {},
  addEventListener() {},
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

global.window = {
  matchMedia: () => ({ matches: false }),
};

console.log('== 单元 · v9.01 汇总 toggle ==');

const state = app.__testState();
state.meta = state.meta || {};
state.meta.prefs = state.meta.prefs || {};
state.workflows = [
  { id: 'wfA', name: '甲', archived: false, nodes: [{ id: 'root', text: 'r' }] },
  { id: 'wfB', name: '乙', archived: false, nodes: [{ id: 'root', text: 'r' }] },
];
state.activeWorkflowId = 'wfA';
state.nodes = state.workflows[0].nodes;
app.setTodayWfFilter('wfA');
app.setTodaySubview('hub');
L.truthy('已在 hub', bodyClass.contains('today-sub-hub'));

app.openTodayScheduleHub();
L.truthy('再点退回 exec', !bodyClass.contains('today-sub-hub'));
L.eq('今日过滤不变', app.todayWfFilterId(), 'wfA');

app.openTodayScheduleHub();
L.truthy('再进 hub', bodyClass.contains('today-sub-hub'));
app.openTodayScheduleHub();
L.truthy('再退 exec', !bodyClass.contains('today-sub-hub'));

process.exit(L.summary('unit-v901-hub-toggle') ? 1 : 0);