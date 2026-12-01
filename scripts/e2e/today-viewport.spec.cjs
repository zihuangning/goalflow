/* 今日页 · 桌面 / 移动双视口旅程
   依赖：@playwright/test（npx，非仓库 npm 依赖）
   由 scripts/e2e/run.cjs 在本地静态服上启动 */
const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');

/** 每次导航前读戳（避免 worker 启动早于 run.cjs 写 .e2e-base） */
function resolveE2eBase() {
  const stamp = path.join(__dirname, '.e2e-base');
  try {
    const t = fs.readFileSync(stamp, 'utf8').trim();
    if (t.startsWith('http')) return t;
  } catch (e) { /* ignore */ }
  return process.env.GF_BASE_URL || `http://127.0.0.1:${+(process.env.GF_E2E_PORT || 4173)}`;
}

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

/** 应用脚本初始化完成（失败时用 peachTodayHead 作二次信号） */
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
    const base = resolveE2eBase();
    await page.goto(`${base}/index.html`, { waitUntil: 'commit', timeout: 90000 });
  });

  test('桃主题加载', async ({ page }) => {
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'peach');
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

  test('顶栏总览 #peachTodayHead 渲染', async ({ page }) => {
    await waitAppBoot(page);
    await expect(page.locator('#peachTodayHead')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#peachTodayHead .pth-line--main')).toContainText(/今日/);
  });

  test('移动 · 心情钮触控尺寸', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', '仅移动');
    await waitAppBoot(page);
    const btn = page.locator('#peachTodayHead .pth-mood-btn').first();
    await expect(btn).toBeVisible();
    const box = await btn.boundingBox();
    expect(box && box.height >= 40 && box.width >= 40).toBeTruthy();
  });
});