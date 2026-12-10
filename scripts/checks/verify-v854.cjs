/* v8.54：P2 smoke 双视口 + P3 Playwright 套件就位
   运行：node scripts/checks/verify-v854.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const smoke = fs.readFileSync(path.join(L.ROOT, 'scripts/checks/smoke-v853.cjs'), 'utf8');
const e2eRun = fs.readFileSync(path.join(L.ROOT, 'scripts/e2e/run.cjs'), 'utf8');
const e2eSpec = fs.readFileSync(path.join(L.ROOT, 'scripts/e2e/today-viewport.spec.cjs'), 'utf8');
const testing = fs.readFileSync(path.join(L.ROOT, 'docs/TESTING.md'), 'utf8');

console.log('== v8.54 P2 smoke ==');
L.assertContains('smoke matchMedia', 'runViewportSuite', smoke);
L.assertContains('smoke 六场景', "summary('smoke-v853')", smoke);

console.log('\n== v8.54 P3 e2e ==');
L.assertContains('GF_E2E 门禁', 'GF_E2E', e2eRun);
L.assertContains('e2e package.json', '@playwright/test', fs.readFileSync(path.join(L.ROOT, 'scripts/e2e/package.json'), 'utf8'));
L.assertContains('双 project', "name: 'desktop'", fs.readFileSync(path.join(L.ROOT, 'scripts/e2e/playwright.config.cjs'), 'utf8'));
L.assertContains('hub 旅程', 'today-sub-hub', e2eSpec);
L.assertContains('E2E base 戳', '.e2e-base', e2eRun);
L.assertContains('移动触控走现用顶栏按钮', '.peach-top-today .peach-top-mood', e2eSpec);
L.assertContains('移动触控检查 40px 下限', 'box.height >= 40 && box.width >= 40', e2eSpec);
L.assertContains('TESTING 文档', 'GF_E2E', testing);

process.exit(L.summary('verify-v854') ? 1 : 0);