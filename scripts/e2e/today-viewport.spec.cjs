/* 今日页 · 桌面 / 移动双视口旅程
   依赖：@playwright/test（npx，非仓库 npm 依赖）
   由 scripts/e2e/run.cjs 在本地静态服上启动 */
const { test, expect } = require('@playwright/test');
const { installScheduleOrderFixtureScript } = require('./lib/schedule-order-fixture.cjs');

/** 抑制晨/晚仪式与周计划弹窗，避免遮罩挡住 hub 点击 */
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
    try {
      meta = JSON.parse(localStorage.getItem('goalfocus.meta.v1') || '{}');
    } catch (e) { meta = {}; }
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
  else {
    await page.evaluate(() => {
      const o = document.getElementById('ritualModal');
      if (o) { o.classList.remove('show'); o.innerHTML = ''; }
    });
  }
  await expect(mask).toHaveCount(0, { timeout: 8000 });
}

async function ensureSideHubVisible(page, testInfo) {
  if (testInfo.project.name === 'mobile') {
    await page.locator('#btnDrawer').tap();
    await page.waitForFunction(
      () => document.body.classList.contains('drawer-open'),
      null,
      { timeout: 15000 },
    );
  }
  const hubBtn = page.locator('#sideTodayHub');
  await hubBtn.scrollIntoViewIfNeeded();
  await expect(hubBtn).toBeVisible();
}

async function expectDrawerClosed(page) {
  await expect(page.locator('body')).not.toHaveClass(/drawer-open/, { timeout: 3000 });
  await expect(page.locator('#btnDrawer')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#sideDrawer')).not.toBeInViewport();
  await expect(page.locator('#drawerScrim')).not.toHaveClass(/\bon\b/);
  await expect(page.locator('#drawerScrim')).toBeHidden();
}

/** 应用脚本初始化完成（移动桃用 .peach-top-today；桌面可能仍有 #peachTodayHead） */
async function waitAppBoot(page) {
  try {
    await page.waitForFunction(
      () => document.body && document.body.classList.contains('is-ready'),
      null,
      { timeout: 90000 },
    );
  } catch (e) {
    await page.waitForFunction(
      () => {
        const topN = document.querySelector('.peach-top-today .peach-top-today-n');
        if (topN && (topN.textContent || '').trim().length > 0) return true;
        const h = document.getElementById('peachTodayHead');
        return h && !h.hidden && (h.innerHTML || '').length > 10;
      },
      null,
      { timeout: 90000 },
    );
  }
}

test.describe('今日页双视口', () => {
  test.beforeEach(async ({ page }) => {
    page.on('pageerror', (err) => { console.error('[pageerror]', err.message); });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
    await installE2eStorageQuiet(page);
    await page.goto('/index.html', { waitUntil: 'commit', timeout: 90000 });
  });

  test('桃主题加载', async ({ page }) => {
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'peach');
  });

  test('底栏 · 点规划高亮规划（v8.64 navOn=name）', async ({ page }, testInfo) => {
    await waitAppBoot(page);
    const plan = page.locator('nav.mtab .mtab-btn[data-nav="plan"]');
    if (testInfo.project.name !== 'mobile') {
      test.skip();
      return;
    }
    await expect(plan).toBeVisible();
    await plan.click();
    await expect(plan).toHaveClass(/on/);
    await expect(page.locator('nav.mtab .mtab-btn[data-nav="ai"]')).not.toHaveClass(/on/);
    await expect(page.locator('#view-plan')).toHaveClass(/on/);
  });

  test('导航壳 · 桌面顶栏 Tab vs 移动底栏', async ({ page }, testInfo) => {
    await waitAppBoot(page);
    const peachNav = page.locator('[data-theme="peach"] .peach-nav, html[data-theme="peach"] .peach-nav');
    const mtab = page.locator('nav.mtab');
    if (testInfo.project.name === 'mobile') {
      await expect(peachNav).toBeHidden();
      await expect(mtab).toBeVisible();
    } else {
      await expect(peachNav).toBeVisible();
      await expect(mtab).toBeHidden();
    }
  });

  test('移动抽屉 · 关闭按钮和底栏位置的遮罩都能收起，不切视图', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', '仅移动');
    await waitAppBoot(page);
    await dismissRitualModalIfOpen(page);
    const ai = await page.locator('nav.mtab [data-nav="ai"]').boundingBox();
    await ensureSideHubVisible(page, testInfo);
    await page.locator('#btnDrawerClose').tap();
    await expectDrawerClosed(page);
    await ensureSideHubVisible(page, testInfo);
    await page.touchscreen.tap(ai.x + ai.width / 2, ai.y + ai.height / 2);
    await expectDrawerClosed(page);
    await expect(page.locator('#view-today')).toHaveClass(/\bon\b/);
  });

  test('今日汇总 hub ↔ 执行 内联切换', async ({ page }, testInfo) => {
    test.setTimeout(120000);
    await waitAppBoot(page);
    await dismissRitualModalIfOpen(page);
    await ensureSideHubVisible(page, testInfo);
    if (testInfo.project.name === 'mobile') {
      await page.locator('#sideTodayHub').tap();
      await expectDrawerClosed(page);
    } else await page.locator('#sideTodayHub').click();
    await page.waitForSelector('.thub-page', { timeout: 30000 });
    await expect(page.locator('body')).toHaveClass(/today-sub-hub/);
    await expect(page.locator('#todayHubPanel')).toBeVisible();
    await expect(page.locator('#todayPanel.today-exec-only')).toBeHidden();
    const back = page.locator('#thubBackExec');
    await expect(back).toBeVisible({ timeout: 15000 });
    if (testInfo.project.name === 'mobile') await back.tap();
    else await back.click();
    await expect(page.locator('body')).not.toHaveClass(/today-sub-hub/);
    await expect(page.locator('#todayPanel')).toBeVisible();
  });

  test('顶栏全项目总览与桌面当前项目进度分开', async ({ page }, testInfo) => {
    await waitAppBoot(page);
    const top = page.locator('.peach-top-today');
    await expect(top.locator('.peach-top-today-n')).toContainText('今日');
    await expect(top.locator('.peach-top-leaf')).toContainText('全叶');
    const project = page.locator('#peachTodayHead [aria-label="当前项目进度"]');
    if (testInfo.project.name === 'mobile') await expect(project).toBeHidden();
    else await expect(project).toBeVisible();
  });

  test('移动 · 心情钮触控尺寸', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', '仅移动');
    await waitAppBoot(page);
    await dismissRitualModalIfOpen(page);
    const btn = page.locator('.peach-top-today .peach-top-mood').first();
    for (const width of [360, 390, 900]) {
      await page.setViewportSize({ width, height: 844 });
      await expect(btn).toBeVisible();
      const box = await btn.boundingBox();
      expect(box && box.height >= 40 && box.width >= 40, `${width}px 的触控尺寸`).toBeTruthy();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
    await dismissRitualModalIfOpen(page);
    await btn.click({ timeout: 5000 });
    await expect(btn).toHaveClass(/on/);
  });
});

test.describe('侧栏 · 两项目', () => {
  test.beforeEach(async ({ page }) => {
    await page.route(/fonts\.(googleapis|gstatic)\.com/, route => route.abort());
    await page.addInitScript(installScheduleOrderFixtureScript());
    await page.goto('/index.html');
    await waitAppBoot(page);
    await dismissRitualModalIfOpen(page);
  });

  for (const width of [360, 390, 900]) {
    test(`移动抽屉 · ${width}px 底栏位置能点周回顾`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== 'mobile', '仅移动');
      await page.setViewportSize({ width, height: 640 });
      const nav = page.locator('nav.mtab');
      const navBox = await nav.boundingBox();
      await page.locator('#btnDrawer').tap();
      const review = page.locator('#sideWeekReview');
      await review.scrollIntoViewIfNeeded();
      await review.evaluate(el => el.scrollIntoView({ block: 'end', behavior: 'instant' }));
      const box = await review.boundingBox();
      expect(box.y + box.height / 2).toBeGreaterThan(navBox.y);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      // locator.tap 遭遮挡会自动滚动重试；直接触摸原坐标，不能让测试替用户挪开底栏。
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      await expect(page.locator('#view-review.on .wr-ctab.on[data-cycle="week"]')).toBeVisible({ timeout: 3000 });
      await expectDrawerClosed(page);
      await expect(nav).toBeVisible();
      await nav.locator('[data-nav="today"]').tap();
      await expect(page.locator('#view-today')).toHaveClass(/\bon\b/);
    });
  }

  test('侧栏今日汇总连点 toggle · 过滤不变', async ({ page }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    await ensureSideHubVisible(page, testInfo);
    const hubBtn = page.locator('#sideTodayHub');
    if (mobile) {
      const box = await hubBtn.boundingBox();
      const tap = () => page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      await tap();
      await tap();
      await expectDrawerClosed(page);
    } else await hubBtn.click();
    await expect(page.locator('.thub-page')).toBeVisible();
    await expect(page.locator('body')).toHaveClass(/today-sub-hub/);
    if (mobile) {
      await ensureSideHubVisible(page, testInfo);
      await hubBtn.tap();
      await expectDrawerClosed(page);
    } else await hubBtn.click();
    await expect(page.locator('body')).not.toHaveClass(/today-sub-hub/);
    await expect(page.locator('#todayPanel')).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('goalflow.todayWfFilter'))).toBe('wfA');
  });
});