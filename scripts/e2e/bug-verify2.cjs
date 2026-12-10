// 更精确的Bug验证
const { chromium } = require('@playwright/test');
const BASE = 'http://127.0.0.1:4199';

async function withPage(browser, isMobile, fn) {
  const ctx = await browser.newContext(isMobile ? {
    viewport: { width: 390, height: 844 },
    isMobile: true, hasTouch: true,
  } : { viewport: { width: 1280, height: 800 } });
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
    meta.alarmFired['ritual|morning|' + dk] = true;
    meta.alarmFired['ritual|evening|' + dk] = true;
    meta.onboarded = true;
    // Also disable ritual modal via flag
    meta.ritual = { on: false, morningTime: '', eveningTime: '' };
    localStorage.setItem('goalfocus.meta.v1', JSON.stringify(meta));
  }, { dk, wk });

  await page.goto(BASE + '/index.html', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.body && document.body.classList.contains('is-ready'), null, { timeout: 30000 });

  // Dismiss any existing modal
  const hasModal = await page.evaluate(() => !!document.querySelector('.modal-mask.show'));
  if (hasModal) {
    await page.evaluate(() => {
      document.querySelectorAll('.modal-mask.show').forEach(m => {
        // Try clicking close button
        const closeBtn = m.querySelector('.mh-x, [aria-label="关闭"], button[data-dismiss]');
        if (closeBtn) closeBtn.click();
        else m.style.display = 'none';
      });
    });
    await page.waitForTimeout(300);
  }

  try {
    await fn(page);
  } finally {
    await ctx.close();
  }
}

async function main() {
  const browser = await chromium.launch({ headless: true });

  // ============ BUG 1: mh-x Enter key ============
  console.log('\n=== BUG 1: .mh-x Enter key doesn\'t close modal ===');
  await withPage(browser, false, async (page) => {
    await page.evaluate(() => openSettingsModal());
    await page.waitForFunction(() => !!document.querySelector('.modal-mask.show'), null, { timeout: 5000 });
    await page.waitForTimeout(300);

    const modalInfo = await page.evaluate(() => {
      const mask = document.querySelector('.modal-mask.show');
      if (!mask) return { error: 'no modal' };
      const closeBtn = mask.querySelector('.mh-x');
      if (!closeBtn) return { error: 'no .mh-x' };
      const rect = closeBtn.getBoundingClientRect();
      return {
        closeBtnTag: closeBtn.tagName,
        closeBtnType: closeBtn.type || 'N/A',
        closeBtnAriaLabel: closeBtn.getAttribute('aria-label'),
        closeBtnHtml: closeBtn.outerHTML.slice(0, 100),
        w: rect.width, h: rect.height,
      };
    });
    console.log('  Close btn info:', JSON.stringify(modalInfo, null, 2));

    if (!modalInfo.error) {
      // Focus and press Enter
      await page.focus('.mh-x');
      await page.waitForTimeout(200);
      const beforeEnter = await page.evaluate(() => ({
        activeTag: document.activeElement.tagName,
        isMhx: document.activeElement.classList.contains('mh-x'),
      }));
      console.log('  Before Enter:', JSON.stringify(beforeEnter));

      await page.keyboard.press('Enter');
      await page.waitForTimeout(500);

      const modalAfter = await page.evaluate(() => !!document.querySelector('.modal-mask.show'));
      console.log('  After Enter → modal', modalAfter ? 'STILL OPEN ⚠️ BUG CONFIRMED' : 'closed ✓');

      // Also test Space key
      if (modalAfter) {
        await page.keyboard.press('Space');
        await page.waitForTimeout(300);
        const modalAfterSpace = await page.evaluate(() => !!document.querySelector('.modal-mask.show'));
        console.log('  After Space → modal', modalAfterSpace ? 'STILL OPEN' : 'closed ✓');
      }

      // Test click does work
      if (await page.evaluate(() => !!document.querySelector('.modal-mask.show'))) {
        await page.click('.mh-x');
        await page.waitForTimeout(300);
        console.log('  After click → modal', await page.evaluate(() => !!document.querySelector('.modal-mask.show')) ? 'STILL OPEN' : 'closed ✓');
      }
    }
  });

  // ============ BUG 2: Backdrop click ============
  console.log('\n=== BUG 2: Modal backdrop click ===');
  await withPage(browser, false, async (page) => {
    // Open a node action modal (maybe easier to dismiss)
    await page.evaluate(() => openSettingsModal());
    await page.waitForFunction(() => !!document.querySelector('.modal-mask.show'), null, { timeout: 5000 });
    await page.waitForTimeout(300);

    // Check backdrop click handlers
    const backdropInfo = await page.evaluate(() => {
      const mask = document.querySelector('.modal-mask.show');
      if (!mask) return { error: 'no modal' };
      // Check if mask has onclick or event that closes it
      const hasOnClick = !!mask.onclick;
      const html = mask.outerHTML.slice(0, 200);
      return { hasOnClick, hasClass: mask.className, html };
    });
    console.log('  Backdrop info:', JSON.stringify(backdropInfo));

    // Note: Intentionally non-dismissable modals are by design
    // Let's check openModalMask code behavior
    const escResult = await page.evaluate(() => {
      const mask = document.querySelector('.modal-mask.show');
      if (!mask) return 'no modal';
      // Press Escape via keyboard event
      return 'modal visible';
    });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    const afterEsc = await page.evaluate(() => !!document.querySelector('.modal-mask.show'));
    console.log('  After Escape → modal', afterEsc ? 'STILL OPEN' : 'closed ✓');
  });

  // ============ BUG 3: Mobile checkbox size ============
  console.log('\n=== BUG 3: Mobile today pool checkbox size ===');
  await withPage(browser, true, async (page) => {
    // Switch to today view
    const todayBtn = await page.$('[data-nav="today"]');
    if (todayBtn) await todayBtn.tap().catch(() => {});
    await page.waitForTimeout(500);

    const checkInfo = await page.evaluate(() => {
      const todayView = document.querySelector('.view[data-view="today"]');
      if (!todayView) return { error: 'no today view', bodyView: document.body.dataset.view };

      // Check MIT card first
      const mitCard = todayView.querySelector('.mit-card, .mit, .today-mit');
      const mitInfo = mitCard ? {
        exists: true,
        html: mitCard.outerHTML.slice(0, 200),
      } : { exists: false };

      // Check all checkboxes
      const checks = Array.from(todayView.querySelectorAll('input[type=checkbox]'));
      const checkData = checks.map(c => {
        const s = window.getComputedStyle(c);
        const r = c.getBoundingClientRect();
        return {
          id: c.id || 'no-id',
          class: c.className || 'no-class',
          display: s.display, visibility: s.visibility, opacity: s.opacity,
          w: Math.round(r.width), h: Math.round(r.height),
          pointerEvents: s.pointerEvents,
          position: s.position,
          cssWidth: s.width, cssHeight: s.height,
          parentClass: c.parentElement ? c.parentElement.className : 'N/A',
        };
      });

      // Try to find the actual task rows
      const taskRows = Array.from(todayView.querySelectorAll('.trow, .task-row, .pool-item, .tpool-row'));
      return {
        checkboxCount: checks.length,
        checkboxData: checkData,
        taskRowCount: taskRows.length,
        mitInfo,
        viewVisible: window.getComputedStyle(todayView).display !== 'none',
        scrollTop: document.querySelector('.main-scroll')?.scrollTop || 0,
      };
    });
    console.log('  Mobile checkbox info:', JSON.stringify(checkInfo, null, 2));

    // Check if there's something covering the checkboxes
    if (checkInfo.checkboxData && checkInfo.checkboxData.length > 0) {
      const firstCheck = checkInfo.checkboxData[0];
      if (firstCheck.w === 0 || firstCheck.h === 0) {
        // Check CSS rules
        const cssRules = await page.evaluate(() => {
          const check = document.querySelector('.view[data-view="today"] input[type=checkbox]');
          if (!check) return 'no checkbox';
          const sheets = Array.from(document.styleSheets);
          const matches = [];
          for (const sheet of sheets) {
            try {
              const rules = Array.from(sheet.cssRules || []);
              for (const rule of rules) {
                if (rule.selectorText && rule.selectorText.includes('checkbox')) {
                  matches.push({ selector: rule.selectorText, cssText: rule.style.cssText.slice(0, 100) });
                }
              }
            } catch (e) { }
          }
          return matches;
        });
        console.log('  CSS checkbox rules:', JSON.stringify(cssRules, null, 2));
      }
    }
  });

  // ============ BUG 4: Tab trap verification ============
  console.log('\n=== BUG 4: Modal tab trap - detailed check ===');
  await withPage(browser, false, async (page) => {
    await page.evaluate(() => openSettingsModal());
    await page.waitForFunction(() => !!document.querySelector('.modal-mask.show'), null, { timeout: 5000 });
    await page.waitForTimeout(300);

    const structureInfo = await page.evaluate(() => {
      const mask = document.querySelector('.modal-mask.show');
      if (!mask) return { error: 'no modal' };
      const box = mask.querySelector('.modal-box, .modal-content, [role=dialog]');
      const focusableInMask = Array.from(mask.querySelectorAll('button, input, select, textarea, [tabindex]:not([tabindex="-1"])'));
      const focusableInBox = box ? Array.from(box.querySelectorAll('button, input, select, textarea, [tabindex]:not([tabindex="-1"])')) : [];
      return {
        hasMask: true,
        boxSelector: box ? (box.className || box.tagName) : 'NOT FOUND',
        focusableInMaskCount: focusableInMask.length,
        focusableInBoxCount: focusableInBox.length,
        currentFocus: document.activeElement ? document.activeElement.tagName + '#' + document.activeElement.id : 'none',
        isFocusInMask: mask.contains(document.activeElement),
      };
    });
    console.log('  Modal structure:', JSON.stringify(structureInfo, null, 2));

    // Tab 10 times and check focus escapes modal
    let escapeCount = 0;
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press('Tab');
      await page.waitForTimeout(80);
      const inModal = await page.evaluate(() => {
        const mask = document.querySelector('.modal-mask.show');
        return mask ? mask.contains(document.activeElement) : false;
      });
      if (!inModal) escapeCount++;
    }
    console.log('  Focus escaped modal during 10 tabs:', escapeCount, 'times');
    console.log('  Tab trap working:', escapeCount === 0 ? 'YES ✓' : 'NO ⚠️ ESCAPED ' + escapeCount + ' TIMES');
  });

  await browser.close();
}

main().catch(e => { console.error(e); process.exit(1); });
