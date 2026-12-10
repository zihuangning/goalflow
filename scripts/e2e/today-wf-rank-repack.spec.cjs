/* T-06：项目 ▲ 顺位 → confirmModal「仅改顺序 / 重新排程」
   运行：GF_E2E=1 node scripts/e2e/run.cjs */
const { test, expect } = require('@playwright/test');
const { installRankRepackFixtureScript } = require('./lib/rank-repack-fixture.cjs');

async function installE2eStorageQuiet(page) {
  await page.addInitScript(() => {
    const pad2 = (n) => (n < 10 ? '0' + n : '' + n);
    const now = new Date();
    const dk = now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate());
    const t = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dow = (t.getDay() + 6) % 7;
    t.setDate(t.getDate() - dow);
    const wk = t.getFullYear() + '-' + pad2(t.getMonth() + 1) + '-' + pad2(t.getDate());
    let meta = {};
    try { meta = JSON.parse(localStorage.getItem('goalfocus.meta.v1') || '{}'); } catch (e) { meta = {}; }
    meta.ritual = Object.assign({}, meta.ritual, { on: false });
    meta.alarmFired = meta.alarmFired || {};
    meta.alarmFired['ritual|' + dk + '|morning'] = true;
    meta.alarmFired['ritual|' + dk + '|evening'] = true;
    meta.alarmFired['weekplan|' + wk] = true;
    localStorage.setItem('goalfocus.meta.v1', JSON.stringify(meta));
  });
}

async function dismissRitualModalIfOpen(page) {
  const mask = page.locator('#ritualModal.show');
  if ((await mask.count()) === 0) return;
  const close = mask.locator('#rtClose, #wpClose, #wpCancel, #ccClose').first();
  if (await close.count()) await close.click();
  await expect(mask).toHaveCount(0, { timeout: 8000 });
}

async function waitAppBoot(page) {
  await page.waitForFunction(
    () => document.body && document.body.classList.contains('is-ready'),
    null,
    { timeout: 90000 },
  );
}

async function ensureWfBarVisible(page, testInfo) {
  if (testInfo.project.name !== 'mobile') return;
  await page.locator('#btnDrawer').click();
  await page.waitForFunction(
    () => document.body.classList.contains('drawer-open'),
    null,
    { timeout: 15000 },
  );
}

async function nodeTime(page, wfId, nodeId) {
  return page.evaluate(({ wf, nid }) => {
    try {
      const j = JSON.parse(localStorage.getItem('goalfocus.workflows.v2') || '{}');
      const w = (j.workflows || []).find((x) => x.id === wf);
      const n = (w && w.nodes || []).find((x) => x.id === nid);
      return n && n.time ? String(n.time).slice(0, 5) : '';
    } catch (e) { return ''; }
  }, { wf: wfId, nid: nodeId });
}


async function clickRankUp(page, wfId) {
  const btn = page.locator(`[data-peach-rank-up="${wfId}"]`);
  await btn.scrollIntoViewIfNeeded();
  await btn.click();
}

test.describe('今日项目顺位 confirm', () => {
  test.beforeEach(async ({ page }) => {
    page.on('pageerror', (err) => { console.error('[pageerror]', err.message); });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
    await installE2eStorageQuiet(page);
    await page.addInitScript(installRankRepackFixtureScript());
    await page.goto('/index.html', { waitUntil: 'commit', timeout: 90000 });
  });

  test('▲ 乙项目 · 仅改顺序 → 时间不动 · 顺位 #1', async ({ page }, testInfo) => {
    test.setTimeout(120000);
    await waitAppBoot(page);
    await dismissRitualModalIfOpen(page);
    await ensureWfBarVisible(page, testInfo);

    await expect(page.locator('[data-peach-wf="wfB"] .peach-proj-rank')).toContainText('#2');

    await clickRankUp(page, 'wfB');
    const modal = page.locator('#smartModal.show');
    await expect(modal).toBeVisible({ timeout: 15000 });
    await expect(modal).toContainText('调整今日排期顺序');
    await modal.locator('#cfmCancel').click();
    await expect(modal).toHaveCount(0);

    await expect(page.locator('[data-peach-wf="wfB"] .peach-proj-rank')).toContainText('#1');
    await expect.poll(() => nodeTime(page, 'wfA', 'a1')).toBe('09:00');
    await expect.poll(() => nodeTime(page, 'wfB', 'b1')).toBe('11:00');
  });

  test('▲ 乙项目 · 重新排程 → 顺位 #1 且两项目时刻均被重算', async ({ page }, testInfo) => {
    test.setTimeout(120000);
    await waitAppBoot(page);
    await dismissRitualModalIfOpen(page);
    await ensureWfBarVisible(page, testInfo);

    await clickRankUp(page, 'wfB');
    const modal = page.locator('#smartModal.show');
    await expect(modal).toBeVisible({ timeout: 15000 });
    await modal.locator('#cfmOk').click();
    await expect(modal).toHaveCount(0);

    await expect(page.locator('[data-peach-wf="wfB"] .peach-proj-rank')).toContainText('#1');
    await expect.poll(() => nodeTime(page, 'wfB', 'b1')).not.toBe('11:00');
    await expect.poll(() => nodeTime(page, 'wfA', 'a1')).not.toBe('09:00');
    await expect.poll(() => nodeTime(page, 'wfB', 'b1')).not.toBe('');
    await expect.poll(() => nodeTime(page, 'wfA', 'a1')).not.toBe('');
    await expect.poll(() => page.evaluate(() => {
      try {
        const meta = JSON.parse(localStorage.getItem('goalfocus.meta.v1') || '{}');
        return (meta.prefs && meta.prefs.todayWfOrder && meta.prefs.todayWfOrder[0]) || '';
      } catch (e) { return ''; }
    })).toBe('wfB');
  });
});