/* 使用可控的 PNG 字节流检查 runner → manifest → HTML，不依赖浏览器。 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const vm = require('node:vm');
const { runStory, applyStoryBoot, loadStoriesFromCatalog } = require('../../e2e/lib/story-runner.cjs');
const { runStoryScript, storyScriptMap } = require('../../e2e/lib/story-scripts.cjs');

async function checkScripts() {
  let opened = 0;
  const page = {
    evaluate: async (fn, name) => vm.runInNewContext(`(${fn.toString()})(name)`, {
      name, openWeekPlan: () => { opened++; },
    }),
  };
  assert.equal(typeof storyScriptMap().openWeekPlanPanel, 'function');
  await runStoryScript(page, 'openWeekPlanPanel');
  assert.equal(opened, 1);
  for (const name of ['missingHook', 'constructor', 'toString']) {
    await assert.rejects(runStoryScript(page, name), /unknown story script/);
  }
}

async function checkBoot() {
  // Playwright 把函数序列化到页面，不能引用 Node 闭包里的 pairs。
  const storage = new Map();
  const page = {
    addInitScript: async (fn, arg) => {
      vm.runInNewContext(`(${fn.toString()})(arg)`, {
        arg, localStorage: { setItem: (k, v) => storage.set(k, v) },
      });
    },
  };
  await applyStoryBoot(page, ['storage-preset:zero-workflows']);
  assert.deepEqual(JSON.parse(storage.get('goalfocus.workflows.v2')), { workflows: [], activeWorkflowId: null });
  const stories = loadStoriesFromCatalog(path.resolve(__dirname, '../../..'), { suite: 'full' });
  for (const story of stories) {
    const steps = story.steps.filter(s => s.skipUnless !== 'desktop' && s.only !== 'desktop');
    const drawer = steps.findIndex(s => s.id === 'm-drawer');
    if (drawer >= 0) assert.ok(!steps[drawer + 1]?.goto, `${story.id} 打开抽屉后不应重新导航`);
  }
}

async function check(mode) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gf-story-'));
  try {
    const shotDir = path.join(dir, 'shots');
    const metaDir = path.join(dir, 'mobile');
    fs.mkdirSync(shotDir);
    fs.mkdirSync(metaDir);
    const story = {
      id: 'story-test', title: '晚总结 · 改期',
      steps: [
        { id: 'z', intent: '打开晚总结' },
        { id: 'skip', only: 'desktop' },
        { id: 'a', intent: '确认改期', expect: { nodeField: { wfId: 'w', nodeId: 'n', field: 'deadline', contains: '周' } } },
        { id: 'b', intent: '检查页面', expect: { activeView: 'missing' } },
      ],
    };
    const frames = mode === 'failures' ? ['C'] : ['A', 'B', 'B', 'B', 'C', 'C'];
    let calls = 0;
    const page = {
      evaluate: async (_, arg) => arg?.field ? { ok: true, value: '下周' } : {},
      screenshot: async () => Buffer.from(frames[calls++]),
    };
    const steps = await runStory(page, story, {
      projectName: 'mobile', shotMode: mode, captureShots: true, storySeq: 1, probe: { pageErrors: [], consoleErrors: [] },
      domDir: metaDir, shotDir, metaDir, packRoot: dir, repoRoot: dir,
    });
    assert.equal(steps[2].ok, true);
    assert.equal(steps[3].ok, false);
    assert.equal(calls, frames.length, '断言失败只抓一次现场');
    const count = { compact: 3, full: 6, failures: 1 }[mode];
    assert.equal(fs.readdirSync(shotDir).length, count);
    if (mode === 'compact') {
      assert.equal(steps[0].screenshotAfter, steps[2].screenshotBefore);
      assert.equal(steps[2].screenshotAfter, steps[2].screenshotBefore);
      assert.notEqual(steps[3].screenshotBefore, steps[2].screenshotAfter);
    }
    if (mode === 'failures') assert.match(steps[3].screenshotAfter, /失败现场/);
    for (const step of steps) Object.assign(step, { storyFolder: '001-story-test', storyTitle: story.title });
    fs.writeFileSync(path.join(metaDir, 'manifest.json'), JSON.stringify({ steps, shotMode: mode }));
    execFileSync(process.execPath, [path.resolve(__dirname, '../../qa/generate-story-pack-report.cjs'), '--dir', dir]);
    const index = JSON.parse(fs.readFileSync(path.join(dir, 'SHOTS-INDEX.json')));
    assert.equal(index.count, count);
    assert.equal(index.entries.flatMap(e => e.references).length, frames.length);
    const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
    assert.ok(html.indexOf('打开晚总结') < html.indexOf('确认改期'));
    assert.match(html, /下周/);
    assert.equal((html.match(/<img /g) || []).length, count);
    for (const e of index.entries) assert.ok(html.includes(e.path));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

(async () => {
  await checkScripts();
  await checkBoot();
  for (const mode of ['compact', 'full', 'failures']) await check(mode);
  console.log('OK flow-story-pack-shots');
})().catch(e => { console.error(e); process.exitCode = 1; });
