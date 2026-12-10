// 深链接诊断脚本（临时，只读审查）
import { chromium } from './node_modules/playwright/index.js';

const BASE = 'http://127.0.0.1:4199';

async function main() {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();

  page.on('pageerror', e => console.error('[pageerror]', e.message));
  page.on('console', m => { if (m.type() === 'error') console.error('[console.error]', m.text()); });

  // addInitScript suppresses ritual
  await page.addInitScript(() => {
    const pad = n => (n < 10 ? '0' + n : '' + n);
    const now = new Date();
    const dk = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
    const t = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    t.setDate(t.getDate() - (t.getDay() + 6) % 7);
    const wk = t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
    let meta = {};
    try { meta = JSON.parse(localStorage.getItem('goalfocus.meta.v1') || '{}'); } catch (e2) { meta = {}; }
    meta.ritual = Object.assign({}, meta.ritual, { on: false });
    meta.alarmFired = meta.alarmFired || {};
    meta.alarmFired['ritual|' + dk + '|morning'] = true;
    meta.alarmFired['ritual|' + dk + '|evening'] = true;
    meta.alarmFired['weekplan|' + wk] = true;
    meta.onboarded = true;
    localStorage.setItem('goalfocus.meta.v1', JSON.stringify(meta));
  });

  console.log('\n=== 第一次导航: index.html (无hash) ===');
  await page.goto(BASE + '/index.html', { waitUntil: 'commit' });
  await page.waitForFunction(() => document.body && document.body.classList.contains('is-ready'), null, { timeout: 30000 });
  const view1 = await page.evaluate(() => document.body.dataset.view);
  const lsView1 = await page.evaluate(() => localStorage.getItem('goalflow.view'));
  const hasData = await page.evaluate(() => !!localStorage.getItem('goalfocus.workflows.v2'));
  console.log('body.dataset.view:', view1);
  console.log('localStorage goalflow.view:', lsView1);
  console.log('workflows.v2 exists:', hasData);

  console.log('\n=== 第二次导航: index.html#/plan ===');
  await page.goto(BASE + '/index.html#/plan', { waitUntil: 'commit' });
  await page.waitForFunction(() => document.body && document.body.classList.contains('is-ready'), null, { timeout: 30000 });
  const view2 = await page.evaluate(() => document.body.dataset.view);
  const lsView2 = await page.evaluate(() => localStorage.getItem('goalflow.view'));
  const hasOnClass = await page.evaluate(() => !!document.querySelector('.main-scroll .view[data-view="plan"].on'));
  const hash2 = await page.evaluate(() => location.hash);
  const hasDataAfter = await page.evaluate(() => !!localStorage.getItem('goalfocus.workflows.v2'));
  console.log('body.dataset.view:', view2);
  console.log('localStorage goalflow.view:', lsView2);
  console.log('.view[data-view="plan"].on exists:', hasOnClass);
  console.log('location.hash:', hash2);
  console.log('workflows.v2 exists after:', hasDataAfter);

  // Check what the VIEWS contains (to see if 'plan' is there)
  const viewsKeys = await page.evaluate(() => {
    try { return Object.keys(VIEWS || {}); } catch (e) { return 'VIEWS not found: ' + e.message; }
  });
  console.log('VIEWS keys:', JSON.stringify(viewsKeys));

  // Check the hash that was read by the app
  console.log('\n=== 第三次导航: 直接首次导航 index.html#/insights (无前置) ===');
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page2 = await ctx2.newPage();
  await page2.addInitScript(() => {
    const pad = n => (n < 10 ? '0' + n : '' + n);
    const now = new Date();
    const dk = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
    const t = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    t.setDate(t.getDate() - (t.getDay() + 6) % 7);
    const wk = t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
    let meta = {};
    try { meta = JSON.parse(localStorage.getItem('goalfocus.meta.v1') || '{}'); } catch (e2) { meta = {}; }
    meta.ritual = Object.assign({}, meta.ritual, { on: false });
    meta.alarmFired = meta.alarmFired || {};
    meta.alarmFired['ritual|' + dk + '|morning'] = true;
    meta.alarmFired['ritual|' + dk + '|evening'] = true;
    meta.alarmFired['weekplan|' + wk] = true;
    meta.onboarded = true;
    localStorage.setItem('goalfocus.meta.v1', JSON.stringify(meta));
    // Also set a valid demo data to skip loadDemo
    if (!localStorage.getItem('goalfocus.workflows.v2')) {
      localStorage.setItem('goalfocus.workflows.v2', JSON.stringify({
        activeWorkflowId: 'wf_test',
        workflows: [{ id: 'wf_test', name: 'Test Goal', nodes: [{ id: 'n1', val: 'Task 1', scale: 'day', im: 4, ur: 2 }] }]
      }));
    }
  });
  await page2.goto(BASE + '/index.html#/insights', { waitUntil: 'commit' });
  await page2.waitForFunction(() => document.body && document.body.classList.contains('is-ready'), null, { timeout: 30000 });
  const view3 = await page2.evaluate(() => document.body.dataset.view);
  const hash3 = await page2.evaluate(() => location.hash);
  console.log('body.dataset.view (fresh ctx, #/insights):', view3);
  console.log('location.hash:', hash3);

  await browser.close();
}

main().catch(e => { console.error(e); process.exit(1); });
