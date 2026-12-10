/* v8.90 flow 场景 JSON ↔ flow 套件双射守卫
   运行：node scripts/checks/verify-v890.cjs */
const L = require('./lib.cjs');
const { validateScenarios } = require('../qa/validate-scenarios.cjs');

console.log('== v8.90 flow 场景 JSON ==');

const r = validateScenarios(L.ROOT);
if (r.ok) {
  L.ok(`场景 JSON 与 flow 套件一一对应（${r.jsonFiles.length}）`);
} else {
  r.errors.forEach((msg) => L.bad(msg));
}

process.exit(L.summary('verify-v890') ? 1 : 0);