/**
 * 全量探索：五视图枚举控件 → 安全点击/填表 → 每步截图 → manifest.json
 * 卡死对策：单步硬超时、强制清遮罩、跳过大型弹窗入口、默认视口截图（非 fullPage）
 */
const fs = require('fs');
const path = require('path');
const { test } = require('@playwright/test');
const { interactiveInventoryPageFn } = require('./lib/interactive-inventory.cjs');
const { exploreClickAllowed, slug } = require('./lib/explore-safety.cjs');
const {
  suppressRitualModal,
  prepareView,
  dismissBlockingUi,
  hardRecoverToRoute,
  attachProbe,
  resolveLocator,
  withTimeout,
  takeStepScreenshot,
  STEP_MS,
} = require('./lib/explore-page-helpers.cjs');

const BASE = process.env.GF_BASE_URL || 'http://127.0.0.1:4173';
const ROUTES = [
  { hash: '#/today', name: 'today' },
  { hash: '#/plan', name: 'plan' },
  { hash: '#/insights', name: 'insights' },
  { hash: '#/history', name: 'history' },
  { hash: '#/ai', name: 'ai' },
];
const OUT_ROOT = path.join(__dirname, 'artifacts', 'full-explore');
const SAMPLE_TEXT = '探索测试_' + Date.now();
const MAX_PER_VIEW = +(process.env.GF_EXPLORE_MAX_PER_VIEW || 0) || Infinity;

function saveManifest(outDir, manifest) {
  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
}

test.describe('全量探索 crawl', () => {
  test('点击/填表 + 逐步截图', async ({ page }, testInfo) => {
    test.setTimeout(60 * 60 * 1000);
    const proj = testInfo.project.name;
    const outDir = path.join(OUT_ROOT, proj);
    const stepsDir = path.join(outDir, 'steps');
    fs.mkdirSync(stepsDir, { recursive: true });

    const manifest = {
      project: proj,
      base: BASE,
      capturedAt: new Date().toISOString(),
      sampleText: SAMPLE_TEXT,
      stepTimeoutMs: STEP_MS,
      routes: [],
      steps: [],
      skipped: [],
    };

    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await suppressRitualModal(page);
    const probe = attachProbe(page);

    for (const route of ROUTES) {
      const routeRec = { hash: route.hash, name: route.name, actions: 0 };
      await prepareView(page, BASE, route.hash);
      const inv = await page.evaluate(interactiveInventoryPageFn);
      const items = (inv.items || []).filter(it => !it.inModal);
      const baseline = path.join(stepsDir, `${route.name}_00-baseline.png`);
      await takeStepScreenshot(page, baseline);
      manifest.steps.push({
        route: route.name,
        index: 0,
        action: 'baseline',
        label: '(baseline)',
        screenshot: path.relative(path.join(__dirname, '..', '..'), baseline).replace(/\\/g, '/'),
        ok: true,
      });
      saveManifest(outDir, manifest);

      let n = 0;
      for (let i = 0; i < items.length && n < MAX_PER_VIEW; i++) {
        const item = items[i];
        const decision = exploreClickAllowed(item);
        if (!decision.allow) {
          manifest.skipped.push({ route: route.name, item, reason: decision.reason });
          continue;
        }

        probe.pageErrors.length = 0;
        probe.consoleErrors.length = 0;
        const stepIndex = String(n + 1).padStart(3, '0');
        const fileSlug = slug(`${item.kind}-${item.label || item.id}`, 40);
        const shotRel = path.join('scripts', 'e2e', 'artifacts', 'full-explore', proj, 'steps', `${route.name}_${stepIndex}-${fileSlug}.png`);
        const shotAbs = path.join(__dirname, 'artifacts', 'full-explore', proj, 'steps', `${route.name}_${stepIndex}-${fileSlug}.png`);

        const step = {
          route: route.name,
          index: n + 1,
          kind: item.kind,
          label: item.label,
          id: item.id,
          selector: item.selector,
          mode: decision.mode,
          screenshot: shotRel.replace(/\\/g, '/'),
          ok: false,
          error: null,
          stuckRecovered: false,
          pageErrors: [],
          consoleErrors: [],
        };

        try {
          await withTimeout((async () => {
            await prepareView(page, BASE, route.hash);
            const loc = resolveLocator(page, item);
            if (!loc || (await loc.count()) === 0) throw new Error('locator not found');
            await loc.scrollIntoViewIfNeeded({ timeout: 4000 }).catch(() => {});
            if (decision.mode === 'fill') {
              await loc.click({ timeout: 5000 });
              await loc.fill(SAMPLE_TEXT, { timeout: 5000 });
            } else {
              await loc.click({ timeout: 5000 });
            }
            await page.waitForTimeout(350);
            await dismissBlockingUi(page);
            await takeStepScreenshot(page, shotAbs);
          })(), STEP_MS, `${route.name}:${item.label || item.id}`);
          step.ok = true;
          n++;
          routeRec.actions++;
        } catch (e) {
          step.error = String(e.message || e);
          try {
            await hardRecoverToRoute(page, BASE, route.hash);
            step.stuckRecovered = true;
            await takeStepScreenshot(page, shotAbs);
          } catch (e2) {
            step.error += ` | recover: ${e2.message || e2}`;
          }
        }
        step.pageErrors = [...probe.pageErrors];
        step.consoleErrors = [...probe.consoleErrors];
        manifest.steps.push(step);
        saveManifest(outDir, manifest);
      }
      routeRec.inventoryCount = items.length;
      routeRec.executed = n;
      manifest.routes.push(routeRec);
      saveManifest(outDir, manifest);
    }

    test.info().attach('manifest.json', { path: path.join(outDir, 'manifest.json'), contentType: 'application/json' });
  });
});