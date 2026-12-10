// 深链接诊断3 - 通过 console.log 拦截
const { chromium } = require('@playwright/test');
const BASE = 'http://127.0.0.1:4199';

async function main() {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();

  const logs = [];
  page.on('console', m => { if (m.text().startsWith('[DEEPLINK_DEBUG]')) logs.push(m.text()); });
  page.on('pageerror', e => console.error('[pageerror]', e.message));

  // Add init script that patches console to intercept hash reading
  await page.addInitScript(() => {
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

    // Monitor location.hash by patching Object.defineProperty on location
    // We'll use MutationObserver on body to track class changes
    const observer = new MutationObserver(mutations => {
      for (const m of mutations) {
        if (m.type === 'attributes' && m.attributeName === 'data-view') {
          console.log('[DEEPLINK_DEBUG] body.data-view changed to: ' + document.body.dataset.view + ' hash=' + location.hash + ' ls.view=' + localStorage.getItem('goalflow.view'));
        }
      }
    });
    observer.observe(document.body, { attributes: true, attributeFilter: ['data-view'] });

    // Also log what hash is on page load
    window.addEventListener('DOMContentLoaded', () => {
      console.log('[DEEPLINK_DEBUG] DOMContentLoaded hash=' + location.hash + ' ls.view=' + localStorage.getItem('goalflow.view'));
    });
  });

  // First navigation
  await page.goto(BASE + '/index.html', { waitUntil: 'commit' });
  await page.waitForFunction(() => document.body && document.body.classList.contains('is-ready'), null, { timeout: 30000 });
  console.log('\n=== After 1st nav ===');
  console.log('body.view:', await page.evaluate(() => document.body.dataset.view));
  logs.forEach(l => console.log('  LOG:', l));
  logs.length = 0;

  // Second navigation
  await page.goto(BASE + '/index.html#/plan', { waitUntil: 'commit' });
  await page.waitForFunction(() => document.body && document.body.classList.contains('is-ready'), null, { timeout: 30000 });
  await page.waitForTimeout(500);
  console.log('\n=== After 2nd nav (#/plan) ===');
  console.log('body.view:', await page.evaluate(() => document.body.dataset.view));
  console.log('location.hash:', await page.evaluate(() => location.hash));
  console.log('localStorage goalflow.view:', await page.evaluate(() => localStorage.getItem('goalflow.view')));
  console.log('workflows.v2 exists:', await page.evaluate(() => !!localStorage.getItem('goalfocus.workflows.v2')));
  console.log('META onboarded:', await page.evaluate(() => {
    try { return JSON.parse(localStorage.getItem('goalfocus.meta.v1')).onboarded; } catch(e) { return 'ERROR'; }
  }));
  logs.forEach(l => console.log('  LOG:', l));
  logs.length = 0;

  // Check if loadDemo was called (via state)
  const demoInfo = await page.evaluate(() => {
    try {
      return {
        startedWithDemo: state && state.meta && state.meta.journey && state.meta.journey.startedWithDemo,
        workflowCount: state && state.workflows ? state.workflows.length : 'N/A',
      };
    } catch(e) { return 'Error: ' + e.message; }
  });
  console.log('Demo info:', JSON.stringify(demoInfo));

  await ctx.close();
  await browser.close();
}

main().catch(e => { console.error(e); process.exit(1); });
