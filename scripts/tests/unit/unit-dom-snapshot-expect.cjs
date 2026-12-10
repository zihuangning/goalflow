/* DOM Story 期望探针（纯函数） */
const L = require('../lib.cjs');
const { checkExpectDom } = require('../../e2e/lib/dom-snapshot.cjs');

const probe = {
  hash: '#/today',
  bodyClasses: ['is-ready', 'today-sub-hub'],
  activeView: 'view-today',
  htmlTheme: 'peach',
  elements: [
    { id: 'todayHubPanel', visible: true },
    { id: 'todayPanel', visible: false },
  ],
  mtabOn: ['plan'],
  peachNavVisible: false,
  mtabVisible: true,
};

L.eq(
  'bodyClassIncludes 命中',
  checkExpectDom(probe, { bodyClassIncludes: ['today-sub-hub'] }).length,
  0,
);
L.eq(
  'navShell mobile',
  checkExpectDom(probe, { navShell: 'mobile' }).length,
  0,
);
L.truthy(
  '缺少 class 时报错',
  checkExpectDom(probe, { bodyClassIncludes: ['missing'] }).length === 1,
);
L.truthy(
  'localStorage 断言',
  checkExpectDom(probe, { localStorage: { 'goalflow.todayWfFilter': 'wfA' } }, {
    'goalflow.todayWfFilter': 'wfB',
  }).length === 1,
);

process.exitCode = L.summary('unit-dom-snapshot-expect') ? 1 : 0;