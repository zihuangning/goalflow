/* 今日改时 → 真实行序 → 刷新仍一致（桌面 + 移动）
   运行：GF_E2E=1 node scripts/e2e/run.cjs */
const { test, expect } = require('@playwright/test');
const { installScheduleOrderFixtureScript } = require('./lib/schedule-order-fixture.cjs');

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

async function ensureExecListVisible(page, testInfo) {
  if (testInfo.project.name !== 'mobile') return;
  await page.evaluate(() => {
    const d = document.querySelector('details.peach-exec-all');
    if (d) d.open = true;
  });
}

async function expandExecRows(page) {
  await page.evaluate(() => {
    document.querySelectorAll('#todaySlots [data-rowmore]').forEach((b) => {
      if (b.getAttribute('aria-expanded') !== 'true') b.click();
    });
  });
}

async function readExecTimes(page) {
  await expandExecRows(page);
  return page.$$eval('#todaySlots .today-row', (rows) => rows.map((r) => {
    const inp = r.querySelector('input.today-time');
    if (inp && inp.value) return inp.value.slice(0, 5);
    const metas = [...r.querySelectorAll('.today-meta')];
    const clock = metas.find((m) => m.textContent.includes('🕐'));
    return clock ? clock.textContent.replace(/🕐\s*/, '').trim().slice(0, 5) : '';
  }).filter(Boolean));
}

async function readStreamTimes(page, testInfo) {
  const sel = testInfo.project.name === 'mobile'
    ? '#todayMobileStream .peach-t-time'
    : '#todayAsideTimeline .peach-t-time';
  return page.$$eval(sel, (els) => els.map((e) => (e.textContent || '').trim().slice(0, 5)));
}

async function readHubTimesForMit(page, testInfo) {
  if (testInfo.project.name === 'mobile') {
    await page.locator('#btnDrawer').click();
    await page.waitForFunction(() => document.body.classList.contains('drawer-open'), null, { timeout: 15000 });
  }
  await page.locator('#sideTodayHub').click();
  await page.waitForSelector('.thub-sched--merged .thub-time', { timeout: 15000 });
  return page.$$eval('.thub-sched--merged .thub-row--merged', (rows) => rows.map((r) => {
    const t = r.querySelector('.thub-time');
    const title = r.querySelector('.thub-t');
    return { time: (t && t.textContent || '').trim().slice(0, 5), text: (title && title.textContent || '').trim() };
  }));
}

async function setStartTime(page, nodeId, hhmm, testInfo) {
  await ensureExecListVisible(page, testInfo);
  await page.evaluate((id) => {
    const row = document.querySelector(`.today-row[data-id="${id}"]`);
    const b = row && row.querySelector('[data-rowmore]');
    if (b && b.getAttribute('aria-expanded') !== 'true') b.click();
  }, nodeId);
  await page.waitForFunction(
    ({ id, wf }) => !!document.querySelector(`input[data-time="${id}"][data-wf="${wf}"]`),
    { id: nodeId, wf: 'wfA' },
    { timeout: 20000 },
  );
  await page.evaluate(({ id, wf, val }) => {
    const el = document.querySelector(`input[data-time="${id}"][data-wf="${wf}"]`);
    if (!el) throw new Error('time input missing ' + id);
    el.value = val;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, { id: nodeId, wf: 'wfA', val: hhmm });
  await page.waitForFunction(
    (t) => {
      try {
        const j = JSON.parse(localStorage.getItem('goalfocus.workflows.v2') || '{}');
        const wf = (j.workflows || []).find((w) => w.id === 'wfA');
        const n = (wf && wf.nodes || []).find((x) => x.id === 't14');
        return !!(n && String(n.time || '').startsWith(t));
      } catch (e) { return false; }
    },
    hhmm.slice(0, 5),
    { timeout: 20000 },
  );
  await page.waitForFunction(
    () => document.body.classList.contains('is-ready'),
    null,
    { timeout: 20000 },
  );
}

test.describe('今日改时与行序', () => {
  test.beforeEach(async ({ page }) => {
    page.on('pageerror', (err) => { console.error('[pageerror]', err.message); });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
    await page.addInitScript(installScheduleOrderFixtureScript());
    await page.goto('/index.html', { waitUntil: 'commit', timeout: 90000 });
  });

  test('改 MIT 14:00→10:30 · 行序与多入口时间一致 · 刷新持久', async ({ page }, testInfo) => {
    test.setTimeout(180000);
    await waitAppBoot(page);
    await dismissRitualModalIfOpen(page);
    await ensureExecListVisible(page, testInfo);

    await expect(page.locator('#todaySlots')).toContainText('MIT十四点');
    await expect(page.locator('#todaySlots')).not.toContainText('乙项目九点三');

    let execTimes = await readExecTimes(page);
    expect(execTimes).toEqual(['09:00', '11:00', '14:00']);

    await setStartTime(page, 't14', '10:30', testInfo);
    execTimes = await readExecTimes(page);
    expect(execTimes).toEqual(['09:00', '10:30', '11:00']);

    const streamTimes = await readStreamTimes(page, testInfo);
    expect(streamTimes).toContain('09:00');
    expect(streamTimes).toContain('10:30');
    expect(streamTimes.indexOf('10:30')).toBeLessThan(streamTimes.indexOf('11:00'));
    if (testInfo.project.name === 'desktop') {
      expect(streamTimes).toContain('09:30');
    }

    if (testInfo.project.name === 'desktop') {
      const hubRows = await readHubTimesForMit(page, testInfo);
      const mitRow = hubRows.find((r) => r.text.includes('MIT十四点'));
      expect(mitRow && mitRow.time).toBe('10:30');
    }

    await page.reload({ waitUntil: 'commit' });
    await waitAppBoot(page);
    await dismissRitualModalIfOpen(page);
    await ensureExecListVisible(page, testInfo);

    execTimes = await readExecTimes(page);
    expect(execTimes).toEqual(['09:00', '10:30', '11:00']);

    const streamAfter = await readStreamTimes(page, testInfo);
    expect(streamAfter.indexOf('10:30')).toBeLessThan(streamAfter.indexOf('11:00'));
  });

  test('在时间流改开始时间不依赖系统弹窗，也不重排其他任务', async ({ page }, testInfo) => {
    await waitAppBoot(page);
    await dismissRitualModalIfOpen(page);
    const stream = page.locator(testInfo.project.name === 'mobile' ? '#todayMobileStream' : '#todayAsideTimeline');
    await stream.locator('[data-stream-id=t14]').click();
    await page.locator('#psTime').click();
    const edit = page.getByLabel('计划开始时间', { exact: true }).filter({ visible: true });
    await expect(edit).toHaveValue('14:00', { timeout: 3000 });
    await edit.fill('10:30');
    await page.getByRole('button', { name: '保存时间' }).click();
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('goalfocus.workflows.v2'))
      .workflows.flatMap(w => w.nodes.filter(n => n.time).map(n => [w.id, n.time]))))
      .toEqual([['wfA', '09:00'], ['wfA', '11:00'], ['wfA', '10:30'], ['wfB', '09:30']]);
  });
});