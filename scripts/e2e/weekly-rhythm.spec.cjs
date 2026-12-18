const { test, expect } = require('@playwright/test');
const { installScheduleOrderFixtureScript } = require('./lib/schedule-order-fixture.cjs');

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 14, 9));
  await page.addInitScript(installScheduleOrderFixtureScript());
  await page.route(/fonts\.(googleapis|gstatic)\.com/, route => route.abort());
  await page.goto('/index.html');
  await page.waitForSelector('body.is-ready');
});

test('汇总 → 晨计划 → 本周重点：关遮罩，退出汇总，定位可操作工作区', async ({ page }) => {
  await page.evaluate(() => { setTodaySubview('hub'); openRitualModal('morning'); });
  await page.click('#rtWeekPlan');
  await expect(page.locator('#ritualModal')).toBeHidden({ timeout: 1500 });
  await expect(page.locator('#todayHubPanel')).toBeHidden();
  await expect(page.locator('#weekPlanPanel')).toBeInViewport();
  await page.click('#wpCancel');
  await page.evaluate(() => { setTodaySubview('hub'); openWeekPlan(); });
  await expect(page.locator('#wpSave')).toBeVisible();
});

test('重点和意图往返保留，拒写回滚承诺与提醒标记，重试成功', async ({ page }) => {
  await page.evaluate(() => {
    delete state.meta.alarmFired['weekplan|' + weekKey()];
    openWeekPlan();
  });
  const first = page.locator('#weekPlanPanel input[data-rock]').first();
  await first.check();
  await page.click('#wpSave');
  await page.fill('#ccIntent', '优先完成这项');
  await page.click('#ccBack');
  await expect(first).toBeChecked({ timeout: 1500 });
  await page.click('#wpSave');
  await expect(page.locator('#ccIntent')).toHaveValue('优先完成这项');
  await page.evaluate(() => {
    const set = Storage.prototype.setItem;
    window.resumeWrites = () => { Storage.prototype.setItem = set; };
    Storage.prototype.setItem = function (key, value) {
      if (key === 'goalfocus.meta.v1') throw Error('模拟拒写');
      set.call(this, key, value);
    };
  });
  await page.click('#ccCommit');
  expect(await page.evaluate(() => [!!state.meta.weekPlans[weekKey()], !!state.meta.alarmFired['weekplan|' + weekKey()]])).toEqual([false, false]);
  await expect(page.locator('#ccIntent')).toHaveValue('优先完成这项');
  await page.evaluate(() => window.resumeWrites());
  await page.click('#ccCommit');
  await page.reload();
  await page.waitForSelector('body.is-ready');
  await page.evaluate(() => openWeekPlan());
  await expect(first).toBeChecked();
  await page.click('#wpSave');
  await expect(page.locator('#ccIntent')).toHaveValue('优先完成这项');
});

test('周月季分别保留输入、勾选和当前步骤，取消后不残留草稿', async ({ page }) => {
  await page.evaluate(() => openWeekReview());
  const next = page.locator('#reviewWorkspace textarea[data-k="next"]');
  const pause = page.locator('[data-k="pause_done"]');
  for (const cycle of ['week', 'month', 'quarter']) {
    await page.click(`[data-cycle="${cycle}"]`);
    await page.click('[data-tab="ritual"]');
    if (cycle === 'week') await pause.check();
    await next.fill(cycle);
  }
  for (const cycle of ['month', 'quarter', 'week']) {
    await page.click(`[data-cycle="${cycle}"]`);
    await expect(next).toHaveValue(cycle, { timeout: 1500 });
    await expect(next).toBeVisible();
  }
  await expect(pause).toBeChecked();
  await page.click('#wrCancel');
  await page.evaluate(() => openWeekReview());
  await expect(next).toHaveValue('');
});

test('周一周计划与晨提醒依次出现，晚提醒不覆盖正在编辑的晨计划', async ({ page }) => {
  await page.evaluate(() => {
    state.meta.ritual = { on: true, morning: '08:00', evening: '20:00' };
    state.meta.alarmFired = {};
    tickRitualAlarms();
    tickRitualAlarms();
  });
  await expect(page.locator('#weekPlanPanel')).toBeVisible();
  await expect(page.locator('#ritualModal')).toBeHidden({ timeout: 1500 });
  await page.click('#wpCancel');
  await page.evaluate(() => tickRitualAlarms());
  await page.fill('#rtIfThen', '草稿仍在');
  await page.clock.setFixedTime(new Date(2026, 11, 14, 21));
  await page.evaluate(() => tickRitualAlarms());
  await expect(page.locator('#rtIfThen')).toHaveValue('草稿仍在');
  await page.click('#rtClose');
  await page.evaluate(() => tickRitualAlarms());
  await expect(page.locator('#rtSave')).toBeVisible();
  await page.fill('#rtNote', '晚总结留档');
  await page.click('#rtSave');
  await expect(page.locator('#ritualModal')).toBeHidden();
  expect(await page.evaluate(() => state.meta.dayNotes[dateKey()])).toBe('晚总结留档');
});

test('周计划覆盖全部项目，排期与期限独立，保留已完成重点与回顾快照', async ({ page }) => {
  await page.evaluate(() => {
    const b = workflowById('wfB');
    b.nodes[1].id = 't09';
    b.nodes[1].time = '';
    b.nodes[1].planDate = '2026-12-20T18:00';
    setNodeDeadline(b.nodes[1], '2026-12-15');
    b.nodes.push(newNode({ id: 'later', parentId: 'rootB', text: '下周排期', planDate: '2026-12-21' }));
    b.nodes.push(newNode({ id: 'blocked', parentId: 'rootB', text: '阻塞项', status: 'blocked' }));
    const a = nodeInWorkflow('wfA', 't09');
    a.done = true;
    a.doneAt = Date.now();
    const rocks = [{ wfId: 'wfA', nodeId: a.id, text: a.text }];
    state.meta.weekPlans[weekKey()] = { intent: '原意图', rocks, rocksDoneSnapshot: rocksDoneSnapshot(rocks) };
    openWeekPlan();
  });
  const panel = page.locator('#weekPlanPanel');
  await expect(panel.locator('.gf-week-project')).toHaveCount(2, { timeout: 1600 });
  await expect(panel.locator('.gf-week-overview')).toContainText('已安排未完成 3 项');
  expect(await page.evaluate(() => weekPlanFeasibility().est)).toBe(45);
  const b = panel.locator('[data-wf="wfB"]');
  await expect(b).toContainText('12-20');
  await expect(b).toContainText('12-15');
  await expect(b.locator('input[data-rock]')).toHaveCount(1);
  await b.locator('input[data-rock]').check();
  await page.click('#wpSave');
  await expect(page.locator('#ccIntent')).toHaveValue('原意图');
  await page.click('#ccCommit');
  const data = await page.evaluate(() => JSON.parse(localStorage.getItem('goalfocus.meta.v1')).weekPlans[weekKey()]);
  expect(data.rocks.map(r => [r.wfId, r.nodeId])).toEqual([['wfA', 't09'], ['wfB', 't09']]);
  expect(data.rocksDoneSnapshot).toHaveLength(1);
});

test('已放弃或找不到项目的旧重点不能误标完成，移除前须确认', async ({ page }) => {
  await page.evaluate(() => {
    const n = nodeInWorkflow('wfA', 't09');
    Object.assign(n, { dropped: true, done: true, doneAt: Date.now() });
    state.meta.weekPlans[weekKey()] = { rocks: [
      { wfId: 'wfA', nodeId: n.id, text: n.text },
      { wfId: 'gone', nodeId: n.id, text: '原项目已删除' },
    ] };
    renderTodayRocks();
    openWeekPlan();
  });
  await expect(page.locator('#todayRocks [data-rock-done]:enabled')).toHaveCount(0, { timeout: 1200 });
  await expect(page.locator('.gf-week-overview')).toContainText('重点完成 0/2');
  await page.locator('input[data-rock]').first().check();
  await page.click('#wpSave');
  await expect(page.locator('#wpRemoveMissing')).toBeVisible();
  await page.check('#wpRemoveMissing');
  await page.click('#wpSave');
  await expect(page.locator('#ccCommit')).toBeVisible();
});

test('调整行动可选项目，重选后只移动本次待确认，不串同名任务', async ({ page }) => {
  await page.evaluate(() => openWeekReview());
  const select = page.locator('#wrNextWf');
  await page.click('[data-tab="ritual"]');
  await expect(select).toBeVisible({ timeout: 1600 });
  await select.selectOption('wfB');
  await page.fill('textarea[data-k="next"]', '验证归属');
  await page.click('#wrSave');
  const owners = () => page.evaluate(() => state.meta.pendingActions.filter(a => a.text === '验证归属').map(a => a.wfId));
  expect(await owners()).toEqual(['wfB']);
  await page.evaluate(() => openWeekReview());
  await page.click('[data-tab="ritual"]');
  await expect(select).toHaveValue('wfB');
  await select.selectOption('wfA');
  await page.click('#wrSave');
  expect(await owners()).toEqual(['wfA']);
});

test('周期回顾三分区：全部项目明细，长清单和总结末项随页面滚动', async ({ page }, info) => {
  if (/mobile/i.test(info.project.name)) await page.setViewportSize({ width: 360, height: 640 });
  await page.evaluate(() => {
    const b = workflowById('wfB');
    for (let i = 0; i < 14; i++) b.nodes.push(newNode({
      parentId: 'rootB', id: 'wait' + i, status: 'waiting', text: '等待' + i + 'x'.repeat(80),
    }));
    openWeekReview();
  });
  await expect(page.locator('#sideWeekReview')).toContainText('周期回顾', { timeout: 1200 });
  const ws = page.locator('#reviewWorkspace');
  await expect(ws.locator('.gf-review-project')).toHaveCount(2);
  await expect(ws.locator('.wr-tab')).toHaveText(['数据概览', '待处理事项', '总结与下一步']);
  await ws.locator('[data-tab="pending"]').click();
  await expect(ws.locator('[data-rc-unpark]')).toHaveCount(14);
  await ws.locator('[data-rc-unpark="wait13"]').click();
  await expect(ws.locator('[data-rc-unpark]')).toHaveCount(13);
  await expect(ws.locator('[data-pane="pending"]')).toBeVisible();
  expect(await ws.evaluate(w => w.scrollWidth <= w.clientWidth + 1)).toBe(true);
  await ws.locator('[data-tab="ritual"]').click();
  for (const selector of ['.wr-pane.on', '.wr-ritual']) {
    await expect(ws.locator(selector)).toHaveCSS('max-height', 'none');
  }
  await ws.locator('textarea[data-k="commit"]').click();
  await ws.locator('#wrSave').click();
  await expect(ws).toBeHidden();
});
