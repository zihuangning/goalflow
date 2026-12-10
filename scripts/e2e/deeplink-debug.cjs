// 深链接诊断脚本（临时，只读审查）
const { chromium } = require('@playwright/test');

const BASE = 'http://127.0.0.1:4199';

async function main() {
  const browser = await chromium.launch({ headless: true });

  // Test A: 两次导航
  console.log('\n=== Test A: 两次导航（beforeEach 模式）===');
  const ctxA = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageA = await ctxA.newPage();
  pageA.on('pageerror', e => console.error('[pageerror]', e.message));
  await pageA.addInitScript(() => {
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

  // 第一次导航 (index.html)
  await pageA.goto(BASE + '/index.html', { waitUntil: 'commit' });
  await pageA.waitForFunction(() => document.body && document.body.classList.contains('is-ready'), null, { timeout: 30000 });
  const v1 = await pageA.evaluate(() => document.body.dataset.view);
  const lsV1 = await pageA.evaluate(() => localStorage.getItem('goalflow.view'));
  console.log('After 1st nav (index.html): body.view=' + v1 + ' ls.view=' + lsV1);

  // 第二次导航 (#/plan)
  await pageA.goto(BASE + '/index.html#/plan', { waitUntil: 'commit' });
  await pageA.waitForFunction(() => document.body && document.body.classList.contains('is-ready'), null, { timeout: 30000 });
  const v2 = await pageA.evaluate(() => document.body.dataset.view);
  const lsV2 = await pageA.evaluate(() => localStorage.getItem('goalflow.view'));
  const hasPlanOn = await pageA.evaluate(() => !!document.querySelector('.main-scroll .view[data-view="plan"].on'));
  console.log('After 2nd nav (#/plan):   body.view=' + v2 + ' ls.view=' + lsV2 + ' plan.on=' + hasPlanOn);

  // Check if demo loaded (new user path uses switchView('today'))
  const isNewUser = await pageA.evaluate(() => !localStorage.getItem('goalfocus.workflows.v2'));
  console.log('No workflows.v2 (new user path):', isNewUser);

  // Check VIEWS object
  const views = await pageA.evaluate(() => { try { return JSON.stringify(Object.keys(VIEWS)); } catch(e) { return 'ERROR: ' + e.message; } });
  console.log('VIEWS keys:', views);

  await ctxA.close();

  // Test B: 新 Context 直接访问 #/plan (全新 localStorage)
  console.log('\n=== Test B: 全新 Context，直接访问 index.html#/plan ===');
  const ctxB = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageB = await ctxB.newPage();
  await pageB.addInitScript(() => {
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
    // Pre-seed workflows to avoid demo path (which calls switchView('today'))
    if (!localStorage.getItem('goalfocus.workflows.v2')) {
      localStorage.setItem('goalfocus.workflows.v2', JSON.stringify({
        activeWorkflowId: 'wf1',
        workflows: [{ id: 'wf1', name: '测试目标', nodes: [{ id: 'n1', val: '测试任务', im: 3, ur: 2, scale: 'day' }] }]
      }));
    }
  });
  await pageB.goto(BASE + '/index.html#/plan', { waitUntil: 'commit' });
  await pageB.waitForFunction(() => document.body && document.body.classList.contains('is-ready'), null, { timeout: 30000 });
  const vB = await pageB.evaluate(() => document.body.dataset.view);
  const hasPlanOnB = await pageB.evaluate(() => !!document.querySelector('.main-scroll .view[data-view="plan"].on'));
  console.log('body.view=' + vB + ' plan.on=' + hasPlanOnB);
  await ctxB.close();

  await browser.close();
}

main().catch(e => { console.error(e); process.exit(1); });
