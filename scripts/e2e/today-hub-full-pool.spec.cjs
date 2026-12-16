/* T-03 / T-11：今日只看时 hub 仍展示全项目排期；返回执行不丢过滤
   运行：GF_E2E=1 node scripts/e2e/run.cjs */
const { test, expect } = require('@playwright/test');
const { installScheduleOrderFixtureScript } = require('./lib/schedule-order-fixture.cjs');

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

async function openHubFromSide(page, testInfo) {
  if (testInfo.project.name === 'mobile') {
    await page.locator('#btnDrawer').click();
    await page.waitForFunction(
      () => document.body.classList.contains('drawer-open'),
      null,
      { timeout: 15000 },
    );
  }
  await page.locator('#sideTodayHub').click();
  if (testInfo.project.name === 'mobile') {
    await page.locator('#btnDrawerClose').click();
    await expect(page.locator('body')).not.toHaveClass(/drawer-open/);
  }
  await page.waitForSelector('.thub-page', { timeout: 30000 });
}

async function ensureExecListVisible(page, testInfo) {
  if (testInfo.project.name !== 'mobile') return;
  await page.evaluate(() => {
    const d = document.querySelector('details.peach-exec-all');
    if (d) d.open = true;
  });
}

test.describe('今日汇总 hub · 全项目池', () => {
  test.beforeEach(async ({ page }) => {
    page.on('pageerror', (err) => { console.error('[pageerror]', err.message); });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
    await installE2eStorageQuiet(page);
    await page.addInitScript(installScheduleOrderFixtureScript());
    await page.goto('/index.html', { waitUntil: 'commit', timeout: 90000 });
  });

  test('今日只看 wfA · 执行仅甲 · hub 合并排期仍含乙 09:30', async ({ page }, testInfo) => {
    test.setTimeout(120000);
    await waitAppBoot(page);
    await dismissRitualModalIfOpen(page);
    await ensureExecListVisible(page, testInfo);

    await expect(page.locator('#todaySlots')).not.toContainText('乙项目九点三');
    await expect.poll(() => page.evaluate(() => localStorage.getItem('goalflow.todayWfFilter'))).toBe('wfA');

    await openHubFromSide(page, testInfo);
    await expect(page.locator('body')).toHaveClass(/today-sub-hub/);
    await expect(page.locator('.thub-scope-mnemonic')).toContainText('本页汇总全项目');

    const hubTimes = await page.$$eval('.thub-sched--merged .thub-time', (els) => els.map((e) => (e.textContent || '').trim()));
    expect(hubTimes).toContain('09:30');
    expect(hubTimes.indexOf('09:00')).toBeLessThan(hubTimes.indexOf('09:30'));

    await expect(page.locator('.thub-sched--merged')).toContainText('乙项目');
    const tagCount = await page.locator('.thub-sched--merged .thub-wf-tag').count();
    expect(tagCount).toBeGreaterThanOrEqual(2);
  });

  test('hub 返回执行 · 过滤仍是 wfA · 顶栏 pthBackExec 可回', async ({ page }, testInfo) => {
    test.setTimeout(120000);
    await waitAppBoot(page);
    await dismissRitualModalIfOpen(page);
    await openHubFromSide(page, testInfo);

    const pthBack = page.locator('#pthBackExec');
    await expect(pthBack).toBeVisible({ timeout: 15000 });

    await page.locator('#thubBackExec').click();
    await expect(page.locator('body')).not.toHaveClass(/today-sub-hub/);
    await expect.poll(() => page.evaluate(() => localStorage.getItem('goalflow.todayWfFilter'))).toBe('wfA');
    await ensureExecListVisible(page, testInfo);
    await expect(page.locator('#todaySlots')).not.toContainText('乙项目九点三');

    await openHubFromSide(page, testInfo);
    await pthBack.click();
    await expect(page.locator('body')).not.toHaveClass(/today-sub-hub/);
    await expect(page.locator('#todayPanel')).toBeVisible();
    await expect.poll(() => page.evaluate(() => localStorage.getItem('goalflow.todayWfFilter'))).toBe('wfA');
  });
});