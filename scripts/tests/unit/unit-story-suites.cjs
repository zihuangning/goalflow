/* Story 套件过滤 */
const path = require('path');
const L = require('../lib.cjs');
const { filterRunnableBySuite, listStorySuiteIds } = require('../../qa/lib/story-suites.cjs');
const { resolveRunnableStoryFiles } = require('../../e2e/lib/story-runner.cjs');

const ROOT = L.ROOT;
const all = resolveRunnableStoryFiles(ROOT, { suite: 'full' });
L.truthy('catalog 有 runnable', all.length >= 40);

const smoke = filterRunnableBySuite(ROOT, all, { suite: 'smoke' });
L.truthy('smoke 套件非空', smoke.length >= 5);
L.truthy('smoke 少于全量', smoke.length < all.length);

const ids = listStorySuiteIds(ROOT);
L.truthy('含 smoke 套件', ids.includes('smoke'));

let threw = false;
try {
  filterRunnableBySuite(ROOT, all, { suite: 'no-such-suite' });
} catch (e) {
  threw = true;
}
L.truthy('未知套件抛错', threw);

process.exitCode = L.summary('unit-story-suites') ? 1 : 0;