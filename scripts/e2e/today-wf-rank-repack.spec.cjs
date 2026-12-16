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
    await page.clock.setFixedTime(new Date(2026, 11, 16, 8, 0));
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
    await expect.poll(() => nodeTime(page, 'wfB', 'b1')).toBe('08:05');
    await expect.poll(() => nodeTime(page, 'wfA', 'a1')).toBe('09:15');
    await expect.poll(() => page.evaluate(() => {
      try {
        const meta = JSON.parse(localStorage.getItem('goalfocus.meta.v1') || '{}');
        return (meta.prefs && meta.prefs.todayWfOrder && meta.prefs.todayWfOrder[0]) || '';
      } catch (e) { return ''; }
    })).toBe('wfB');
  });

  test('只剩一项空闲时重排不抹掉另一项原时刻和提醒', async ({ page }) => {
    await waitAppBoot(page);
    expect(await page.evaluate(async () => {
      const times = () => state.workflows.map(w => [w.nodes[1].time, w.nodes[1].remindAt]);
      const before = times();
      const result = await applyWorkflowTodayOrderMove('wfB', -1, { repack: true, nowMin: 18 * 60 + 30 });
      return [result.moved, result.repacked, JSON.stringify(times()) === JSON.stringify(before)];
    })).toEqual([true, false, true]);
    await expect.poll(() => nodeTime(page, 'wfA', 'a1')).toBe('09:00');
    await expect.poll(() => nodeTime(page, 'wfB', 'b1')).toBe('11:00');
  });

  test('汇总锁定 → 预览取消 → 确认 → 刷新保留，窄屏无横向溢出', async ({ page }, testInfo) => {
    await waitAppBoot(page);
    await dismissRitualModalIfOpen(page);
    const width = testInfo.project.name === 'mobile' ? 360 : 900;
    await page.setViewportSize({ width, height: 800 });
    await page.evaluate(() => { setTodaySubview('hub'); });
    const hub = page.locator('#todayHubPanel');
    await expect(hub.locator('.gf-project-load').first()).toContainText('待做');
    const edit = hub.locator('[data-wf="wfA"][data-hub-time="a1"]');
    await expect(edit).toBeVisible();
    expect((await edit.boundingBox()).height).toBeGreaterThanOrEqual(40);
    await edit.click();
    await page.locator('#sttLock').check();
    await page.locator('#sttSave').click();
    await expect(edit).toHaveText('已锁定');
    const preview = page.locator('#smartModal .gf-confirm-details');
    await hub.locator('#thubPack').click();
    await expect(preview).toContainText('已锁定');
    await expect(preview).toContainText('11:00 → 10:10');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBe(true);
    expect(await preview.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await page.keyboard.press('Escape');
    await expect(preview).toHaveCount(0);
    expect(await nodeTime(page, 'wfB', 'b1')).toBe('11:00');
    await hub.locator('#thubPack').click();
    await page.locator('#cfmOk').click();
    await expect.poll(() => nodeTime(page, 'wfB', 'b1')).toBe('10:10');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitAppBoot(page);
    await page.evaluate(() => { setTodaySubview('hub'); });
    await expect(edit).toHaveText('已锁定');
    expect(await nodeTime(page, 'wfA', 'a1')).toBe('09:00');
  });

  test('顺位写入失败不继续重排，内存和存档顺位不变', async ({ page }) => {
    await waitAppBoot(page);
    expect(await page.evaluate(async () => {
      const write = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === 'goalfocus.meta.v1') throw new DOMException('拒写', 'QuotaExceededError');
        write.call(this, key, value);
      };
      const result = await applyWorkflowTodayOrderMove('wfB', -1, { repack: true });
      return [result.moved, workflowsOrderedForToday()[0].id,
        JSON.parse(localStorage.getItem('goalfocus.meta.v1')).prefs.todayWfOrder[0]];
    })).toEqual([false, 'wfA', 'wfA']);
  });
});