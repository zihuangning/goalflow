/* v8.98：UI 自动化补齐 — Story 套件 + storage 预设 + scaffold */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const root = L.ROOT;
L.assertContains('story-suites.json', '"suites"', fs.readFileSync(path.join(root, 'scripts/qa/story-suites.json'), 'utf8'));
L.ok('scaffold-story.cjs', fs.existsSync(path.join(root, 'scripts/qa/scaffold-story.cjs')));

const runner = fs.readFileSync(path.join(root, 'scripts/e2e/lib/story-runner.cjs'), 'utf8');
L.assertContains('filterRunnableBySuite', 'filterRunnableBySuite', runner);
L.assertContains('storage preset boot', 'parseStoragePresetBootToken', runner);

const presets = fs.readFileSync(path.join(root, 'scripts/e2e/lib/e2e-storage-presets.cjs'), 'utf8');
L.assertContains('installStoragePresetScript', 'installStoragePresetScript', presets);

const pack = fs.readFileSync(path.join(root, 'scripts/qa/story-pack-run.cjs'), 'utf8');
L.assertContains('story-pack --suite', '--suite=', pack);

const doc = path.join(root, 'docs/dev/ui-automation-workflow.md');
L.assertContains('ui-automation-workflow 文档', 'Midscene', fs.readFileSync(doc, 'utf8'));

const scaffoldPath = path.join(root, 'scripts/qa/scaffold-story.cjs');
L.ok('scaffold-story.cjs 存在', fs.existsSync(scaffoldPath));

process.exit(L.summary('verify-v898') ? 1 : 0);