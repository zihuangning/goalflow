/**
 * 探索性：各视图枚举可点击/表单控件 + 全页截图 + JSON 报告（不进默认 GF_E2E 全量，文件名非 *.spec.cjs）
 *
 * PowerShell:
 *   cd e:\selfwork\goalflow\scripts\e2e
 *   node ..\..\scripts\e2e\serve-once.cjs   # 或 GF_E2E=1 node run.cjs 会自带静态服
 *   $env:GF_BASE_URL='http://127.0.0.1:4173'; npx playwright test explore-interactives.manual.cjs --config playwright.config.cjs --project=desktop
 *
 * 报告：scripts/e2e/artifacts/explore-interactives/{desktop|mobile}/
 */
const fs = require('fs');
const path = require('path');
const { test } = require('@playwright/test');
const { interactiveInventoryPageFn } = require('./lib/interactive-inventory.cjs');

const BASE = process.env.GF_BASE_URL || 'http://127.0.0.1:4173';
const ROUTES = ['#/today', '#/plan', '#/insights', '#/history', '#/ai'];
const OUT_ROOT = path.join(__dirname, 'artifacts', 'explore-interactives');

async function suppressRitualModal(page) {
  await page.addInitScript(() => {
    const pad = n => (n < 10 ? '0' + n : '' + n);
    const now = new Date();
    const dk = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
    let meta = {};
    try { meta = JSON.parse(localStorage.getItem('goalfocus.meta.v1') || '{}'); } catch (e) { meta = {}; }
    meta.ritual = Object.assign({}, meta.ritual, { on: false });
    meta.onboarded = true;
    meta.alarmFired = meta.alarmFired || {};
    meta.alarmFired['ritual|' + dk + '|morning'] = true;
    meta.alarmFired['ritual|' + dk + '|evening'] = true;
    localStorage.setItem('goalfocus.meta.v1', JSON.stringify(meta));
  });
}

async function waitBoot(page) {
  await page.waitForFunction(
    () => document.body && document.body.classList.contains('is-ready'),
    null,
    { timeout: 90000 }
  );
}

test.describe('探索 · 交互控件清单', () => {
  test('各 hash 视图 inventory + 截图', async ({ page }, testInfo) => {
    const proj = testInfo.project.name;
    const outDir = path.join(OUT_ROOT, proj);
    fs.mkdirSync(outDir, { recursive: true });
    const report = { project: proj, base: BASE, capturedAt: new Date().toISOString(), views: [] };

    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await suppressRitualModal(page);
    await page.goto(`${BASE}/index.html`, { waitUntil: 'commit', timeout: 60000 });
    await waitBoot(page);

    if (proj === 'mobile') {
      const drawer = page.locator('#btnDrawer');
      if (await drawer.isVisible().catch(() => false)) {
        await drawer.click();
        await page.waitForFunction(() => document.body.classList.contains('drawer-open'), null, { timeout: 10000 });
      }
    }

    for (const hash of ROUTES) {
      await page.goto(`${BASE}/index.html${hash}`, { waitUntil: 'commit', timeout: 60000 });
      await waitBoot(page);
      await page.waitForTimeout(400);
      const slug = hash.replace('#/', '') || 'root';
      const inv = await page.evaluate(interactiveInventoryPageFn);
      const shot = path.join(outDir, `${slug}.png`);
      await page.screenshot({ path: shot, fullPage: true });
      let ariaSnap = '';
      try {
        ariaSnap = await page.locator('body').ariaSnapshot({ timeout: 15000 });
      } catch (e) {
        ariaSnap = `# ariaSnapshot failed: ${e.message}`;
      }
      const snapPath = path.join(outDir, `${slug}-snapshot.yaml`);
      fs.writeFileSync(snapPath, ariaSnap, 'utf8');
      report.views.push({
        hash,
        slug,
        screenshot: path.relative(path.join(__dirname, '..', '..'), shot),
        ariaSnapshot: path.relative(path.join(__dirname, '..', '..'), snapPath),
        inventory: inv,
      });
    }

    const jsonPath = path.join(outDir, 'inventory.json');
    fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2), 'utf8');
    test.info().attach('inventory.json', { path: jsonPath, contentType: 'application/json' });
  });
});