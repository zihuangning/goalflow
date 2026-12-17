const { test, expect } = require('@playwright/test');
const { installScheduleOrderFixtureScript } = require('./lib/schedule-order-fixture.cjs');

async function open(page, { firstWeek = false, highlightBackup = false } = {}) {
  await page.route(/fonts\.(googleapis|gstatic)\.com/, route => route.abort());
  await page.addInitScript(installScheduleOrderFixtureScript());
  await page.goto('/index.html');
  await expect(page.locator('body')).toHaveClass(/is-ready/);
  await page.evaluate(({ firstWeek, highlightBackup }) => {
    state.meta.firstSeenAt = Date.now();
    state.meta.lastBackupAt = firstWeek ? null : Date.now();
    openSettingsModal({ highlightBackup });
  }, { firstWeek, highlightBackup });
}

test('基础设置：桌面仍平铺，手机一屏可选分组，展开后所有设置可用', async ({ page }, info) => {
  const mobile = info.project.name === 'mobile';
  const body = page.locator('#settingsModal .set-body');
  for (const width of mobile ? [360, 900] : [1280]) {
    await page.setViewportSize({ width, height: 740 });
    await open(page);
    const headers = body.locator('summary');
    if (mobile) {
      const screens = await body.evaluate(el => el.scrollHeight / el.clientHeight);
      expect(screens, `${width}px 设置正文屏数`).toBeLessThanOrEqual(1.1);
      expect(await headers.count()).toBeGreaterThan(1);
      for (const header of await headers.all()) {
        expect(await header.evaluate(el => el.offsetHeight)).toBeGreaterThanOrEqual(44);
        await header.click();
      }
      for (const el of [page.locator('html'), body]) {
        expect(await el.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
      }
    } else {
      await expect(headers).toHaveCount(0);
    }
    for (const id of ['setDisplayName', 'setMode', 'setWdWinAdd', 'setWeWinAdd', 'setRitualMorning',
      'setNotifyPerm', 'setSimpleMode', 'setPomoOpts', 'setInboxFresh', 'setApiBase', 'setApiModel',
      'setApiKey', 'setCloudSyncEnabled', 'setExportJson', 'setImportJson', 'setAboutVer']) {
      await expect(body.locator('#' + id)).toBeVisible();
    }
    await expect(page.locator('#setSave')).toBeInViewport();
    await page.locator('#setCancel').click();
  }
});

test('基础设置：首周提醒和显式跳转均高亮备份区，手机自动展开并定位', async ({ page }, info) => {
  for (const opts of [{ firstWeek: true }, { highlightBackup: true }]) {
    await open(page, opts);
    await expect(page.locator('#setBackupSection')).toHaveClass(/wfm-section--journey-em/);
    if (info.project.name === 'mobile') {
      await expect(page.locator('#setExportJson')).toBeInViewport();
      await expect(page.locator('#setImportJson')).toBeInViewport();
    }
    await page.locator('#setCancel').click();
  }
});

test('基础设置：收起后提交能定位缺失时长，修正后连同其他组草稿保存', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', '仅移动端折叠');
  await open(page);
  const toggle = id => page.locator(`#settingsModal details:has(#${id}) > summary`).click();
  await toggle('setDisplayName');
  await page.locator('#setDisplayName').fill('折叠草稿');
  await toggle('setDisplayName');
  await toggle('setWdWinAdd');
  await page.locator('#setWdWinAdd').click();
  const row = page.locator('#setWdWinsList .wfm-win-row').last();
  await row.locator('.wfm-win-s').fill('09:00');
  await toggle('setWdWinAdd');
  await page.locator('#setSave').click();
  const duration = row.locator('.wfm-win-m');
  await expect(duration).toBeFocused();
  await expect(duration).toBeInViewport();
  await expect(page.locator('#setDisplayName')).toHaveValue('折叠草稿');
  await duration.fill('1');
  await toggle('setWdWinAdd');
  await page.locator('#setSave').click();
  await expect(page.locator('#settingsModal')).toBeHidden();
  const meta = await page.evaluate(() => JSON.parse(localStorage.getItem('goalfocus.meta.v1')));
  expect(meta.profile.displayName).toBe('折叠草稿');
  expect(meta.capacity.globalWorkdayWins).toContainEqual({ start: '09:00', mins: 60 });
});
