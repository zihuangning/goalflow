// 深链接诊断脚本2 - 拦截 switchView 调用
const { chromium } = require('@playwright/test');

const BASE = 'http://127.0.0.1:4199';

async function main() {
  const browser = await chromium.launch({ headless: true });

  console.log('\n=== Test: 拦截 switchView 调用序列 ===');
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.error('[pageerror]', e.message));

  // First nav - load demo data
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

    // Intercept switchView calls
    window.__switchViewCalls = [];
    const orig = window.switchView;
    if (orig) {
      window.switchView = function(name, opts) {
        const caller = new Error().stack.split('\n')[2] || '';
        window.__switchViewCalls.push({ name, opts: opts ? JSON.stringify(opts) : undefined, caller: caller.trim() });
        return orig.apply(this, arguments);
      };
    } else {
      // switchView not yet defined, monkey-patch after scripts load
      window.__pendingSwitchViewPatch = true;
    }
  });

  await page.goto(BASE + '/index.html', { waitUntil: 'commit' });
  await page.waitForFunction(() => document.body && document.body.classList.contains('is-ready'), null, { timeout: 30000 });
  const v1 = await page.evaluate(() => document.body.dataset.view);
  console.log('1st nav result: body.view=' + v1);

  // Now patch and navigate to #/plan
  await page.addInitScript(() => {
    // On next navigation, intercept switchView
    window.__switchViewCalls = [];
    const origSV = window.switchView;
    if (typeof origSV === 'function') {
      window.switchView = function(name, opts) {
        const stack = new Error().stack.split('\n').slice(1, 3).join(' | ');
        window.__switchViewCalls.push({ name, silent: opts && opts.silent, stack: stack.trim() });
        return origSV.apply(this, arguments);
      };
    }
  });

  await page.goto(BASE + '/index.html#/plan', { waitUntil: 'commit' });
  await page.waitForFunction(() => document.body && document.body.classList.contains('is-ready'), null, { timeout: 30000 });
  const v2 = await page.evaluate(() => document.body.dataset.view);
  const calls = await page.evaluate(() => window.__switchViewCalls || []);
  console.log('2nd nav result: body.view=' + v2);
  console.log('switchView calls during 2nd nav:');
  calls.forEach((c, i) => console.log('  ' + i + '. switchView(' + c.name + ', silent=' + c.silent + ')'));

  await ctx.close();
  await browser.close();
}

main().catch(e => { console.error(e); process.exit(1); });
