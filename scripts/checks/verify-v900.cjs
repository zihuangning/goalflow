/* v9.00：Skyvern 外站自动化文档 + 冒烟脚本在位（不连网）
   运行：node scripts/checks/verify-v900.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const root = L.ROOT;
const doc = path.join(root, 'docs/dev/skyvern-external-flows.md');
const smoke = path.join(root, 'scripts/qa/skyvern/smoke-api.cjs');
const wf = path.join(root, 'scripts/qa/skyvern/workflows/demo-hn-top-post.json');
const ps1 = path.join(root, 'scripts/goalflow-skyvern-setup.ps1');
const testing = fs.readFileSync(path.join(root, 'docs/TESTING.md'), 'utf8');
const explore = fs.readFileSync(path.join(root, 'docs/dev/playwright-mcp-explore.md'), 'utf8');

console.log('== v9.00 Skyvern 外站层 ==');
L.ok('skyvern 文档', fs.existsSync(doc));
L.ok('smoke-api.cjs', fs.existsSync(smoke));
L.ok('demo workflow JSON', fs.existsSync(wf));
L.ok('setup ps1', fs.existsSync(ps1));
L.assertContains('TESTING 5e Skyvern', 'skyvern-external-flows', testing);
L.assertContains('explore 对照 Skyvern', 'Skyvern', explore);

const smokeJs = fs.readFileSync(smoke, 'utf8');
L.assertContains('无 Key skip', 'SKYVERN_API_KEY', smokeJs);
L.assertContains('POST tasks', '/v1/run/tasks', smokeJs);

process.exit(L.summary('verify-v900') ? 1 : 0);