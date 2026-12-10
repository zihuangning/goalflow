// 检查移动端今日池任务渲染情况
const { chromium } = require('@playwright/test');
const BASE = 'http://127.0.0.1:4199';

async function main() {
  const browser = await chromium.launch({ headless: true });
  const pad = n => (n < 10 ? '0' + n : '' + n);
  const now = new Date();
  const dk = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  t.setDate(t.getDate() - (t.getDay() + 6) % 7);
  const wk = t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());

  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
  });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.error('[pageerror]', e.message));
  await page.addInitScript((args) => {
    const { dk, wk } = args;
    let meta = {};
    try { meta = JSON.parse(localStorage.getItem('goalfocus.meta.v1') || '{}'); } catch (e2) { meta = {}; }
    meta.ritual = { on: false, morningTime: '', eveningTime: '' };
    meta.alarmFired = meta.alarmFired || {};
    meta.alarmFired['ritual|' + dk + '|morning'] = true;
    meta.alarmFired['ritual|' + dk + '|evening'] = true;
    meta.alarmFired['ritual|morning|' + dk] = true;
    meta.alarmFired['ritual|evening|' + dk] = true;
    meta.alarmFired['weekplan|' + wk] = true;
    meta.onboarded = true;
    localStorage.setItem('goalfocus.meta.v1', JSON.stringify(meta));
  }, { dk, wk });

  await page.goto(BASE + '/index.html', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.body && document.body.classList.contains('is-ready'), null, { timeout: 30000 });
  await page.evaluate(() => {
    document.querySelectorAll('.modal-mask.show').forEach(m => {
      const x = m.querySelector('.mh-x, [id$="Close"]');
      if (x) x.click(); else m.style.display = 'none';
    });
  });
  await page.waitForTimeout(400);

  console.log('=== Mobile Today Pool Analysis ===\n');

  // Get detailed structure of today view
  const analysis = await page.evaluate(() => {
    const todayView = document.querySelector('.view[data-view="today"]');
    if (!todayView) return { error: 'no today view' };

    // Count all visible/hidden today tasks
    const todayRows = Array.from(todayView.querySelectorAll('.today-row'));
    const peachItems = Array.from(todayView.querySelectorAll('.peach-t-item'));

    // Check containers of .today-row
    const rowParents = new Set(todayRows.map(r => r.parentElement));
    const parentInfos = Array.from(rowParents).map(p => {
      if (!p) return null;
      const s = window.getComputedStyle(p);
      const r = p.getBoundingClientRect();
      return {
        tag: p.tagName,
        id: p.id,
        class: p.className,
        display: s.display,
        visibility: s.visibility,
        height: s.height,
        w: Math.round(r.width),
        h: Math.round(r.height),
      };
    }).filter(Boolean);

    // Get the pool container
    const poolContainer = todayView.querySelector('.tpool, .today-pool, .pool-list');
    const poolInfo = poolContainer ? {
      class: poolContainer.className,
      display: window.getComputedStyle(poolContainer).display,
      height: window.getComputedStyle(poolContainer).height,
      w: Math.round(poolContainer.getBoundingClientRect().width),
      h: Math.round(poolContainer.getBoundingClientRect().height),
    } : 'not found';

    // Check the stream container
    const streamContainer = todayView.querySelector('.peach-t-stream, .today-stream, [class*="stream"]');
    const streamInfo = streamContainer ? {
      class: streamContainer.className,
      display: window.getComputedStyle(streamContainer).display,
      h: Math.round(streamContainer.getBoundingClientRect().height),
    } : 'not found';

    // Check tasks data
    const taskData = todayRows.map(r => {
      const s = window.getComputedStyle(r);
      const rect = r.getBoundingClientRect();
      const checkbox = r.querySelector('input[type=checkbox]');
      const titleEl = r.querySelector('.gf-row-title, .today-txt');
      return {
        id: r.dataset.id,
        rowDisplay: s.display,
        rowH: Math.round(rect.height),
        rowW: Math.round(rect.width),
        checkboxSize: checkbox ? `${Math.round(checkbox.getBoundingClientRect().width)}x${Math.round(checkbox.getBoundingClientRect().height)}` : 'no checkbox',
        titleText: titleEl ? titleEl.textContent.trim().slice(0, 30) : 'no title',
      };
    });

    return {
      todayRowCount: todayRows.length,
      peachItemCount: peachItems.length,
      poolInfo,
      streamInfo,
      rowParents: parentInfos,
      taskData,
    };
  });

  console.log(JSON.stringify(analysis, null, 2));

  // Screenshot for visual verification
  await page.screenshot({ path: 'mobile-today.png', fullPage: false });
  console.log('\nScreenshot saved: mobile-today.png');

  await ctx.close();
  await browser.close();
}

main().catch(e => { console.error(e); process.exit(1); });
