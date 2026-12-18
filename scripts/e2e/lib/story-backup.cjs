const assert = require('node:assert/strict');

// 同一页面只保留本次下载的原始字节；不落盘，不跨视口复用。
const downloads = new WeakMap();

async function readArchive(page) {
  return page.evaluate(() => [
    localStorage.getItem('goalfocus.workflows.v2'),
    localStorage.getItem('goalfocus.workflows.v2.bak'),
    localStorage.getItem('goalfocus.meta.v1'),
  ]);
}

async function runStoryBackup(page, action) {
  const settings = page.locator('#settingsModal.show');
  if (action.mode === 'export') {
    downloads.delete(page);
    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 8000 }),
      settings.locator('#setExportJson').click({ timeout: 6000 }),
    ]);
    const chunks = [];
    for await (const chunk of await download.createReadStream()) chunks.push(chunk);
    const buffer = Buffer.concat(chunks);
    const data = JSON.parse(buffer.toString('utf8'));
    assert.equal(data.app, 'goalflow');
    assert.ok(data.meta && data.workflows?.length && data.nodes?.length, '导出文件缺少项目、活动树或记录');
    downloads.set(page, { name: download.suggestedFilename(), mimeType: 'application/json', buffer });
    return;
  }

  const invalid = action.mode === 'invalid';
  assert.ok(invalid || action.mode === 'import', '未知备份操作');
  const before = invalid && await readArchive(page);
  const file = invalid ? {
    name: 'invalid-active-project.json',
    mimeType: 'application/json',
    // 合法 JSON，但活动项目不存在，不能覆盖用户当前的项目。
    buffer: Buffer.from(JSON.stringify({ ...JSON.parse(before[0]), activeWorkflowId: 'missing-project' })),
  } : downloads.get(page);
  assert.ok(file, '请先在同一页面导出备份');
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser', { timeout: 8000 }),
    settings.locator('#setImportJson').click({ timeout: 6000 }),
  ]);
  await chooser.setFiles(file);
  if (invalid) {
    // 执行器步间会关闭 toast，必须在这里先验证拒绝原因和原始存档。
    await page.locator('#toast.show .toast-msg').filter({ hasText: '无法恢复备份' }).waitFor({ timeout: 6000 });
    assert.equal(await page.locator('#smartModal.show #cfmOk').isVisible(), false, '非法备份不应进入覆盖确认');
    assert.deepEqual(await readArchive(page), before, '拒绝导入后项目、备份副本或记录发生变化');
  } else {
    downloads.delete(page);
  }
}

module.exports = { runStoryBackup };
