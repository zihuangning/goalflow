/** 探索 crawl 共用：启动、关挡屏、卡死恢复 */

const STEP_MS = +(process.env.GF_EXPLORE_STEP_MS || 22000);
const BOOT_MS = +(process.env.GF_EXPLORE_BOOT_MS || 35000);

async function suppressRitualModal(page) {
  await page.addInitScript(() => {
    const pad = n => (n < 10 ? '0' + n : '' + n);
    const now = new Date();
    const dk = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
    let meta = {};
    try { meta = JSON.parse(localStorage.getItem('goalfocus.meta.v1') || '{}'); } catch (e) { meta = {}; }
    meta.ritual = Object.assign({}, meta.ritual, { on: false });
    meta.onboarded = true;
    meta.alarmFired = meta.alarmFired || {};
    meta.alarmFired['ritual|' + dk + '|morning'] = true;
    meta.alarmFired['ritual|' + dk + '|evening'] = true;
    localStorage.setItem('goalfocus.meta.v1', JSON.stringify(meta));
  });
}

function withTimeout(promiseOrFn, ms, label) {
  const promise = typeof promiseOrFn === 'function' ? promiseOrFn() : promiseOrFn;
  let t;
  const timer = new Promise((_, reject) => {
    t = setTimeout(() => reject(new Error(`步骤超时 ${ms}ms: ${label}`)), ms);
  });
  return Promise.race([promise, timer]).finally(() => clearTimeout(t));
}

async function waitBoot(page) {
  await page.waitForFunction(
    () => document.body && document.body.classList.contains('is-ready'),
    null,
    { timeout: BOOT_MS }
  );
}

/** 不依赖 Playwright 动作，直接清 DOM 遮罩（卡死时最后手段） */
async function forceCloseAllOverlays(page) {
  await page.evaluate(() => {
    const ids = ['ritualModal', 'smartModal', 'modal', 'searchModal', 'workflowMetaModal', 'weekReviewModal'];
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.remove('show');
      if (id !== 'modal') el.innerHTML = '';
    });
    const rootModal = document.getElementById('modal');
    if (rootModal) rootModal.innerHTML = '';
    document.body.classList.remove('drawer-open', 'modal-open');
    document.body.classList.remove('today-sub-hub');
    const hub = document.getElementById('todayHubPanel');
    if (hub) hub.hidden = true;
  }).catch(() => {});
}

async function exitTodayHubIfOpen(page) {
  if (await page.locator('#thubBackExec, #pthBackExec').first().isVisible().catch(() => false)) {
    await page.locator('#thubBackExec, #pthBackExec').first().click({ timeout: 3000 }).catch(() => {});
  }
  await page.evaluate(() => {
    if (document.body.classList.contains('today-sub-hub') && typeof setTodaySubview === 'function') {
      try { setTodaySubview('exec'); } catch (e) { /* ignore */ }
    }
    document.body.classList.remove('today-sub-hub');
  }).catch(() => {});
}

/** 步间轻量清理：仅关 toast，不点页面「知道了」（会误关 smartModal 主按钮 / 旅程条） */
async function dismissLightUi(page) {
  const close = page.locator('#toast .toast-close');
  if (await close.isVisible()) await close.click({ timeout: 400 }).catch(() => {});
}

async function dismissBlockingUi(page) {
  for (let round = 0; round < 3; round++) {
    await page.keyboard.press('Escape').catch(() => {});
    const ritual = page.locator('#ritualModal.show');
    if (await ritual.count()) {
      await ritual.locator('.mh-x, #rtClose, button').filter({ hasText: /^×$/ }).first()
        .click({ timeout: 1500 }).catch(() => {});
    }
    const smart = page.locator('#smartModal.show');
    if (await smart.count()) {
      await smart.locator('button').filter({ hasText: /取消|关闭|不了/ }).first()
        .click({ timeout: 1500 }).catch(() => {});
    }
    await dismissLightUi(page);
    const acknowledge = page.getByRole('button', { name: '知道了' }).first();
    if (await acknowledge.isVisible()) await acknowledge.click({ timeout: 400 }).catch(() => {});
    await exitTodayHubIfOpen(page);
    await page.waitForTimeout(120);
  }
  await forceCloseAllOverlays(page);
}

async function hardRecoverToRoute(page, base, hash) {
  await forceCloseAllOverlays(page);
  try {
    await page.goto(`${base}/index.html${hash}`, { waitUntil: 'domcontentloaded', timeout: 25000 });
    await waitBoot(page);
  } catch (e) {
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await waitBoot(page).catch(() => forceCloseAllOverlays(page));
  }
  await dismissBlockingUi(page);
}

async function prepareView(page, base, hash, { openDrawer = true } = {}) {
  page.setDefaultTimeout(Math.min(STEP_MS, 20000));
  page.setDefaultNavigationTimeout(28000);
  await hardRecoverToRoute(page, base, hash);
  if (openDrawer && (page.viewportSize()?.width || 1280) <= 500) {
    const drawer = page.locator('#btnDrawer');
    if (await drawer.isVisible().catch(() => false)) {
      await drawer.click({ timeout: 3000 }).catch(() => {});
      await page.waitForTimeout(200);
    }
  }
}

function attachProbe(page) {
  const log = { pageErrors: [], consoleErrors: [] };
  page.on('pageerror', e => log.pageErrors.push(String(e.message || e)));
  page.on('console', msg => {
    if (msg.type() === 'error') {
      const t = msg.text();
      if (!/favicon\.ico/i.test(t)) log.consoleErrors.push(t);
    }
  });
  return log;
}

function resolveLocator(page, item) {
  if (item.id) return page.locator(`#${item.id}`).first();
  if (item.selector) return page.locator(item.selector).first();
  const label = (item.label || '').trim();
  if (!label) return null;
  if (item.kind === 'link') return page.getByRole('link', { name: label, exact: false }).first();
  if (item.kind && item.kind.startsWith('input:')) {
    return page.getByRole('textbox', { name: label, exact: false }).first();
  }
  if (item.kind === 'textarea') return page.getByRole('textbox', { name: label, exact: false }).first();
  return page.getByRole('button', { name: label, exact: false }).first();
}

async function takeStepScreenshot(page, absPath) {
  const full = process.env.GF_EXPLORE_FULL_PAGE === '1';
  return page.screenshot({ path: absPath, fullPage: full, timeout: 15000 });
}

module.exports = {
  suppressRitualModal,
  waitBoot, // story reload 后复用
  dismissBlockingUi,
  dismissLightUi,
  forceCloseAllOverlays,
  hardRecoverToRoute,
  prepareView,
  attachProbe,
  resolveLocator,
  withTimeout,
  takeStepScreenshot,
  STEP_MS,
};