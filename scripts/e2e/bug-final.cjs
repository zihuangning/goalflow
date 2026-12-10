// 最终Bug确认测试
const { chromium } = require('@playwright/test');
const BASE = 'http://127.0.0.1:4199';

function mkInitScript(dk, wk) {
  return `
    let meta = {};
    try { meta = JSON.parse(localStorage.getItem('goalfocus.meta.v1') || '{}'); } catch (e2) { meta = {}; }
    meta.ritual = { on: false, morningTime: '', eveningTime: '' };
    meta.alarmFired = meta.alarmFired || {};
    meta.alarmFired['ritual|' + '${dk}' + '|morning'] = true;
    meta.alarmFired['ritual|' + '${dk}' + '|evening'] = true;
    meta.alarmFired['weekplan|${wk}'] = true;
    meta.alarmFired['ritual|morning|${dk}'] = true;
    meta.alarmFired['ritual|evening|${dk}'] = true;
    meta.onboarded = true;
    localStorage.setItem('goalfocus.meta.v1', JSON.stringify(meta));
  `;
}

async function newPage(browser, isMobile) {
  const pad = n => (n < 10 ? '0' + n : '' + n);
  const now = new Date();
  const dk = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  t.setDate(t.getDate() - (t.getDay() + 6) % 7);
  const wk = t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());

  const ctx = await browser.newContext(isMobile ? {
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
  } : { viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.error('[pageerror]', e.message));
  await page.addInitScript(mkInitScript(dk, wk));
  await page.goto(BASE + '/index.html', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.body && document.body.classList.contains('is-ready'), null, { timeout: 30000 });
  // Dismiss any stray modals
  await page.evaluate(() => {
    document.querySelectorAll('.modal-mask.show').forEach(m => {
      const x = m.querySelector('.mh-x, [id$="Close"]');
      if (x) x.click(); else m.style.display = 'none';
    });
  });
  await page.waitForTimeout(400);
  return { ctx, page, dk };
}

async function main() {
  const browser = await chromium.launch({ headless: true });

  // ======================================================
  // BUG A: deep link hash change (同文档hash切视图)
  // ======================================================
  console.log('\n╔══ BUG A: 同文档 location.hash 变更不切视图 ══╗');
  {
    const { ctx, page } = await newPage(browser, false);
    const viewBefore = await page.evaluate(() => document.body.dataset.view);
    console.log('  Initial view:', viewBefore);
    // Change hash without reload (simulates shared link in iframe / in-app navigation)
    await page.evaluate(() => { window.location.hash = '#/plan'; });
    await page.waitForTimeout(500);
    const viewAfter = await page.evaluate(() => document.body.dataset.view);
    console.log('  After location.hash = "#/plan":', viewAfter);
    console.log('  Bug present:', viewAfter === viewBefore ? '⚠️ YES (view did not change)' : '✓ no');
    // Confirm nav button works
    await page.evaluate(() => document.querySelector('[data-nav="plan"]').click());
    await page.waitForTimeout(300);
    console.log('  Nav button works:', await page.evaluate(() => document.body.dataset.view) === 'plan' ? '✓' : '✗');
    await ctx.close();
  }

  // ======================================================
  // BUG B: mh-x Enter / Space key on ritual modal
  // ======================================================
  console.log('\n╔══ BUG B: 仪式弹窗 .mh-x 键盘关闭 ══╗');
  {
    const { ctx, page } = await newPage(browser, false);
    // Force open ritual modal via JS
    await page.evaluate(() => {
      if (typeof openRitualModal === 'function') openRitualModal('morning');
    });
    await page.waitForFunction(() => !!document.querySelector('.modal-mask.show'), null, { timeout: 5000 });
    await page.waitForTimeout(400);

    const modalId = await page.evaluate(() => {
      const m = document.querySelector('.modal-mask.show');
      return m ? m.id : 'none';
    });
    console.log('  Open modal id:', modalId);

    const closeBtn = await page.$('.modal-mask.show .mh-x');
    if (closeBtn) {
      const btnInfo = await page.evaluate(el => ({
        tag: el.tagName, type: el.type,
        html: el.outerHTML.slice(0, 80),
      }), closeBtn);
      console.log('  Close btn:', JSON.stringify(btnInfo));

      await closeBtn.focus();
      await page.waitForTimeout(200);
      const isFocused = await page.evaluate(el => document.activeElement === el, closeBtn);
      console.log('  Focused:', isFocused);

      await page.keyboard.press('Enter');
      await page.waitForTimeout(400);
      const afterEnter = await page.evaluate(() => !!document.querySelector('.modal-mask.show'));
      console.log('  After Enter → modal', afterEnter ? 'STILL OPEN ⚠️ BUG' : 'closed ✓');

      if (afterEnter) {
        // Also try Space
        await page.keyboard.press('Space');
        await page.waitForTimeout(300);
        const afterSpace = await page.evaluate(() => !!document.querySelector('.modal-mask.show'));
        console.log('  After Space → modal', afterSpace ? 'STILL OPEN' : 'closed ✓');

        // Fallback: click does work?
        if (afterSpace) {
          await closeBtn.click();
          await page.waitForTimeout(300);
          const afterClick = await page.evaluate(() => !!document.querySelector('.modal-mask.show'));
          console.log('  After click → modal', afterClick ? 'STILL OPEN' : 'closed ✓');
        }
      }
    } else {
      console.log('  No .mh-x in open modal');
    }
    await ctx.close();
  }

  // ======================================================
  // BUG C: 移动端 today-check checkbox (w=0, h=0)
  // ======================================================
  console.log('\n╔══ BUG C: 移动端任务勾选框零尺寸 ══╗');
  {
    const { ctx, page } = await newPage(browser, true);

    // Check the today view task rows
    const info = await page.evaluate(() => {
      const todayView = document.querySelector('.view[data-view="today"]');
      if (!todayView) return { error: 'no today view' };

      // Find .gf-row-check.today-check containers
      const containers = Array.from(todayView.querySelectorAll('.gf-row-check.today-check, .gf-row-check'));
      const containerInfo = containers.map(c => {
        const s = window.getComputedStyle(c);
        const r = c.getBoundingClientRect();
        return {
          class: c.className,
          display: s.display, overflow: s.overflow,
          w: Math.round(r.width), h: Math.round(r.height),
          childCount: c.children.length,
        };
      });

      // Find peach task items (the actual visible tasks)
      const peachItems = Array.from(todayView.querySelectorAll('.peach-t-item'));
      const peachInfo = peachItems.map(item => {
        const s = window.getComputedStyle(item);
        const r = item.getBoundingClientRect();
        return {
          class: item.className.split(' ').filter(c => c).join(' '),
          display: s.display,
          w: Math.round(r.width), h: Math.round(r.height),
          inViewport: r.top >= 0 && r.bottom <= window.innerHeight,
        };
      });

      // Check any element in today that covers task completion
      const doneButtons = Array.from(todayView.querySelectorAll('button[data-done], .done-btn, .complete-btn, [aria-label*="完成"], [aria-label*="done"]'));

      return {
        containerCount: containers.length,
        containers: containerInfo.slice(0, 3),
        peachItemCount: peachItems.length,
        peachItems: peachInfo.slice(0, 3),
        doneButtonCount: doneButtons.length,
        viewportHeight: window.innerHeight,
        viewportWidth: window.innerWidth,
      };
    });
    console.log('  Today view info:', JSON.stringify(info, null, 2));

    // Try to find what's inside the gf-row-check container
    const containerHTML = await page.evaluate(() => {
      const c = document.querySelector('.view[data-view="today"] .gf-row-check.today-check, .view[data-view="today"] .gf-row-check');
      return c ? c.parentElement ? c.parentElement.outerHTML.slice(0, 400) : c.outerHTML.slice(0, 400) : 'not found';
    });
    console.log('\n  Parent HTML of gf-row-check:', containerHTML);

    await ctx.close();
  }

  // ======================================================
  // BUG D: Escape key on settings modal (desktop)
  // ======================================================
  console.log('\n╔══ BUG D: 设置弹窗 Escape 关闭 ══╗');
  {
    const { ctx, page } = await newPage(browser, false);
    await page.evaluate(() => openSettingsModal());
    await page.waitForFunction(() => !!document.querySelector('#settingsModal.show'), null, { timeout: 5000 });
    await page.waitForTimeout(400);

    console.log('  Settings modal open: ✓');
    // Press Escape via keyboard
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    const afterEsc = await page.evaluate(() => !!document.querySelector('#settingsModal.show'));
    console.log('  After Escape → modal', afterEsc ? 'STILL OPEN ⚠️' : 'closed ✓');

    // Open again, test Escape from app keydown handler
    await page.evaluate(() => openSettingsModal());
    await page.waitForFunction(() => !!document.querySelector('#settingsModal.show'), null, { timeout: 5000 });
    // The app.js keydown handler: document.querySelectorAll('.modal-mask[style*="display: block"]')
    // openModalMask uses style="display:block" but settings uses .show class
    const displayStyle = await page.evaluate(() => {
      const m = document.getElementById('settingsModal');
      return m ? { style: m.style.display, className: m.className } : 'not found';
    });
    console.log('  Modal style check:', JSON.stringify(displayStyle));
    // The app.js global Escape handler looks for .modal-mask[style*="display: block"]
    // but #settingsModal uses CSS class .show, not inline style
    // This means the Escape handler in app.js line 249-253 won't close it!
    console.log('  Note: app.js Escape checks [style*="display: block"], settings uses .show class');
    await ctx.close();
  }

  await browser.close();
  console.log('\n✅ Bug final verification done');
}

main().catch(e => { console.error(e); process.exit(1); });
