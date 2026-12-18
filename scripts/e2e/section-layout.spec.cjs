const { test, expect } = require('@playwright/test');
const { installScheduleOrderFixtureScript } = require('./lib/schedule-order-fixture.cjs');

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 16, 8));
  await page.addInitScript(installScheduleOrderFixtureScript());
  await page.route(/fonts\.(googleapis|gstatic)\.com/, route => route.abort());
  await page.goto('/index.html');
  await page.waitForSelector('body.is-ready');
});

async function checkSections(page, selectors) {
  const colors = await page.evaluate(list => list.map(selector => {
    const el = document.querySelector(selector);
    if (!el || !el.offsetHeight) throw new Error(`区块不可见：${selector}`);
    const css = getComputedStyle(el);
    return { width: parseFloat(css.borderLeftWidth), edge: css.borderLeftColor, fill: css.backgroundColor };
  }), selectors);
  for (const c of colors) {
    expect.soft(c.width).toBeGreaterThanOrEqual(3);
    expect.soft(c.fill).not.toBe('rgba(0, 0, 0, 0)');
    expect.soft(c.edge).not.toBe(c.fill);
  }
  for (const key of ['edge', 'fill']) {
    expect.soft(new Set(colors.map(c => c[key])).size, selectors.join(',')).toBe(selectors.length);
  }
}

for (const mode of ['light', 'dark']) {
  test(`${mode}：今日与规划按功能分区`, async ({ page, isMobile }) => {
    await page.evaluate(m => { document.documentElement.dataset.mode = m; }, mode);
    await checkSections(page, isMobile
      ? ['.peach-m-card--stream', '.peach-m-card--attn', '#peachExecAll']
      : ['#todayAsideTimeline', '#todayAsideAttn', '.peach-section--exec']);
    await page.evaluate(() => switchView('plan'));
    await checkSections(page, ['#panelInput', '#panelTree']);
  });
}

test('今日、规划、洞察顶部共用未归档项目合计，项目间同 ID 独立计数', async ({ page, isMobile }) => {
  await page.evaluate(() => {
    const b = workflowById('wfB');
    b.nodes[1].id = 't09';
    b.nodes.push(newNode({ id: 'done', parentId: 'rootB', text: '以前完成', done: true, doneAt: Date.now() - 86400000 }));
    state.workflows.push({
      id: 'old', name: '归档', archived: true,
      nodes: [newNode({ id: 'root', parentId: null }), newNode({ id: 't09', parentId: 'root', done: true })],
    });
    afterChange();
  });
  let first;
  for (const wf of ['wfA', 'wfB']) {
    expect(await page.evaluate(id => {
      switchWorkflow(id);
      switchView('today');
      return [state.activeWorkflowId, todayWfFilterId()];
    }, wf)).toEqual([wf, wf]);
    await expect(page.locator('.peach-top-today-n b')).toHaveText('0/4');
    if (isMobile) await page.locator('.peach-top-details summary').tap();
    const leaves = page.locator('.peach-top-leaf');
    await expect(leaves).toBeVisible();
    await expect(leaves).toContainText(/20%.*1\/5/);
    const stats = await page.locator('.peach-top-cap, .peach-top-grade').allTextContents();
    expect(stats).toHaveLength(2);
    if (first) expect(stats).toEqual(first);
    first = stats;
    await page.evaluate(() => switchView('plan'));
    expect(await page.locator('#appTitleSub').textContent()).toContain('2 个项目 · 叶子完成 20%');
    await page.evaluate(() => switchView('insights'));
    expect(await page.locator('#appTitleSub').textContent()).toContain('5 个任务 · 完成 20%');
  }
});

test('窄桌面收起右栏后仍有分区明确的全项目时间流', async ({ page, isMobile }) => {
  test.skip(isMobile, '仅桌面断点');
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(page.locator('#todayAside')).toBeHidden();
  await expect(page.locator('#todayMobileStream .peach-timeline')).toBeVisible({ timeout: 3500 });
  await checkSections(page, ['.peach-m-card--stream', '.peach-m-card--attn', '.peach-section--exec']);
});

test('规划长树由页面滚动，末行可展开且能点到同步按钮', async ({ page, isMobile }) => {
  await page.evaluate(() => {
    switchView('plan');
    for (let i = 0; i < 25; i++) {
      state.nodes.push(newNode({ id: `leaf${i}`, parentId: 'root', text: `规划任务 ${i}` }));
    }
    invalidateTreeCache();
    renderTreeEditor();
  });
  const tree = page.locator('#treeEditor');
  const last = tree.locator('[data-id="leaf24"].trow .trow-more-btn');
  await last.click();
  await expect(last).toHaveAttribute('aria-expanded', 'true');
  for (const [width, height] of isMobile ? [[360, 740], [900, 412]] : [[1280, 800]]) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => tree.evaluate(el => el.scrollHeight - el.clientHeight), { timeout: 2500 }).toBeLessThanOrEqual(1);
    expect(await tree.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await last.click({ trial: true });
    await page.locator('#btnSyncTree').click({ trial: true });
  }
});
