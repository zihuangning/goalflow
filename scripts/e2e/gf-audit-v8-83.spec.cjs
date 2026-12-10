/**
 * GoalFlow v8.83 — 全面网页审查 E2E（只读审查，不修改应用代码）
 * 聚焦：键盘/焦点、弹窗/抽屉、深链接、移动导航/溢出、实际可点击性
 * 视口：390 (mobile) + 1280 (desktop)
 * 运行：GF_E2E=1 node scripts/e2e/run.cjs   或
 *       GF_BASE_URL=http://127.0.0.1:4199 npx playwright test scripts/e2e/gf-audit-v8-83.spec.cjs --config scripts/e2e/playwright.config.cjs
 */
const { test, expect } = require('@playwright/test');
const { installScheduleOrderFixtureScript } = require('./lib/schedule-order-fixture.cjs');

const BASE = process.env.GF_BASE_URL || 'http://127.0.0.1:4173';

/* ───── 通用工具 ───── */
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

async function dismissAnyModal(page) {
  const masks = ['#ritualModal', '#smartModal', '#workflowMetaModal', '#weekReviewModal'];
  for (const sel of masks) {
    const el = page.locator(`${sel}.show`);
    if (await el.count() > 0) {
      const closeBtn = el.locator('.mh-x, #rtClose, #wpClose, #wpCancel, [id$="Close"]').first();
      if (await closeBtn.count() > 0) {
        try { await closeBtn.click({ timeout: 3000 }); } catch (e) { /* ignore */ }
      } else {
        await el.evaluate(e => { e.classList.remove('show'); e.innerHTML = ''; });
      }
    }
  }
  await page.waitForTimeout(200);
}

async function openDrawerIfMobile(page, testInfo) {
  if (testInfo.project.name === 'mobile') {
    const isOpen = await page.evaluate(() => document.body.classList.contains('drawer-open'));
    if (!isOpen) {
      const btn = page.locator('#btnDrawer');
      if (await btn.count() > 0 && await btn.isVisible()) {
        await btn.click();
        await page.waitForFunction(() => document.body.classList.contains('drawer-open'), null, { timeout: 10000 });
      }
    }
  }
}

/* ═══════════════════════════════════════════════════════════
   区块 1：深链接导航  #/today | #/plan | #/insights | #/history | #/ai
   ═══════════════════════════════════════════════════════════ */
test.describe('深链接导航', () => {
  test.beforeEach(async ({ page }) => {
    page.on('pageerror', err => { console.error('[pageerror]', err.message); });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await suppressRitualModal(page);
    await page.goto(`${BASE}/index.html`, { waitUntil: 'commit', timeout: 60000 });
    await waitBoot(page);
    await dismissAnyModal(page);
  });

  test('直接访问 #/today → today 视图激活', async ({ page }) => {
    await page.goto(`${BASE}/index.html#/today`, { waitUntil: 'commit' });
    await waitBoot(page);
    await expect(page.locator('.main-scroll .view[data-view="today"].on')).toBeVisible({ timeout: 10000 });
    await expect(page).toHaveURL(/#\/today/);
    const bodyDataView = await page.evaluate(() => document.body.dataset.view);
    expect(bodyDataView).toBe('today');
  });

  test('直接访问 #/plan → plan 视图激活', async ({ page }) => {
    await page.goto(`${BASE}/index.html#/plan`, { waitUntil: 'commit' });
    await waitBoot(page);
    await expect(page.locator('.main-scroll .view[data-view="plan"].on')).toBeVisible({ timeout: 10000 });
    await expect(page).toHaveURL(/#\/plan/);
  });

  test('直接访问 #/insights → insights 视图激活', async ({ page }) => {
    await page.goto(`${BASE}/index.html#/insights`, { waitUntil: 'commit' });
    await waitBoot(page);
    await expect(page.locator('.main-scroll .view[data-view="insights"].on')).toBeVisible({ timeout: 10000 });
    await expect(page).toHaveURL(/#\/insights/);
  });

  test('直接访问 #/history → history 视图激活', async ({ page }) => {
    await page.goto(`${BASE}/index.html#/history`, { waitUntil: 'commit' });
    await waitBoot(page);
    await expect(page.locator('.main-scroll .view[data-view="history"].on')).toBeVisible({ timeout: 10000 });
    await expect(page).toHaveURL(/#\/history/);
  });

  test('直接访问 #/ai → ai 视图激活', async ({ page }) => {
    await page.goto(`${BASE}/index.html#/ai`, { waitUntil: 'commit' });
    await waitBoot(page);
    await expect(page.locator('.main-scroll .view[data-view="ai"].on')).toBeVisible({ timeout: 10000 });
    await expect(page).toHaveURL(/#\/ai/);
  });

  test('切换视图 → URL 更新 & 导航按钮高亮', async ({ page }, testInfo) => {
    const isMobile = testInfo.project.name === 'mobile';
    // 切到 insights
    if (isMobile) {
      const insightsTab = page.locator('nav.mtab [data-nav="insights"]');
      await expect(insightsTab).toBeVisible({ timeout: 5000 });
      await insightsTab.click();
    } else {
      // 桌面走 peach-nav（.ric 侧栏按钮在桌面收起态隐藏，不能用通配 [data-nav] 首个）
      const insightsBtn = page.locator('.peach-nav [data-nav="insights"], .main-nav [data-nav="insights"]').first();
      await expect(insightsBtn).toBeVisible({ timeout: 5000 });
      await insightsBtn.click();
    }
    await page.waitForFunction(() => document.body.dataset.view === 'insights', null, { timeout: 10000 });
    await expect(page).toHaveURL(/#\/insights/);
    const activeNav = isMobile
      ? page.locator('nav.mtab [data-nav="insights"]')
      : page.locator('[data-nav="insights"]').first();
    await expect(activeNav).toHaveClass(/on/, { timeout: 5000 });
  });
});

/* ═══════════════════════════════════════════════════════════
   区块 2：键盘与焦点（弹窗 Tab 陷阱 · Escape · 焦点还原）
   ═══════════════════════════════════════════════════════════ */
test.describe('键盘与焦点', () => {
  test.beforeEach(async ({ page }) => {
    page.on('pageerror', err => { console.error('[pageerror]', err.message); });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await suppressRitualModal(page);
    await page.goto(`${BASE}/index.html`, { waitUntil: 'commit', timeout: 60000 });
    await waitBoot(page);
    await dismissAnyModal(page);
  });

  test('设置弹窗 Escape 关闭 & 焦点不跑到 body', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', '仅桌面直接开设置');
    const settingsBtn = page.locator('#sideSettings').first();
    await settingsBtn.focus();
    await settingsBtn.click();
    await expect(page.locator('#settingsModal.show')).toBeVisible({ timeout: 10000 });
    // 检查 role=dialog 且 aria-modal
    const dialog = page.locator('#settingsModal .modal[role="dialog"]');
    await expect(dialog).toHaveAttribute('aria-modal', 'true');
    // 按 Escape
    await page.keyboard.press('Escape');
    await expect(page.locator('#settingsModal')).not.toHaveClass(/show/, { timeout: 8000 });
    // 焦点不应跑到 body（即焦点应还原到某个可聚焦元素）
    const focusedTag = await page.evaluate(() => {
      const el = document.activeElement;
      return el ? (el.tagName + (el.id ? '#' + el.id : '')) : 'null';
    });
    console.log(`[Escape焦点还原] after-close focused: ${focusedTag}`);
    expect(focusedTag.toUpperCase()).not.toBe('BODY');
  });

  test('设置弹窗 Tab 陷阱：焦点不逃出弹窗', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', '仅桌面');
    const settingsBtn = page.locator('#sideSettings').first();
    await settingsBtn.click();
    await expect(page.locator('#settingsModal.show')).toBeVisible({ timeout: 10000 });
    // 收集弹窗内可聚焦元素数量
    const focusableCount = await page.evaluate(() => {
      const dialog = document.querySelector('#settingsModal .modal[role="dialog"]');
      if (!dialog) return 0;
      const sel = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
      return dialog.querySelectorAll(sel).length;
    });
    // Tab 循环，检查焦点始终在弹窗内
    const tabRounds = Math.min(focusableCount + 2, 15);
    for (let i = 0; i < tabRounds; i++) {
      await page.keyboard.press('Tab');
      const inModal = await page.evaluate(() => {
        const modal = document.querySelector('#settingsModal.show .modal[role="dialog"]');
        return modal ? modal.contains(document.activeElement) : false;
      });
      if (!inModal) {
        const outside = await page.evaluate(() => {
          const el = document.activeElement;
          return el ? el.tagName + (el.id ? '#' + el.id : '') + ' class=' + el.className : 'null';
        });
        console.error(`[Tab陷阱] Tab #${i + 1} 焦点逃出弹窗：${outside}`);
      }
      expect(inModal, `Tab #${i + 1} 焦点逃出弹窗`).toBe(true);
    }
    // Shift+Tab 也应保持在弹窗内
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press('Shift+Tab');
      const inModal = await page.evaluate(() => {
        const modal = document.querySelector('#settingsModal.show .modal[role="dialog"]');
        return modal ? modal.contains(document.activeElement) : false;
      });
      expect(inModal, `Shift+Tab #${i + 1} 焦点逃出弹窗`).toBe(true);
    }
    // 关闭
    await page.keyboard.press('Escape');
  });

  test('mh-x 关闭按钮键盘 Enter 生效', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', '仅桌面');
    const settingsBtn = page.locator('#sideSettings').first();
    await settingsBtn.click();
    const modal = page.locator('#settingsModal.show');
    await expect(modal).toBeVisible({ timeout: 10000 });
    const closeX = modal.locator('.mh-x').first();
    await closeX.focus();
    await page.keyboard.press('Enter');
    // 断言：#settingsModal 本身（不带 .show），关闭后 .show 被移除
    await expect(page.locator('#settingsModal')).not.toHaveClass(/show/, { timeout: 8000 });
  });

  test('全局快捷键 1→today / 2→plan / 3→insights', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', '快捷键仅桌面');
    // body 聚焦后按数字键
    await page.locator('body').press('2');
    await page.waitForFunction(() => document.body.dataset.view === 'plan', null, { timeout: 8000 });
    await expect(page.locator('.main-scroll .view[data-view="plan"].on')).toBeVisible();

    await page.locator('body').press('3');
    await page.waitForFunction(() => document.body.dataset.view === 'insights', null, { timeout: 8000 });

    await page.locator('body').press('1');
    await page.waitForFunction(() => document.body.dataset.view === 'today', null, { timeout: 8000 });
  });

  test('快捷键 / 打开全局搜索，Escape 关闭', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', '快捷键仅桌面');
    await page.locator('body').press('/');
    // openGlobalSearch 在 #searchModal 上加 .show，内层是 .modal.search-modal
    const searchOverlay = page.locator('#searchModal.show');
    await expect(searchOverlay).toBeVisible({ timeout: 8000 });
    // aria-modal 在内层 .modal 上
    const dialog = searchOverlay.locator('[role="dialog"][aria-modal="true"]');
    await expect(dialog).toHaveCount(1);
    // Escape 关闭
    await page.keyboard.press('Escape');
    await expect(page.locator('#searchModal')).not.toHaveClass(/show/, { timeout: 8000 });
  });
});

/* ═══════════════════════════════════════════════════════════
   区块 3：弹窗 / 抽屉 UX（点击可达性 · 脚栏靠右 · 遮罩关闭）
   ═══════════════════════════════════════════════════════════ */
test.describe('弹窗与抽屉', () => {
  test.beforeEach(async ({ page }) => {
    page.on('pageerror', err => { console.error('[pageerror]', err.message); });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await suppressRitualModal(page);
    await page.goto(`${BASE}/index.html`, { waitUntil: 'commit', timeout: 60000 });
    await waitBoot(page);
    await dismissAnyModal(page);
  });

  test('mh-x 按钮点击区域 ≥ 36×36px（桌面设置弹窗）', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', '仅桌面');
    await page.locator('#sideSettings').first().click();
    await expect(page.locator('#settingsModal.show')).toBeVisible({ timeout: 10000 });
    const closeBtn = page.locator('#settingsModal .mh-x').first();
    await expect(closeBtn).toBeVisible();
    const box = await closeBtn.boundingBox();
    expect(box, 'mh-x 按钮无 BoundingBox').toBeTruthy();
    console.log(`[mh-x 尺寸] w=${box.width.toFixed(1)} h=${box.height.toFixed(1)}`);
    expect(box.width, `mh-x 宽度 ${box.width.toFixed(1)}px < 36px`).toBeGreaterThanOrEqual(36);
    expect(box.height, `mh-x 高度 ${box.height.toFixed(1)}px < 36px`).toBeGreaterThanOrEqual(36);
    // 验证点击真正关闭
    await closeBtn.click();
    await expect(page.locator('#settingsModal')).not.toHaveClass(/show/, { timeout: 8000 });
  });

  test('弹窗脚栏按钮靠右对齐（justify-content = flex-end）', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', '仅桌面');
    await page.locator('#sideSettings').first().click();
    await expect(page.locator('#settingsModal.show')).toBeVisible({ timeout: 10000 });
    const foot = page.locator('#settingsModal .modal-foot').first();
    const justifyContent = await foot.evaluate(el => getComputedStyle(el).justifyContent);
    console.log(`[modal-foot] justify-content: ${justifyContent}`);
    expect(['flex-end', 'end', 'right'].some(v => justifyContent.includes(v)),
      `modal-foot justify-content=${justifyContent}，期望 flex-end`
    ).toBe(true);
  });

  test('点击遮罩背景关闭弹窗', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', '仅桌面');
    await page.locator('#sideSettings').first().click();
    const modal = page.locator('#settingsModal.show');
    await expect(modal).toBeVisible({ timeout: 10000 });
    // 点击弹窗 overlay（元素自身，不是 .modal 子元素）
    await modal.evaluate(overlay => {
      const rect = overlay.getBoundingClientRect();
      overlay.dispatchEvent(new MouseEvent('click', {
        bubbles: true, cancelable: true, clientX: rect.left + 2, clientY: rect.top + 2
      }));
    });
    // 断言：#settingsModal 本身（不带 .show），遮罩点击后 .show 被移除
    await expect(page.locator('#settingsModal')).not.toHaveClass(/show/, { timeout: 8000 });
  });

  test('弹窗内超长内容可滚动（modal-body overflow-y ≠ hidden）', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', '仅桌面');
    await page.locator('#sideSettings').first().click();
    await expect(page.locator('#settingsModal.show')).toBeVisible({ timeout: 10000 });
    const bodyEl = page.locator('#settingsModal .modal-body, #settingsModal .wfm-body').first();
    if (await bodyEl.count() > 0) {
      const overflow = await bodyEl.evaluate(el => getComputedStyle(el).overflowY);
      console.log(`[弹窗滚动] modal-body overflow-y: ${overflow}`);
      expect(overflow, `弹窗 body overflow-y=${overflow}，不应为 hidden`).not.toBe('hidden');
    }
  });

  test('移动端：☰ 打开抽屉 / mh-x ≥ 36px', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', '仅移动端');
    const drawerBtn = page.locator('#btnDrawer');
    await expect(drawerBtn).toBeVisible({ timeout: 5000 });
    const btnBox = await drawerBtn.boundingBox();
    expect(btnBox, 'btnDrawer 无 BoundingBox').toBeTruthy();
    console.log(`[☰按钮] w=${btnBox.width.toFixed(1)} h=${btnBox.height.toFixed(1)}`);
    expect(btnBox.height, `☰ 按钮高度 ${btnBox.height.toFixed(1)}px < 40px`).toBeGreaterThanOrEqual(40);
    await drawerBtn.click();
    await page.waitForFunction(() => document.body.classList.contains('drawer-open'), null, { timeout: 10000 });
    await expect(page.locator('.side, #side')).toBeVisible({ timeout: 5000 });
    // 进入设置
    const settingsInDrawer = page.locator('#sideSettings').first();
    if (await settingsInDrawer.count() > 0 && await settingsInDrawer.isVisible()) {
      await settingsInDrawer.click();
      await expect(page.locator('#settingsModal.show')).toBeVisible({ timeout: 10000 });
      const closeX = page.locator('#settingsModal .mh-x').first();
      const box = await closeX.boundingBox();
      if (box) {
        console.log(`[移动端mh-x] w=${box.width.toFixed(1)} h=${box.height.toFixed(1)}`);
        expect(box.height, `移动端 mh-x 高度 ${box.height.toFixed(1)}px < 36px`).toBeGreaterThanOrEqual(36);
      }
      await closeX.click();
      await expect(page.locator('#settingsModal')).not.toHaveClass(/show/, { timeout: 8000 });
    }
  });
});

/* ═══════════════════════════════════════════════════════════
   区块 4：移动端导航 & 水平溢出（390px）
   ═══════════════════════════════════════════════════════════ */
test.describe('移动端导航与溢出', () => {
  test.beforeEach(async ({ page }) => {
    page.on('pageerror', err => { console.error('[pageerror]', err.message); });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await suppressRitualModal(page);
    await page.goto(`${BASE}/index.html`, { waitUntil: 'commit', timeout: 60000 });
    await waitBoot(page);
    await dismissAnyModal(page);
  });

  test('390px 今日视图：无水平溢出', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', '仅移动端');
    const overflow = await page.evaluate(() => ({
      body: document.body.scrollWidth,
      html: document.documentElement.scrollWidth
    }));
    console.log(`[水平溢出-今日] body=${overflow.body} html=${overflow.html} vw=390`);
    expect(overflow.body, `body 水平溢出 (scrollWidth=${overflow.body})`).toBeLessThanOrEqual(395);
    expect(overflow.html, `html 水平溢出 (scrollWidth=${overflow.html})`).toBeLessThanOrEqual(395);
  });

  test('底栏各 Tab 触控尺寸 ≥ 40px', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', '仅移动端');
    const tabs = page.locator('nav.mtab [data-nav]');
    const count = await tabs.count();
    console.log(`[底栏Tab数量] ${count}`);
    expect(count, '底栏 data-nav 按钮应 ≥ 4').toBeGreaterThanOrEqual(4);
    for (let i = 0; i < count; i++) {
      const tab = tabs.nth(i);
      if (!await tab.isVisible()) continue;
      const box = await tab.boundingBox();
      const nav = await tab.getAttribute('data-nav');
      if (box) {
        console.log(`  [data-nav=${nav}] w=${box.width.toFixed(1)} h=${box.height.toFixed(1)}`);
        expect(box.height, `底栏 [data-nav=${nav}] 高度 ${box.height.toFixed(1)}px < 40px`).toBeGreaterThanOrEqual(40);
      }
    }
  });

  test('底栏 Tab 点击切换视图有效', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', '仅移动端');
    const navTargets = ['today', 'insights', 'ai'];
    for (const name of navTargets) {
      const tab = page.locator(`nav.mtab [data-nav="${name}"]`);
      if (await tab.count() === 0) { console.log(`[底栏] 未找到 data-nav=${name}`); continue; }
      await tab.click();
      await page.waitForFunction(n => document.body.dataset.view === n, name, { timeout: 10000 });
      await expect(page.locator(`.main-scroll .view[data-view="${name}"].on`)).toBeVisible({ timeout: 5000 });
      await expect(tab).toHaveClass(/on/, { timeout: 5000 });
    }
  });

  test('390px 洞察视图：无水平溢出', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', '仅移动端');
    await page.locator('nav.mtab [data-nav="insights"]').click();
    await page.waitForFunction(() => document.body.dataset.view === 'insights', null, { timeout: 10000 });
    await page.waitForTimeout(500);
    const overflow = await page.evaluate(() => ({
      body: document.body.scrollWidth,
      html: document.documentElement.scrollWidth
    }));
    console.log(`[水平溢出-洞察] body=${overflow.body} vw=390`);
    expect(overflow.body, `洞察视图 body 水平溢出 (scrollWidth=${overflow.body})`).toBeLessThanOrEqual(395);
  });

  test('移动端今日任务行不超出视口右边', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', '仅移动端');
    const viewport = page.viewportSize();
    const rows = page.locator('#todaySlots .today-row');
    const rowCount = await rows.count();
    if (rowCount === 0) { console.log('[任务行] 无任务行'); return; }
    for (let i = 0; i < Math.min(rowCount, 5); i++) {
      const box = await rows.nth(i).boundingBox();
      if (!box) continue;
      const rightEdge = box.x + box.width;
      console.log(`  [today-row #${i}] rightEdge=${rightEdge.toFixed(1)} vw=${viewport.width}`);
      expect(rightEdge, `today-row #${i} 右溢出视口`).toBeLessThanOrEqual(viewport.width + 1);
    }
  });

  test('移动端 ⋯ 更多按钮触控尺寸 ≥ 40px', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', '仅移动端');
    // 确认在今日
    const todayTab = page.locator('nav.mtab [data-nav="today"]');
    if (await todayTab.count() > 0) await todayTab.click();
    await page.waitForFunction(() => document.body.dataset.view === 'today', null, { timeout: 10000 });
    const moreBtn = page.locator('#todaySlots [data-rowmore]').first();
    if (await moreBtn.count() === 0) { console.log('[更多按钮] 无任务行'); return; }
    const box = await moreBtn.boundingBox();
    if (box) {
      console.log(`[⋯按钮] w=${box.width.toFixed(1)} h=${box.height.toFixed(1)}`);
      expect(box.height, `⋯ 按钮高度 ${box.height.toFixed(1)}px < 40px`).toBeGreaterThanOrEqual(40);
    }
  });
});

/* ═══════════════════════════════════════════════════════════
   区块 5：实际可点击性（行操作 · 确认框类型 · 完成勾选）
   ═══════════════════════════════════════════════════════════ */
test.describe('实际可点击性', () => {
  test.beforeEach(async ({ page }) => {
    page.on('pageerror', err => { console.error('[pageerror]', err.message); });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await suppressRitualModal(page);
    await page.goto(`${BASE}/index.html`, { waitUntil: 'commit', timeout: 60000 });
    await waitBoot(page);
    await dismissAnyModal(page);
  });

  test('confirmModal 是页内实现，不使用原生 window.confirm', async ({ page }) => {
    // 拦截原生 confirm
    await page.evaluate(() => {
      window.__nativeConfirmCalled = false;
      const orig = window.confirm.bind(window);
      window.confirm = (...args) => {
        window.__nativeConfirmCalled = true;
        return orig(...args);
      };
    });
    // 检查 confirmModal 存在
    const hasConfirmModal = await page.evaluate(() => typeof window.confirmModal === 'function');
    expect(hasConfirmModal, 'confirmModal 函数不存在，可能使用原生 confirm').toBe(true);
    const wasNativeCalled = await page.evaluate(() => window.__nativeConfirmCalled);
    expect(wasNativeCalled, '加载时就调用了原生 confirm').toBe(false);
  });

  test('今日任务可从桌面清单或移动时间流完成并落盘', async ({ page }, testInfo) => {
    await page.clock.setFixedTime(new Date(2026, 11, 10, 8, 0));
    await page.evaluate(() => localStorage.removeItem('goalfocus.v4'));
    await page.addInitScript(installScheduleOrderFixtureScript());
    await page.reload({ waitUntil: 'commit' });
    await waitBoot(page);
    let ids;
    if (testInfo.project.name === 'mobile') {
      const task = page.locator('.today-mobile-stream [data-stream-id]:visible').first();
      await expect(task).toBeVisible();
      ids = await task.evaluate(button => ({ wfId: button.dataset.streamWf, nodeId: button.dataset.streamId }));
      await task.click();
      await page.locator('#psDone').click();
    } else {
      const checkBtn = page.locator('#todaySlots .today-row:not(.done):visible label.gf-row-check:visible').first();
      await expect(checkBtn).toBeVisible();
      ids = await checkBtn.locator('input[data-done][data-wf]').evaluate(input => ({
        wfId: input.dataset.wf, nodeId: input.dataset.done,
      }));
      await checkBtn.click();
    }
    await expect.poll(() => page.evaluate(({ wfId, nodeId }) =>
      JSON.parse(localStorage.getItem('goalfocus.workflows.v2')).workflows
        .find(w => w.id === wfId)?.nodes.find(n => n.id === nodeId)?.done, ids)).toBe(true);
  });

  test('规划视图树节点行操作按钮可见（桌面 hover）', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', '仅桌面');
    // 切到规划（桌面走 peach-nav，.ric 在桌面可能隐藏）
    const planBtn = page.locator('.peach-nav [data-nav="plan"], .main-nav [data-nav="plan"]').first();
    if (await planBtn.count() > 0) {
      await planBtn.click();
      await page.waitForFunction(() => document.body.dataset.view === 'plan', null, { timeout: 10000 });
    }
    const treeRow = page.locator('.trow').first();
    if (await treeRow.count() === 0) { console.log('[规划] 无树行'); return; }
    // hover 触发操作按钮
    await treeRow.hover();
    await page.waitForTimeout(200);
    // 操作按钮（编辑/删除等）
    const actBtn = treeRow.locator('button, [role="button"]').filter({ hasNOT: page.locator('.trow-toggle') }).first();
    if (await actBtn.count() === 0) { console.log('[规划行] 无操作按钮'); return; }
    const box = await actBtn.boundingBox();
    console.log(`[规划行操作] visible=${await actBtn.isVisible()} w=${box ? box.width.toFixed(1) : 'N/A'}`);
    expect(box, '规划行操作按钮无 BoundingBox').toBeTruthy();
  });

  test('顶栏进度条芯片有 aria-label 或可访问文本', async ({ page }, testInfo) => {
    const progressEl = page.locator('#progressChip, .progress-chip, [aria-label*="进度"]').first();
    if (await progressEl.count() > 0) {
      const label = await progressEl.getAttribute('aria-label');
      const title = await progressEl.getAttribute('title');
      const text = await progressEl.textContent();
      console.log(`[顶栏进度] aria-label="${label}" title="${title}" text="${(text||'').slice(0,30)}"`);
      // 至少有一种可访问标记
      expect(label || title || text, '顶栏进度条无可访问文本').toBeTruthy();
    }
  });

  test('规划视图：新建项目弹窗可用（点击关闭即可）', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', '仅桌面');
    // 切到规划（桌面走 peach-nav，避免匹配隐藏的 .ric 侧栏按钮）
    const planBtn = page.locator('.peach-nav [data-nav="plan"], .main-nav [data-nav="plan"]').first();
    if (await planBtn.count() > 0) {
      await planBtn.click();
      await page.waitForFunction(() => document.body.dataset.view === 'plan', null, { timeout: 10000 });
    }
    // 找新建项目按钮
    const newWfBtn = page.locator('#btnNewWorkflow, [data-new-wf], button:has-text("新建"), .wf-add-btn').first();
    if (await newWfBtn.count() === 0) { console.log('[新建项目] 未找到按钮'); return; }
    await newWfBtn.click();
    const modal = page.locator('#workflowMetaModal.show');
    await expect(modal).toBeVisible({ timeout: 10000 });
    // 弹窗打开，检查 mh-x
    const closeX = modal.locator('.mh-x').first();
    await expect(closeX).toBeVisible({ timeout: 5000 });
    const box = await closeX.boundingBox();
    console.log(`[新建项目弹窗mh-x] w=${box ? box.width.toFixed(1) : 'N/A'} h=${box ? box.height.toFixed(1) : 'N/A'}`);
    // 关闭
    await closeX.click();
    await expect(page.locator('#workflowMetaModal')).not.toHaveClass(/\bshow\b/, { timeout: 8000 });
  });
});
