/* v8.67：earliestTimedTodayCandidate 取最早 plan time */
const path = require('path');
const L = require(path.join(__dirname, '../../checks/lib.cjs'));

const hmToMin = (hm) => {
  const p = String(hm || '').split(':');
  return (+p[0] || 0) * 60 + (+p[1] || 0);
};

const ctx = L.buildCtx(['earliestTimedTodayCandidate'], { hmToMin });
const earliest = ctx.earliestTimedTodayCandidate;

const pool = [
  { node: { id: 'b', time: '13:00', done: false }, wfId: 'w1' },
  { node: { id: 'a', time: '11:00', done: false }, wfId: 'w1' },
  { node: { id: 'c', time: '09:30', done: true }, wfId: 'w1' },
];
const pick = earliest(pool);
if (!pick || pick.node.id !== 'a') {
  console.error('FAIL: expected 11:00 node a, got', pick && pick.node && pick.node.id);
  process.exit(1);
}

const none = earliest([{ node: { id: 'x', done: false }, wfId: 'w1' }]);
if (none !== null) {
  console.error('FAIL: expected null without time');
  process.exit(1);
}

console.log('OK unit-v867-mobile-mit-time');