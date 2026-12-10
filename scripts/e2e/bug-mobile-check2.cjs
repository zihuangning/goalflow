// 检查移动端今日池 details 展开控件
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

  const detailsInfo = await page.evaluate(() => {
    const details = document.getElementById('peachExecAll');
    if (!details) return { found: false };
    const s = window.getComputedStyle(details);
    const r = details.getBoundingClientRect();
    const summary = details.querySelector('summary');
    const sumInfo = summary ? {
      text: summary.textContent.trim(),
      display: window.getComputedStyle(summary).display,
      h: Math.round(summary.getBoundingClientRect().height),
      w: Math.round(summary.getBoundingClientRect().width),
    } : null;
    const body = details.querySelector('.peach-exec-body');
    return {
      found: true,
      open: details.open,
      display: s.display,
      h: Math.round(r.height),
      w: Math.round(r.width),
      summary: sumInfo,
      bodyH: body ? Math.round(body.getBoundingClientRect().height) : 'no body',
    };
  });
  console.log('peachExecAll details:', JSON.stringify(detailsInfo, null, 2));

  // Check if it exists in the DOM at all
  const inDOM = await page.evaluate(() => !!document.querySelector('.peach-exec-all, #peachExecAll'));
  const inDOMClass = await page.evaluate(() => !!document.querySelector('.peach-exec-all'));
  console.log('In DOM (by id):', inDOM, '(by class):', inDOMClass);

  // Get the entire today view HTML structure (containers only)
  const todayStructure = await page.evaluate(() => {
    const todayView = document.querySelector('.view[data-view="today"]');
    if (!todayView) return 'no today view';
    // Get direct children
    const kids = Array.from(todayView.children).map(c => {
      const r = c.getBoundingClientRect();
      return {
        tag: c.tagName,
        id: c.id,
        class: c.className.split(' ').filter(x=>x).join(' '),
        h: Math.round(r.height),
        w: Math.round(r.width),
      };
    });
    return kids;
  });
  console.log('\nToday view children:', JSON.stringify(todayStructure, null, 2));

  await ctx.close();
  await browser.close();
}

main().catch(e => { console.error(e); process.exit(1); });
