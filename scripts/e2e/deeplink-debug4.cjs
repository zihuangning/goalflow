// 深链接诊断4 - 拦截 localStorage.setItem 和 body.dataset.view 追踪调用栈
const { chromium } = require('@playwright/test');
const BASE = 'http://127.0.0.1:4199';

async function main() {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();

  page.on('console', m => {
    const t = m.text();
    if (t.startsWith('[TRACK]')) console.log(t);
  });
  page.on('pageerror', e => console.error('[pageerror]', e.message));

  await page.addInitScript(() => {
    // Suppress ritual modal
    const pad = n => (n < 10 ? '0' + n : '' + n);
    const now = new Date();
    const dk = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
    const t = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    t.setDate(t.getDate() - (t.getDay() + 6) % 7);
    const wk = t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
    let meta = {};
    try { meta = JSON.parse(localStorage.getItem('goalfocus.meta.v1') || '{}'); } catch (e2) { meta = {}; }
    meta.ritual = { on: false };
    meta.alarmFired = meta.alarmFired || {};
    meta.alarmFired['ritual|' + dk + '|morning'] = true;
    meta.alarmFired['ritual|' + dk + '|evening'] = true;
    meta.alarmFired['weekplan|' + wk] = true;
    meta.onboarded = true;
    localStorage.setItem('goalfocus.meta.v1', JSON.stringify(meta));

    // Intercept localStorage.setItem for goalflow.view
    const origSet = localStorage.setItem.bind(localStorage);
    localStorage.setItem = function(key, value) {
      if (key === 'goalflow.view') {
        const stack = new Error().stack || '';
        const lines = stack.split('\n').slice(1, 6).join(' | ');
        console.log('[TRACK] ls.setItem("goalflow.view", "' + value + '") @ ' + lines);
      }
      return origSet(key, value);
    };
  });

  // === First nav ===
  console.log('\n=== First nav (no hash) ===');
  await page.goto(BASE + '/index.html', { waitUntil: 'commit' });
  await page.waitForFunction(() => document.body && document.body.classList.contains('is-ready'), null, { timeout: 30000 });
  console.log('After 1st nav: body.view =', await page.evaluate(() => document.body.dataset.view));

  // === Second nav ===
  console.log('\n=== Second nav (#/plan) ===');
  await page.goto(BASE + '/index.html#/plan', { waitUntil: 'commit' });
  await page.waitForFunction(() => document.body && document.body.classList.contains('is-ready'), null, { timeout: 30000 });
  await page.waitForTimeout(300);
  console.log('After 2nd nav: body.view =', await page.evaluate(() => document.body.dataset.view));
  console.log('localStorage goalflow.view =', await page.evaluate(() => localStorage.getItem('goalflow.view')));

  await ctx.close();
  await browser.close();
}

main().catch(e => { console.error(e); process.exit(1); });
