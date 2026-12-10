/**
 * GoalFlow — Hash 导航回归测试
 *
 * 覆盖两种场景：
 *   1. 冷加载：直接打开 index.html#/<view>，启动时读 hash 路由（已有行为）
 *   2. 页内导航：页面已启动后通过 hashchange 切视图（v8.83+ 新增 hashchange 监听器）
 *
 * 运行：GF_E2E=1 node scripts/e2e/run.cjs
 *   或：GF_BASE_URL=http://127.0.0.1:4199 npx playwright test scripts/e2e/hash-nav-regression.spec.cjs --config scripts/e2e/playwright.config.cjs
 */
const { test, expect } = require('@playwright/test');

const BASE = process.env.GF_BASE_URL || 'http://127.0.0.1:4173';

const VIEWS = ['today', 'plan', 'insights', 'history', 'ai'];

async function suppressRitualModal(page) {
  await page.addInitScript(() => {
    const pad = n => (n < 10 ? '0' + n : '' + n);
    const now = new Date();
    const dk = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
    const t = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dow = (t.getDay() + 6) % 7;
    t.setDate(t.getDate() - dow);
    const wk = t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
    let meta = {};
    try { meta = JSON.parse(localStorage.getItem('goalfocus.meta.v1') || '{}'); } catch (e) { meta = {}; }
    meta.ritual = Object.assign({}, meta.ritual, { on: false });
    meta.alarmFired = meta.alarmFired || {};
    meta.alarmFired['ritual|' + dk + '|morning'] = true;
    meta.alarmFired['ritual|' + dk + '|evening'] = true;
    meta.alarmFired['weekplan|' + wk] = true;
    meta.onboarded = true;
    localStorage.setItem('goalfocus.meta.v1', JSON.stringify(meta));
  });
}

async function waitBoot(page) {
  await page.waitForFunction(
    () => document.body && document.body.classList.contains('is-ready'),
    null,
    { timeout: 90000 }
  );
}

/* ═══════════════════════════════════════════════════════════
   区块 A：冷加载深链接（启动时读 hash，已有行为，确保不回退）
   ═══════════════════════════════════════════════════════════ */
test.describe('冷加载深链接（启动时路由）', () => {
  for (const view of VIEWS) {
    test(`冷加载 #/${view} → ${view} 视图激活`, async ({ page }) => {
      page.on('pageerror', err => console.error('[pageerror]', err.message));
      await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
      await suppressRitualModal(page);
      // 直接用带 hash 的 URL 加载（冷加载）
      await page.goto(`${BASE}/index.html#/${view}`, { waitUntil: 'commit', timeout: 60000 });
      await waitBoot(page);
      await expect(page.locator(`.main-scroll .view[data-view="${view}"].on`)).toBeVisible({ timeout: 10000 });
      await expect(page).toHaveURL(new RegExp(`#\\/${view}`));
      const bodyView = await page.evaluate(() => document.body.dataset.view);
      expect(bodyView).toBe(view);
    });
  }

  test('首次启动时，带日期的日历深链仍打开可见日历', async ({ page }) => {
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await suppressRitualModal(page);
    await page.goto(`${BASE}/index.html#cal=2026-12-10`, { waitUntil: 'commit' });
    await waitBoot(page);
    await expect(page.locator('#view-insights')).toHaveClass(/ins-tab-flow/);
    await expect(page.locator('body')).toHaveAttribute('data-view', 'insights');
    expect(await page.evaluate(() => [state.viewMode, calSelDk, state.scale])).toEqual(['calendar', '2026-12-10', 'month']);
    await expect(page).toHaveURL(/#cal=2026-12-10$/);
  });
});

/* ═══════════════════════════════════════════════════════════
   区块 B：页内 hashchange 路由（v8.83+ 新增，主回归目标）
   - 页面已启动在 today 视图后，用 location.hash 切换
   - 验证 hashchange 监听器响应：视图 DOM 切换 + body[data-view] 更新
   ═══════════════════════════════════════════════════════════ */
test.describe('页内 hashchange 路由（v8.83+ 新监听器）', () => {
  test.beforeEach(async ({ page }) => {
    page.on('pageerror', err => console.error('[pageerror]', err.message));
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await suppressRitualModal(page);
    // 冷加载 today 视图作为初始状态
    await page.goto(`${BASE}/index.html`, { waitUntil: 'commit', timeout: 60000 });
    await waitBoot(page);
    // 确认起点是 today
    await page.waitForFunction(() => document.body.dataset.view === 'today', null, { timeout: 10000 });
  });

  for (const view of ['plan', 'insights', 'history', 'ai']) {
    test(`页内 hashchange → #/${view} 切换视图`, async ({ page }) => {
      // 通过直接设置 location.hash 触发 hashchange 事件（模拟用户改 URL 栏 / 书签 / back-forward）
      await page.evaluate(v => { location.hash = '/' + v; }, view);
      // 等待 hashchange 监听器响应：body[data-view] 更新
      await page.waitForFunction(
        v => document.body.dataset.view === v,
        view,
        { timeout: 8000 }
      );
      // 视图 DOM 切换
      await expect(page.locator(`.main-scroll .view[data-view="${view}"].on`)).toBeVisible({ timeout: 5000 });
    });
  }

  test('页内 hashchange 连续切换 plan → insights → today', async ({ page }) => {
    // 连续切换，检查每步都生效
    for (const view of ['plan', 'insights', 'today']) {
      await page.evaluate(v => { location.hash = '/' + v; }, view);
      await page.waitForFunction(
        v => document.body.dataset.view === v,
        view,
        { timeout: 8000 }
      );
      await expect(page.locator(`.main-scroll .view[data-view="${view}"].on`)).toBeVisible({ timeout: 5000 });
    }
  });

  test('页内日历和尺度深链保留片段、同步可见控件', async ({ page }) => {
    await page.evaluate(() => { location.hash = 'cal=2026-12-10'; });
    await expect(page.locator('#view-insights')).toHaveClass(/ins-tab-flow/);
    await expect(page.locator('body')).toHaveAttribute('data-view', 'insights');
    await expect(page).toHaveURL(/#cal=2026-12-10$/);
    await expect(page.locator('#zoombar [data-scale="month"]')).toHaveClass(/on/);
    await expect(page.locator('#zoombarSelect')).toHaveValue('month');

    await page.evaluate(() => { location.hash = 'week'; });
    await expect(page.locator('#zoombar [data-scale="week"]')).toHaveClass(/on/);
    await expect(page.locator('#zoombarSelect')).toHaveValue('week');
    await expect(page).toHaveURL(/#week$/);
  });

  test('页内 hashchange → 未知 hash 保持当前视图', async ({ page }) => {
    // 未知 hash 不应切视图、不应报错
    const before = await page.evaluate(() => document.body.dataset.view);
    await page.evaluate(() => { location.hash = '/unknown-view-xyz'; });
    // 等待 100ms 确认无异步副作用
    await page.waitForTimeout(300);
    const after = await page.evaluate(() => document.body.dataset.view);
    expect(after).toBe(before); // 保持不变
  });
});

/* ═══════════════════════════════════════════════════════════
   区块 C：通过 page.goto 触发页内 hash 导航（Playwright 路径）
   - 确认 Playwright goto 也能触发 hashchange
   ═══════════════════════════════════════════════════════════ */
test.describe('page.goto hash 导航（Playwright 路径）', () => {
  test.beforeEach(async ({ page }) => {
    page.on('pageerror', err => console.error('[pageerror]', err.message));
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await suppressRitualModal(page);
    await page.goto(`${BASE}/index.html`, { waitUntil: 'commit', timeout: 60000 });
    await waitBoot(page);
    await page.waitForFunction(() => document.body.dataset.view === 'today', null, { timeout: 10000 });
  });

  for (const view of ['plan', 'insights', 'history', 'ai']) {
    test(`goto index.html#/${view} 从 today 切换到 ${view}`, async ({ page }) => {
      // goto 同路径不同 hash → 页内导航 → hashchange 触发
      await page.goto(`${BASE}/index.html#/${view}`, { waitUntil: 'commit' });
      await page.waitForFunction(
        v => document.body.dataset.view === v,
        view,
        { timeout: 8000 }
      );
      await expect(page.locator(`.main-scroll .view[data-view="${view}"].on`)).toBeVisible({ timeout: 5000 });
      await expect(page).toHaveURL(new RegExp(`#\\/${view}`));
    });
  }
});
