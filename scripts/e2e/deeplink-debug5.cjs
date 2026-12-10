// 深链接诊断5 - 验证深链接在全量刷新下是否工作
// 场景：已有数据 + 直接访问 index.html#/plan（真实用户场景）
const { chromium } = require('@playwright/test');
const BASE = 'http://127.0.0.1:4199';

async function main() {
  const browser = await chromium.launch({ headless: true });

  // ============ SCENARIO A: 预埋数据然后全新访问 #/plan ============
  console.log('\n=== SCENARIO A: 预埋数据 → 全新页面访问 #/plan ===');
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();

    page.on('console', m => { if (m.text().startsWith('[TRACK]')) console.log(m.text()); });
    page.on('pageerror', e => console.error('[pageerror]', e.message));

    const pad = n => (n < 10 ? '0' + n : '' + n);
    const now = new Date();
    const dk = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
    const t = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    t.setDate(t.getDate() - (t.getDay() + 6) % 7);
    const wk = t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());

    // Step 1: 先用无hash页面让应用加载demo数据
    await page.addInitScript(() => {
      let meta = {};
      try { meta = JSON.parse(localStorage.getItem('goalfocus.meta.v1') || '{}'); } catch (e2) { meta = {}; }
      meta.ritual = { on: false };
      meta.onboarded = true;
      localStorage.setItem('goalfocus.meta.v1', JSON.stringify(meta));
    });
    await page.goto(BASE + '/index.html', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.body && document.body.classList.contains('is-ready'), null, { timeout: 30000 });
    const hasData = await page.evaluate(() => !!localStorage.getItem('goalfocus.workflows.v2'));
    console.log('  After boot: has workflow data =', hasData);

    // Step 2: 新建context（模拟有数据的用户直接访问 #/plan）
    await ctx.close();
  }

  // ============ SCENARIO B: 有数据的用户直接用 #/plan 访问 ============
  console.log('\n=== SCENARIO B: 新Context，从 #/plan 直接启动 ===');
  {
    // 预先在新context里埋入demo数据
    const setupCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const setupPage = await setupCtx.newPage();
    await setupPage.addInitScript(() => {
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
    });
    await setupPage.goto(BASE + '/index.html', { waitUntil: 'networkidle' });
    await setupPage.waitForFunction(() => document.body && document.body.classList.contains('is-ready'), null, { timeout: 30000 });
    const hasData = await setupPage.evaluate(() => !!localStorage.getItem('goalfocus.workflows.v2'));
    console.log('  Setup: has workflow data =', hasData);
    console.log('  Setup: view =', await setupPage.evaluate(() => document.body.dataset.view));

    // 获取localStorage数据
    const storageData = await setupPage.evaluate(() => {
      const result = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        result[key] = localStorage.getItem(key);
      }
      return result;
    });
    await setupCtx.close();

    // 新建带数据的context
    const testCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      storageState: {
        cookies: [],
        origins: [{
          origin: BASE,
          localStorage: Object.entries(storageData).map(([name, value]) => ({ name, value }))
        }]
      }
    });
    const testPage = await testCtx.newPage();
    testPage.on('pageerror', e => console.error('[pageerror]', e.message));
    testPage.on('console', m => { if (m.text().startsWith('[TRACK]')) console.log(m.text()); });

    await testPage.addInitScript(() => {
      const origSet = localStorage.setItem.bind(localStorage);
      localStorage.setItem = function(key, value) {
        if (key === 'goalflow.view') {
          const stack = new Error().stack || '';
          const lines = stack.split('\n').slice(1, 5).join(' | ');
          console.log('[TRACK] ls.setItem("goalflow.view", "' + value + '")');
        }
        return origSet(key, value);
      };
    });

    // 直接用 #/plan 访问
    await testPage.goto(BASE + '/index.html#/plan', { waitUntil: 'networkidle' });
    await testPage.waitForFunction(() => document.body && document.body.classList.contains('is-ready'), null, { timeout: 30000 });
    await testPage.waitForTimeout(300);

    console.log('  Result: body.view =', await testPage.evaluate(() => document.body.dataset.view));
    console.log('  Result: goalflow.view =', await testPage.evaluate(() => localStorage.getItem('goalflow.view')));
    console.log('  Result: location.hash =', await testPage.evaluate(() => location.hash));

    await testCtx.close();
  }

  // ============ SCENARIO C: 同文档hash变更（无reload） ============
  console.log('\n=== SCENARIO C: 同文档 hash 变更（无全量 reload）===');
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      let meta = {};
      try { meta = JSON.parse(localStorage.getItem('goalfocus.meta.v1') || '{}'); } catch (e2) { meta = {}; }
      meta.ritual = { on: false };
      meta.onboarded = true;
      localStorage.setItem('goalfocus.meta.v1', JSON.stringify(meta));
    });
    await page.goto(BASE + '/index.html', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.body && document.body.classList.contains('is-ready'), null, { timeout: 30000 });
    console.log('  Before hash change: body.view =', await page.evaluate(() => document.body.dataset.view));
    // 用JS改hash（不reload）
    await page.evaluate(() => { location.hash = '#/plan'; });
    await page.waitForTimeout(500);
    console.log('  After hash change (#/plan): body.view =', await page.evaluate(() => document.body.dataset.view));
    // 对比：通过nav按钮切换
    await page.evaluate(() => {
      const btn = document.querySelector('[data-nav="plan"]');
      if (btn) btn.click();
    });
    await page.waitForTimeout(300);
    console.log('  After btn click (plan): body.view =', await page.evaluate(() => document.body.dataset.view));
    await ctx.close();
  }

  await browser.close();
}

main().catch(e => { console.error(e); process.exit(1); });
