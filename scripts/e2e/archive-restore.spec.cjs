const { test, expect } = require('@playwright/test');
const { installScheduleOrderFixtureScript } = require('./lib/schedule-order-fixture.cjs');

test.beforeEach(async ({ page, isMobile }) => {
  await page.setViewportSize({ width: isMobile ? 360 : 900, height: 844 });
  await page.clock.setFixedTime(new Date(2026, 11, 10, 8, 0));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, route => route.abort());
  await page.addInitScript(installScheduleOrderFixtureScript());
  await page.goto('/index.html');
  await expect(page.locator('body')).toHaveClass(/is-ready/);
  await page.evaluate(() => {
    const w = workflowById('wfB');
    w.name = '归档项目' + 'LongName'.repeat(6);
    for (const node of w.nodes) if (node.parentId) node.done = true;
    if (!archiveWorkflow(w.id)) throw Error('预置归档失败');
  });
  await page.locator('#archClose').click();
});

for (const host of ['#wfBar', '#projectsModal']) {
  test(`${host} 已归档项目只读，拒写保留归档并能重试恢复`, async ({ page }) => {
    if (host === '#wfBar') await page.locator('#btnDrawer').click();
    else await page.evaluate(() => openProjectSwitcher());
    const panel = page.locator(host);
    await expect(panel.locator('[data-peach-wf="wfB"], [data-ps-switch="wfB"], [data-ps-edit="wfB"], [data-ps-view="wfB"]')).toHaveCount(0);
    const archive = panel.locator('.wf-archived');
    await expect(archive).toContainText('已归档');
    await archive.getByText(/归档项目LongName/).click();
    await expect(archive.getByText(/乙项目九点三/)).toBeVisible();
    const restore = archive.getByRole('button', { name: /恢复/ });
    expect(await restore.evaluate(b => b.getBoundingClientRect().height)).toBeGreaterThanOrEqual(40);
    expect(await archive.evaluate(el => [el, document.documentElement].every(e => e.scrollWidth <= e.clientWidth + 1))).toBe(true);

    const stamp = await page.evaluate(() => {
      const original = Storage.prototype.setItem;
      window.resumeWrites = () => { Storage.prototype.setItem = original; };
      Storage.prototype.setItem = function (k, v) {
        if (k === 'goalfocus.workflows.v2') throw new DOMException('模拟拒写', 'QuotaExceededError');
        return original.call(this, k, v);
      };
      return workflowById('wfB').archivedAt;
    });
    await restore.click();
    await expect(archive.getByRole('alert')).toContainText('保存失败');
    await expect(restore).toBeVisible();
    expect(await page.evaluate(() => [workflowById('wfB').archived, workflowById('wfB').archivedAt,
      state.activeWorkflowId, state.nodes === workflowById('wfA').nodes, todayWfFilterId()])).toEqual([true, stamp, 'wfA', true, 'wfA']);
    await page.evaluate(() => window.resumeWrites());
    await restore.click();
    await expect(archive).toHaveCount(0);
    await page.reload();
    await expect(page.locator('body')).toHaveClass(/is-ready/);
    expect(await page.evaluate(() => [workflowById('wfB').archived, workflowById('wfB').archivedAt,
      state.activeWorkflowId, todayWfFilterId()])).toEqual([false, null, 'wfA', 'wfA']);
  });
}

test('归档项目不能通过命令切换或改名', async ({ page }) => {
  expect(await page.evaluate(() => [
    switchWorkflow('wfB'), updateWorkflowMeta('wfB', { name: '误改' }),
    state.activeWorkflowId, workflowById('wfB').name.startsWith('归档项目'),
  ])).toEqual([false, false, 'wfA', true]);
});
