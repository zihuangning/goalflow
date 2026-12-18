const { test, expect } = require('@playwright/test');
const { installScheduleOrderFixtureScript } = require('./lib/schedule-order-fixture.cjs');

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 16, 8));
  await page.addInitScript(installScheduleOrderFixtureScript());
  await page.route(/fonts\.(googleapis|gstatic)\.com/, route => route.abort());
  await page.goto('/index.html');
  await page.waitForSelector('body.is-ready');
  await page.evaluate(() => {
    state.nodes[1].text = '长任务说明'.repeat(35) + 'LongTitle'.repeat(12);
    invalidateTreeCache();
  });
});

// 只滚动正文。不能让 click 自动滚动到屏幕外的元素，掩盖被脚栏盖住的问题。
async function checkEnd(page, bodySelector, endSelector, button) {
  const body = page.locator('.modal-mask.show ' + bodySelector);
  await expect(body).toBeVisible();
  await body.evaluate(el => Promise.all(el.closest('.modal').getAnimations().map(a => a.finished)));
  const metrics = await body.evaluate((el, last) => {
    el.scrollTop = el.scrollHeight;
    const target = last ? el.querySelector(last) : el.lastElementChild;
    const box = el.getBoundingClientRect();
    const r = target.getBoundingClientRect();
    const foot = el.parentElement.querySelector('.modal-foot').getBoundingClientRect();
    return {
      clipped: Math.round(r.bottom - Math.min(foot.top, box.bottom, innerHeight)),
      overflow: el.scrollWidth - el.clientWidth,
      height: r.height,
      visible: target.contains(document.elementFromPoint(r.left + r.width / 2, r.bottom - 4)),
    };
  }, endSelector);
  expect.soft(metrics.clipped, bodySelector).toBeLessThanOrEqual(1);
  expect.soft(metrics.overflow, bodySelector).toBeLessThanOrEqual(1);
  expect.soft(metrics.visible, bodySelector).toBe(true);
  if (endSelector === '#rtNote') expect.soft(metrics.height).toBeGreaterThanOrEqual(56);
  await expect(page.locator(button)).toBeInViewport({ ratio: 1 });
  await page.locator(button).click({ trial: true });
}

test('长任务的操作层、晚总结和晨计划均能滚到最后一项', async ({ page, isMobile }) => {
  for (const [width, height] of isMobile ? [[360, 740], [844, 390]] : [[1280, 600]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => openPeachStreamSheet('wfA', 't09'));
    await checkEnd(page, '.modal-body', '#psDone', '#psCancel');
    await page.click('#psCancel');
    await page.evaluate(() => openRitualModal('evening'));
    await checkEnd(page, '.rt-body', '#rtNote', '#rtSave');
    await page.click('#rtClose');
    await page.evaluate(() => openRitualModal('morning'));
    await checkEnd(page, '.rt-body', null, '#rtAdjust');
    await page.click('#rtClose');
  }
});

test('短屏展开全部设置、项目编辑后可读到末行，主操作保持可点', async ({ page, isMobile }) => {
  await page.setViewportSize(isMobile ? { width: 360, height: 420 } : { width: 1280, height: 480 });
  await page.evaluate(() => {
    openSettingsModal();
    document.querySelectorAll('#settingsModal details').forEach(d => { d.open = true; });
  });
  await checkEnd(page, '.set-body', null, '#setSave');
  await page.click('#setCancel');
  await page.evaluate(() => openWorkflowMetaModal('edit', 'wfA'));
  await checkEnd(page, '.wfm-body', null, '#wfmSave');
});
