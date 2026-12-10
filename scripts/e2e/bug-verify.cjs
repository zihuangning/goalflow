// 验证其他已发现Bug
const { chromium } = require('@playwright/test');
const BASE = 'http://127.0.0.1:4199';

async function setupPage(ctx) {
  const page = await ctx.newPage();
  page.on('pageerror', e => console.error('[pageerror]', e.message));

  const pad = n => (n < 10 ? '0' + n : '' + n);
  const now = new Date();
  const dk = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  t.setDate(t.getDate() - (t.getDay() + 6) % 7);
  const wk = t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());

  await page.addInitScript((args) => {
    const { dk, wk } = args;
    let meta = {};
    try { meta = JSON.parse(localStorage.getItem('goalfocus.meta.v1') || '{}'); } catch (e2) { meta = {}; }
    meta.ritual = { on: false };
    meta.alarmFired = meta.alarmFired || {};
    meta.alarmFired['ritual|' + dk + '|morning'] = true;
    meta.alarmFired['ritual|' + dk + '|evening'] = true;
    meta.alarmFired['weekplan|' + wk] = true;
    meta.onboarded = true;
    localStorage.setItem('goalfocus.meta.v1', JSON.stringify(meta));
  }, { dk, wk });

  return page;
}

async function main() {
  const browser = await chromium.launch({ headless: true });

  // ============ BUG 1: mh-x (close button) Enter key ============
  console.log('\n=== BUG 1: Modal close button Enter key ===');
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await setupPage(ctx);
    await page.goto(BASE + '/index.html', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.body && document.body.classList.contains('is-ready'), null, { timeout: 30000 });

    // Open settings modal
    await page.evaluate(() => {
      if (typeof openSettingsModal === 'function') openSettingsModal();
    });
    await page.waitForTimeout(500);

    const modalVisible = await page.evaluate(() => {
      const mask = document.querySelector('.modal-mask.show');
      return !!mask;
    });
    console.log('  Settings modal opened:', modalVisible);

    if (modalVisible) {
      // Find mh-x close button
      const closeBtn = await page.$('.mh-x');
      if (closeBtn) {
        // Focus it
        await closeBtn.focus();
        const focused = await page.evaluate(() => document.activeElement.classList.contains('mh-x'));
        console.log('  mh-x focused:', focused);

        // Press Enter
        await page.keyboard.press('Enter');
        await page.waitForTimeout(500);

        const modalStillVisible = await page.evaluate(() => !!document.querySelector('.modal-mask.show'));
        console.log('  Modal after Enter press:', modalStillVisible ? 'STILL OPEN (BUG)' : 'CLOSED (OK)');
      } else {
        console.log('  .mh-x not found');
      }
    }
    await ctx.close();
  }

  // ============ BUG 2: Backdrop click ============
  console.log('\n=== BUG 2: Modal backdrop click ===');
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await setupPage(ctx);
    await page.goto(BASE + '/index.html', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.body && document.body.classList.contains('is-ready'), null, { timeout: 30000 });

    await page.evaluate(() => {
      if (typeof openSettingsModal === 'function') openSettingsModal();
    });
    await page.waitForTimeout(500);

    const modalVisible = await page.evaluate(() => !!document.querySelector('.modal-mask.show'));
    console.log('  Modal opened:', modalVisible);

    if (modalVisible) {
      // Click on backdrop (the modal-mask itself, not the modal-box)
      const maskEl = await page.$('.modal-mask.show');
      if (maskEl) {
        const bbox = await maskEl.boundingBox();
        if (bbox) {
          // Click top-left corner (outside the modal box)
          await page.mouse.click(bbox.x + 10, bbox.y + 10);
          await page.waitForTimeout(500);
          const after = await page.evaluate(() => !!document.querySelector('.modal-mask.show'));
          console.log('  Modal after backdrop click:', after ? 'STILL OPEN' : 'CLOSED');
        }
      }
    }
    await ctx.close();
  }

  // ============ BUG 3: Mobile today checkbox ============
  console.log('\n=== BUG 3: Mobile today checkbox visibility ===');
  {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
    });
    const page = await setupPage(ctx);
    await page.goto(BASE + '/index.html', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.body && document.body.classList.contains('is-ready'), null, { timeout: 30000 });

    // Switch to today view
    await page.evaluate(() => { if (typeof switchView === 'function') switchView('today'); });
    await page.waitForTimeout(500);

    // Find checkboxes in the today pool
    const checkboxInfo = await page.evaluate(() => {
      const checks = Array.from(document.querySelectorAll('.today-pool input[type=checkbox], .tpool input[type=checkbox], .today-list input[type=checkbox]'));
      return checks.map(c => {
        const style = window.getComputedStyle(c);
        const rect = c.getBoundingClientRect();
        return {
          visible: style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0',
          display: style.display,
          visibility: style.visibility,
          opacity: style.opacity,
          width: rect.width,
          height: rect.height,
          inViewport: rect.top >= 0 && rect.bottom <= window.innerHeight,
        };
      });
    });
    console.log('  Today checkboxes found:', checkboxInfo.length);
    if (checkboxInfo.length > 0) {
      console.log('  First checkbox:', JSON.stringify(checkboxInfo[0]));
    }

    // Try broader search for checkboxes in today view
    const allCheckboxInfo = await page.evaluate(() => {
      const todayView = document.querySelector('.view[data-view="today"]');
      if (!todayView) return { error: 'no today view' };
      const checks = Array.from(todayView.querySelectorAll('input[type=checkbox]'));
      return {
        count: checks.length,
        sample: checks.slice(0, 3).map(c => {
          const s = window.getComputedStyle(c);
          const r = c.getBoundingClientRect();
          return {
            class: c.className,
            visible: s.display !== 'none' && s.visibility !== 'hidden' && parseFloat(s.opacity) > 0,
            display: s.display, visibility: s.visibility, opacity: s.opacity,
            w: Math.round(r.width), h: Math.round(r.height),
          };
        })
      };
    });
    console.log('  All today checkboxes:', JSON.stringify(allCheckboxInfo, null, 2));
    await ctx.close();
  }

  // ============ BUG 4: Keyboard navigation in modal (Tab trap) ============
  console.log('\n=== BUG 4: Modal Tab trap (a11y) ===');
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await setupPage(ctx);
    await page.goto(BASE + '/index.html', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.body && document.body.classList.contains('is-ready'), null, { timeout: 30000 });

    await page.evaluate(() => {
      if (typeof openSettingsModal === 'function') openSettingsModal();
    });
    await page.waitForTimeout(500);

    const modalVisible = await page.evaluate(() => !!document.querySelector('.modal-mask.show'));
    console.log('  Modal opened:', modalVisible);

    if (modalVisible) {
      // Check if focus is trapped in modal
      const focusInfo = await page.evaluate(() => {
        const modal = document.querySelector('.modal-mask.show .modal-box');
        const focused = document.activeElement;
        return {
          focusedElement: focused ? focused.tagName + (focused.id ? '#' + focused.id : '') + (focused.className ? '.' + focused.className.split(' ')[0] : '') : 'none',
          isFocusInModal: modal ? modal.contains(focused) : false,
        };
      });
      console.log('  Initial focus:', JSON.stringify(focusInfo));

      // Tab through several elements
      for (let i = 0; i < 8; i++) {
        await page.keyboard.press('Tab');
        await page.waitForTimeout(100);
      }

      const afterTabFocusInfo = await page.evaluate(() => {
        const modal = document.querySelector('.modal-mask.show .modal-box');
        const focused = document.activeElement;
        return {
          focusedElement: focused ? focused.tagName + (focused.id ? '#' + focused.id : '') + (focused.className ? '.' + focused.className.split(' ')[0] : '') : 'none',
          isFocusInModal: modal ? modal.contains(focused) : false,
          isBodyOrHtml: focused === document.body || focused === document.documentElement,
        };
      });
      console.log('  Focus after 8 Tabs:', JSON.stringify(afterTabFocusInfo));

      // Test Escape key
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
      const afterEsc = await page.evaluate(() => !!document.querySelector('.modal-mask.show'));
      console.log('  Modal after Escape:', afterEsc ? 'STILL OPEN (BUG)' : 'CLOSED (OK)');
    }
    await ctx.close();
  }

  // ============ BUG 5: Mobile nav overflow ============
  console.log('\n=== BUG 5: Mobile bottom nav tap ===');
  {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const page = await setupPage(ctx);
    await page.goto(BASE + '/index.html', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.body && document.body.classList.contains('is-ready'), null, { timeout: 30000 });

    const navInfo = await page.evaluate(() => {
      const mtab = document.querySelector('nav.mtab');
      if (!mtab) return { error: 'no mtab' };
      const style = window.getComputedStyle(mtab);
      const rect = mtab.getBoundingClientRect();
      const buttons = Array.from(mtab.querySelectorAll('button, [data-nav]'));
      return {
        display: style.display,
        bottom: rect.bottom,
        viewportHeight: window.innerHeight,
        buttonCount: buttons.length,
        buttons: buttons.map(b => ({
          text: b.textContent.trim().slice(0, 10),
          dataNav: b.dataset.nav,
          visible: window.getComputedStyle(b).display !== 'none',
          w: Math.round(b.getBoundingClientRect().width),
          h: Math.round(b.getBoundingClientRect().height),
        }))
      };
    });
    console.log('  Mobile nav:', JSON.stringify(navInfo, null, 2));

    // Try tapping plan nav
    const planBtn = await page.$('.mtab [data-nav="plan"], nav.mtab button[data-nav="plan"]');
    if (planBtn) {
      await planBtn.tap();
      await page.waitForTimeout(500);
      console.log('  After tap plan: body.view =', await page.evaluate(() => document.body.dataset.view));
    } else {
      console.log('  Plan nav button not found in mtab');
      // Try the peach nav
      const peachPlanBtn = await page.$('[data-nav="plan"]');
      if (peachPlanBtn) {
        const bbox = await peachPlanBtn.boundingBox();
        console.log('  Found [data-nav=plan] at:', JSON.stringify(bbox));
        const isVisible = await page.evaluate(el => {
          const s = window.getComputedStyle(el);
          return s.display !== 'none' && s.visibility !== 'hidden';
        }, peachPlanBtn);
        console.log('  Visible:', isVisible);
      }
    }
    await ctx.close();
  }

  await browser.close();
}

main().catch(e => { console.error(e); process.exit(1); });
