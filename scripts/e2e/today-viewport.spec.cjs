/* 今日页 · 桌面 / 移动双视口旅程
   依赖：@playwright/test（npx，非仓库 npm 依赖）
   由 scripts/e2e/run.cjs 在本地静态服上启动 */
const { test, expect } = require('@playwright/test');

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
    await page.locator('#btnDrawer').click();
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

  test('今日汇总 hub ↔ 执行 内联切换', async ({ page }, testInfo) => {
    test.setTimeout(120000);
    await waitAppBoot(page);
    await dismissRitualModalIfOpen(page);
    await ensureSideHubVisible(page, testInfo);
    await page.locator('#sideTodayHub').click();
    if (testInfo.project.name === 'mobile') {
      await page.locator('#btnDrawerClose').click();
      await expect(page.locator('body')).not.toHaveClass(/drawer-open/);
    }
    await page.waitForSelector('.thub-page', { timeout: 30000 });
    await expect(page.locator('body')).toHaveClass(/today-sub-hub/);
    await expect(page.locator('#todayHubPanel')).toBeVisible();
    await expect(page.locator('#todayPanel.today-exec-only')).toBeHidden();
    const back = page.locator('#thubBackExec');
    await expect(back).toBeVisible({ timeout: 15000 });
    await back.click();
    await expect(page.locator('body')).not.toHaveClass(/today-sub-hub/);
    await expect(page.locator('#todayPanel')).toBeVisible();
  });

  test('侧栏今日汇总连点 toggle · 过滤不变', async ({ page }, testInfo) => {
    test.setTimeout(120000);
    await waitAppBoot(page);
    await dismissRitualModalIfOpen(page);
    await page.evaluate(() => {
      localStorage.setItem('goalflow.todayWfFilter', 'wfA');
      afterChange();
    });
    await ensureSideHubVisible(page, testInfo);
    const hubBtn = page.locator('#sideTodayHub');
    await hubBtn.click();
    await page.waitForSelector('.thub-page', { timeout: 30000 });
    await expect(page.locator('body')).toHaveClass(/today-sub-hub/);
    await hubBtn.click();
    await expect(page.locator('body')).not.toHaveClass(/today-sub-hub/);
    const filt = await page.evaluate(() => localStorage.getItem('goalflow.todayWfFilter'));
    expect(filt).toBe('wfA');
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