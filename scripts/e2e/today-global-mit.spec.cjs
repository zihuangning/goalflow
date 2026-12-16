const { test, expect } = require('@playwright/test');
const { installScheduleOrderFixtureScript } = require('./lib/schedule-order-fixture.cjs');

test('global-mit：跨项目筛选、汇总专注与完成后对账', async ({ page }, testInfo) => {
  const date = new Date();
  date.setHours(8, 0, 0, 0);
  await page.clock.setFixedTime(date);
  await page.route(/fonts\.(googleapis|gstatic)\.com/, route => route.abort());
  await page.addInitScript(installScheduleOrderFixtureScript());
  await page.goto(`${process.env.GF_BASE_URL || 'http://127.0.0.1:4173'}/index.html`);
  const mobile = testInfo.project.name === 'mobile';
  const stream = page.locator(mobile ? '#todayMobileStream' : '#todayAsideTimeline');
  await expect(stream.locator('[data-stream-id=t09].mit')).toHaveCount(1);
  if (mobile) await page.locator('#btnDrawer').click();
  const picked = page.locator('[data-peach-wf=wfB]');
  await picked.locator('h4').click();
  await expect(picked).toHaveClass(/filt/);
  const outline = await picked.evaluate(card => {
    const style = getComputedStyle(card);
    const edges = ['Top', 'Right', 'Bottom', 'Left'];
    return {
      complete: edges.every(edge => parseFloat(style[`border${edge}Width`]) > 0
        && style[`border${edge}Color`] === style.borderTopColor),
      separate: style.borderTopColor !== getComputedStyle(card, '::before').backgroundColor,
    };
  });
  expect(outline).toEqual({ complete: true, separate: true });
  await expect(stream.locator('[data-stream-id=t09].mit')).toHaveCount(1);
  await expect(page.locator('#todaySlots .today-row[data-id=t09]')).toHaveCount(0);

  if (mobile) {
    await expect(page.locator('body')).not.toHaveClass(/drawer-open/);
    await page.locator('#btnDrawer').click();
  }
  await page.locator('#sideTodayHub').click();
  if (mobile) {
    await page.locator('#btnDrawerClose').click();
    await expect(page.locator('body')).not.toHaveClass(/drawer-open/);
  }
  const mit = page.locator('#todayHubPanel .thub-mit');
  await expect(mit.locator('[data-peach-pomo]')).toHaveAttribute('data-wf', 'wfA');
  await mit.getByRole('button', { name: '专注' }).click();
  await expect(page.locator('#pomoBar')).toBeVisible();
  await expect(page.locator('#pomoBar .pomo-task')).toHaveText('早九点任务');
  await expect.poll(() => page.evaluate(() => [state.pomo.wfId, localStorage.getItem('goalflow.todayWfFilter')])).toEqual(['wfA', 'wfB']);
  await mit.getByRole('button', { name: '标记完成' }).click();
  await expect(mit.locator('[data-peach-pomo]')).toHaveAttribute('data-wf', 'wfB');
  await expect.poll(() => page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('goalfocus.workflows.v2'));
    return saved.workflows.find(w => w.id === 'wfA').nodes.find(n => n.id === 't09').done;
  })).toBe(true);
});

test('晚总结：保持项目筛选时仍能预选另一个项目的同 ID 任务', async ({ page }) => {
  const date = new Date();
  date.setHours(8, 0, 0, 0);
  await page.clock.setFixedTime(date);
  await page.route(/fonts\.(googleapis|gstatic)\.com/, route => route.abort());
  await page.addInitScript(installScheduleOrderFixtureScript());
  await page.goto('/index.html');
  await expect(page.locator('body')).toHaveClass(/is-ready/);
  await page.evaluate(() => {
    state.workflows.find(w => w.id === 'wfB').nodes.find(n => n.id === 'b0930').id = 't09';
    openRitualModal('evening');
  });
  const second = page.locator('input[name=rtMitPick][data-wf=wfB][value=t09]');
  await expect(second).toBeVisible({ timeout: 3000 });
  await second.check();
  await page.locator('#rtSave').click();
  await expect.poll(() => page.evaluate(() => {
    const meta = JSON.parse(localStorage.getItem('goalfocus.meta.v1'));
    return [meta.tomorrowMit.wfId, meta.tomorrowMit.nodeId];
  })).toEqual(['wfB', 't09']);
});

test('执行行：重新渲染也不串到其他项目的同 ID 任务', async ({ page }) => {
  await page.route(/fonts\.(googleapis|gstatic)\.com/, route => route.abort());
  await page.addInitScript(installScheduleOrderFixtureScript());
  await page.goto('/index.html');
  await expect(page.locator('body')).toHaveClass(/is-ready/);
  await page.evaluate(() => {
    state.workflows.find(w => w.id === 'wfB').nodes.find(n => n.id === 'b0930').id = 't09';
    afterChange();
  });
  const first = page.locator('#todaySlots .today-row[data-wf=wfA][data-id=t09]');
  const second = page.locator('#todaySlots .today-row[data-wf=wfB][data-id=t09]');
  await expect(first).toHaveCount(1);
  await first.locator('[data-rowmore]').evaluate(button => button.click());
  await expect(first).toHaveClass(/expanded/);
  await page.evaluate(() => toggleTodayWfFilter('wfB'));
  await expect(second).toHaveCount(1);
  await expect(second).not.toHaveClass(/expanded/, { timeout: 3000 });
});
