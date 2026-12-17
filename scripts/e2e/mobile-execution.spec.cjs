const { test, expect } = require('@playwright/test');
const { installScheduleOrderFixtureScript } = require('./lib/schedule-order-fixture.cjs');

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', '触屏布局');
  await page.clock.setFixedTime(new Date(2026, 11, 16, 8));
  await page.addInitScript(installScheduleOrderFixtureScript());
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/index.html');
  await page.waitForSelector('body.is-ready');
});

async function fits(locator) {
  await expect(locator).toBeVisible();
  expect(await locator.evaluate(el => el.scrollWidth - el.clientWidth), locator.toString()).toBeLessThanOrEqual(1);
}

test('简洁模式展开执行清单，筛选只作用于任务行，重新渲染不收起', async ({ page }) => {
  const fold = page.locator('#peachExecAll');
  await expect(fold.locator('summary.peach-exec-sum')).toBeVisible({ timeout: 2500 });
  await fold.locator('summary.peach-exec-sum').tap();
  await expect(fold.locator('.today-row')).toHaveCount(3);
  await expect(fold.locator('[data-tl-wf="wfB"]')).toHaveCount(0);
  await expect(fold.locator('[data-add="task"]')).toBeVisible();
  await expect(fold.locator('[data-add="habit"]')).toBeVisible();
  await expect(page.locator('#todayMobileStream [data-stream-id]')).toHaveCount(4);
  await page.evaluate(() => { state.meta.prefs.simpleMode = false; syncSimpleModeClass(); afterChange(); });
  await fits(fold);
  await expect(fold.locator('.today-row').first()).toBeVisible();
  await fold.locator('[data-add="habit"]').tap();
  await expect(page.locator('.modal-mask.show')).toContainText('习惯');
});

test('捕捉后直达收件箱，关注卡和弹窗均可返回实际澄清区，跨项目转任务', async ({ page }) => {
  await page.tap('#mtabCapture');
  await page.fill('#qcInput', '澄清移动端测试');
  await page.tap('#qcAdd');
  const inbox = page.locator('#inboxPanel');
  await expect(page.locator('.modal-mask.show')).toHaveCount(0, { timeout: 2500 });
  await expect(inbox.locator('[data-ibtask]')).toBeInViewport();
  const card = page.locator('#todayMobileStream [data-peach-inbox]');
  await expect(card).toBeVisible();
  await page.tap('#peachOpenHub');
  await expect(inbox).toBeHidden({ timeout: 2000 });
  await page.tap('#thubBackExec');
  await page.evaluate(() => { document.querySelector('#zoneAttention').open = false; });
  await card.tap();
  await expect(inbox.locator('[data-ibtask]')).toBeInViewport();
  await page.tap('#todayMobileStream .peach-attn-more');
  await page.tap('#attnAllInbox');
  await expect(page.locator('.modal-mask.show')).toHaveCount(0);
  await inbox.locator('[data-ibmore]').tap();
  await inbox.locator('[data-ibwf]').selectOption('wfB');
  await inbox.locator('[data-ibtask]').tap();
  await page.reload();
  await page.waitForSelector('body.is-ready');
  expect(await page.evaluate(() => state.workflows.map(w => w.nodes.filter(n => n.text === '澄清移动端测试').length))).toEqual([0, 1]);
  await expect(card).toHaveCount(0);
});

test('跨过移动断点立即切换布局，项目过滤不变', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.locator('#todaySlots.peach-slots')).toBeVisible({ timeout: 2500 });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('#peachExecAll')).toBeVisible();
  await expect(page.locator('#todaySlots .today-row')).toHaveCount(3);
  await expect(page.locator('#todayMobileStream [data-stream-id]')).toHaveCount(4);
});

test('全部完成、晚总结与新增待办的提示互斥', async ({ page }) => {
  const stream = page.locator('#todayMobileStream');
  await page.evaluate(() => {
    for (const [wf, id] of [['wfA', 't09'], ['wfB', 'b0930'], ['wfA', 't11'], ['wfA', 't14']]) {
      if (!setNodeDoneInWorkflow(wf, id, true)) throw Error(id);
    }
    afterChange();
  });
  await expect(stream).toContainText('今日清单已清空');
  await expect(stream).not.toContainText(/先做 MIT|只有 MIT|暂无 MIT/, { timeout: 1500 });
  await expect(page.locator('.peach-top-today-n')).toContainText('4/4 · 100%');
  await page.evaluate(() => { state.meta.dayNotes = { [dateKey()]: '完成' }; afterChange(); });
  await expect(stream).toContainText('今夜已收工');
  await page.evaluate(() => { setNodeDoneInWorkflow('wfA', 't09', false); afterChange(); });
  await expect(stream.locator('[data-stream-id="t09"]')).toBeVisible();
  await expect(stream).not.toContainText('今夜已收工');
});

test('项目日期完整可见，晚总结输入不压缩，短屏脚栏保持可达', async ({ page }) => {
  for (const [width, height] of [[360, 740], [390, 844], [360, 420], [844, 390], [900, 660]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => openWorkflowMetaModal('edit', 'wfA'));
    await fits(page.locator('.modal-mask.show .wfm-body'));
    await expect(page.locator('#wfmSave')).toBeInViewport({ ratio: 1 });
    await page.tap('#wfmCancel');
    await page.evaluate(() => openRitualModal('evening'));
    const note = page.locator('#rtNote');
    await note.tap();
    expect(await note.evaluate(el => el.clientHeight)).toBeGreaterThanOrEqual(44);
    await expect(page.locator('#rtSave')).toBeInViewport({ ratio: 1 });
    await page.tap('#rtClose');
  }
});

test('长名称不挤出时间流、项目抽屉和汇总，主操作触控区域足够', async ({ page }) => {
  await page.evaluate(() => {
    state.workflows[0].name = 'ProjectName'.repeat(6);
    state.nodes[1].text = 'EngineeringReleasePlan'.repeat(4);
    afterChange();
  });
  await fits(page.locator('#todayPanel'));
  const lines = await page.locator('#peachOpenHub').evaluate(el => {
    const r = document.createRange();
    r.selectNodeContents(el);
    return new Set([...r.getClientRects()].map(b => Math.round(b.y))).size;
  });
  expect(lines).toBe(1);
  await expect(page.locator('#todayMobileStream').getByText('需要关注', { exact: true })).toHaveCount(1);
  await page.tap('#btnDrawer');
  await fits(page.locator('.peach-proj-hd').first());
  const checkTargets = async selector => {
    const small = await page.locator(selector).evaluateAll(els => els.filter(el =>
      el.offsetWidth < 44 || el.offsetHeight < 44).map(el => el.className));
    expect(small).toEqual([]);
  };
  await checkTargets('.peach-proj-rank-btn,.peach-proj-edit,[data-peach-po]');
  await page.tap('#btnDrawerClose');
  await page.tap('#peachOpenHub');
  await fits(page.locator('#todayHubPanel .thub-page'));
  await checkTargets('#todayHubPanel .thub-mit button');
});
