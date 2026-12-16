/* v9.10：全栈联调脚本 + 云同步 HTTP 日志
   运行：node scripts/checks/verify-v910.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const root = L.ROOT;
const s = (p) => (fs.existsSync(path.join(root, p)) ? fs.readFileSync(path.join(root, p), 'utf8') : '');

console.log('== v9.10 fullstack test ==');
(fs.existsSync(path.join(root, 'scripts/goalflow-fullstack-test.ps1')) ? L.ok : L.bad)('goalflow-fullstack-test.ps1');
(fs.existsSync(path.join(root, 'scripts/qa/fullstack-test-run.cjs')) ? L.ok : L.bad)('fullstack-test-run.cjs');
(fs.existsSync(path.join(root, 'scripts/e2e/lib/fullstack-boot.cjs')) ? L.ok : L.bad)('fullstack-boot.cjs');
L.assertContains('SPA 云同步请求日志', '__GF_CLOUD_HTTP_LOG__', s('assets/js/gf-model.js'));
L.assertContains('gf_cloud_sync_log', 'gf_cloud_sync_log', s('assets/js/gf-model.js'));
L.assertContains('story-runner 全栈 boot', 'applyFullstackBoot', s('scripts/e2e/lib/story-runner.cjs'));
const expected = ['assets/css/main.css', ...require('../app-scripts.cjs').APP_SCRIPT_PARTS];
const assets = [...s('index.html').matchAll(/(assets\/(?:css|js)\/[^"?]+)\?v=(\d+\.\d+)"/g)];
const versions = assets.map(m => m[2]);
const [major, minor] = (versions[0] || '').split('.').map(Number);
(assets.length === expected.length && expected.every((p, i) => assets[i][1] === p) &&
  new Set(versions).size === 1 && (major > 9 || (major === 9 && minor >= 10))
  ? L.ok : L.bad)('index 资源清单、顺序及版本同步且不低于 v9.10', assets.map(m => m[0]).join(', '));
(fs.existsSync(path.join(root, 'docs/dev/fullstack-test.md')) ? L.ok : L.bad)('docs/dev/fullstack-test.md');
L.assertContains('ui-automation 入口', 'fullstack-test.md', s('docs/dev/ui-automation-workflow.md'));

process.exit(L.summary('verify-v910') ? 1 : 0);