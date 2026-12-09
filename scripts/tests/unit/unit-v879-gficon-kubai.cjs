/* v8.79：gfIcon 默认 Kubai 线稿
   运行：node scripts/tests/unit/unit-v879-gficon-kubai.cjs */
const L = require('../lib.cjs');
const app = L.requireApp();

console.log('== 单元 · v8.79 gfIcon Kubai ==');

const kubai = app.gfIcon('today');
L.truthy('默认含 kubai 类', kubai.includes('gf-icon--kubai'));
L.truthy('sun 射线 path', kubai.includes('M20.3 12L21 12'));

const legacy = app.gfIcon('today', { legacy: true });
L.truthy('legacy 无 kubai 类', !legacy.includes('gf-icon--kubai'));
L.truthy('legacy 旧太阳', legacy.includes('M12 2v2'));

process.exit(L.summary('unit-v879-gficon-kubai') ? 1 : 0);