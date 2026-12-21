/* 使用可控的 PNG 字节流检查 runner → manifest → HTML，不依赖浏览器。 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const vm = require('node:vm');
const { runStory, applyStoryBoot, loadStoriesFromCatalog } = require('../../e2e/lib/story-runner.cjs');
const { runStoryScript, storyScriptMap } = require('../../e2e/lib/story-scripts.cjs');
const { summarize } = require('../../qa/lib/story-coverage.cjs');
const { checkProbeExpect } = require('../../e2e/lib/story-probes.cjs');

function checkCoverage() {
  const story = { id: 'story-test', stepCount: 1, outcomes: ['check'] };
  const record = { storyId: story.id, stepId: 'check', outcome: '改期已保存', expected: { activeView: 'today' }, ok: true };
  const manifest = { stories: [story], steps: [record] };
  const desktop = { project: 'desktop', manifest };
  const mobile = { project: 'mobile', manifest };
  const both = summarize([desktop, mobile]);
  assert.equal(both.total, 1);
  assert.equal(both.verified, 1);
  assert.equal(both.assertions, 2);
  assert.equal(summarize([desktop], ['desktop', 'mobile']).incomplete, 1);
  assert.equal(summarize([{ project: 'desktop', manifest: { steps: [record] } }]).verified, 0);
  const changed = overrides => summarize([desktop, { project: 'mobile', manifest: {
    ...manifest, steps: [{ ...record, ...overrides }],
  } }]);
  assert.equal(changed({ screenshotErrors: ['缺少截图'] }).failed, 1);
  assert.equal(changed({ expected: undefined }).incomplete, 1);
  assert.equal(changed({ ok: false }).verified, 0);
  assert.equal(changed({ skipped: true }).verified, 0);
  const shell = { ...manifest, stories: [{ ...story, outcomes: [] }], steps: [{ ...record, outcome: undefined }] };
  assert.equal(summarize([{ project: 'desktop', manifest: shell }]).auxiliary, 1);
  const task = { nodeId: 'same', wfId: 'A' };
  const probe = {
    taskStates: [{ ...task, done: false }, { ...task, wfId: 'B', done: true }],
    executionsToday: [{ ...task, wfId: 'B' }],
    scoresToday: [{ ...task, wfId: 'B', kind: 'done', score: 45 }],
  };
  const ledger = { taskLedger: { ...task, done: false, donePoints: 0, executionCount: 0 } };
  assert.deepEqual(checkProbeExpect(probe, ledger), []);
  assert.ok(checkProbeExpect({ ...probe, scoresToday: null }, ledger).length);
  assert.ok(checkProbeExpect({ ...probe, executionsToday: [task] }, ledger).length);
}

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

function checkClockAndSlots() {
  const root = path.resolve(__dirname, '../../..');
  const runner = fs.readFileSync(path.join(root, 'scripts/e2e/lib/story-runner.cjs'), 'utf8');
  const advance = runner.slice(runner.indexOf("action.type === 'advanceClock'"), runner.indexOf("action.type === 'backup'"));
  const sys = advance.indexOf('clock.setSystemTime');
  const fwd = advance.indexOf('clock.fastForward(action.ms)');
  const pin = advance.indexOf('clock.setFixedTime');
  assert.ok(sys >= 0 && fwd > sys && pin > fwd, 'advanceClock 须先解开固定时钟再快进，最后再钉住');
  assert.doesNotMatch(advance, /clock\.install/);
  const readAt = runner.indexOf('visibleTextChecked = true');
  const dismissAt = runner.indexOf('await dismissLightUi(page)');
  assert.ok(readAt > 0 && readAt < dismissAt, 'toast 文案须在关掉 toast 之前读完');
  const snap = fs.readFileSync(path.join(root, 'scripts/e2e/lib/dom-snapshot.cjs'), 'utf8');
  assert.match(snap, /'todaySlots'/);
  for (const file of ['story-journey-morning-keep-plan.json', 'story-journey-morning-go-adjust.json']) {
    const story = fs.readFileSync(path.join(root, 'scripts/qa/stories', file), 'utf8');
    assert.match(story, /#todaySlots #peachExecAll\[open\]/);
    assert.doesNotMatch(story, /#peachExecAll\[open\] #todaySlots/);
  }
  const explore = fs.readFileSync(path.join(root, 'scripts/e2e/story-explore-run.manual.cjs'), 'utf8');
  assert.ok(explore.indexOf('clock.install') >= 0 && explore.indexOf('clock.install') < explore.indexOf('applyStoryBoot(page'));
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
        { id: 'a', intent: '确认改期', outcome: '新期限已经保存', expect: { nodeField: { wfId: 'w', nodeId: 'n', field: 'deadline', contains: '周' } } },
        { id: 'b', intent: '检查页面', expect: { activeView: 'missing' } },
      ],
    };
    const frames = mode === 'failures' ? ['C'] : mode === 'key' ? ['B', 'C'] : ['A', 'B', 'B', 'B', 'C', 'C'];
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
    const count = { key: 2, compact: 3, full: 6, failures: 1 }[mode];
    assert.equal(fs.readdirSync(shotDir).length, count);
    if (mode === 'compact') {
      assert.equal(steps[0].screenshotAfter, steps[2].screenshotBefore);
      assert.equal(steps[2].screenshotAfter, steps[2].screenshotBefore);
      assert.notEqual(steps[3].screenshotBefore, steps[2].screenshotAfter);
    }
    if (mode === 'key' || mode === 'failures') assert.match(steps[3].screenshotAfter, /失败现场/);
    if (mode === 'key') {
      assert.equal(steps[0].screenshotAfter, undefined);
      assert.match(steps[2].screenshotAfter, /新期限已经保存/);
    }
    for (const step of steps) Object.assign(step, { storyFolder: '001-story-test', storyTitle: story.title });
    fs.writeFileSync(path.join(metaDir, 'manifest.json'), JSON.stringify({ steps, shotMode: mode }));
    assert.throws(() => execFileSync(process.execPath, [
      path.resolve(__dirname, '../../qa/generate-story-pack-report.cjs'), '--dir', dir,
    ]), err => err.status === 2, '报告应保留失败详情并以非零码退出');
    const index = JSON.parse(fs.readFileSync(path.join(dir, 'SHOTS-INDEX.json')));
    assert.equal(index.count, count);
    assert.equal(index.entries.flatMap(e => e.references).length, frames.length);
    const report = fs.readFileSync(path.join(dir, 'REPORT.md'), 'utf8');
    assert.match(report, /新期限已经保存/);
    assert.match(report, /检查页面/);
    assert.doesNotMatch(report, /打开晚总结|操作前\.png/);
    const html = fs.readFileSync(path.join(dir, 'steps.html'), 'utf8');
    assert.ok(html.indexOf('打开晚总结') < html.indexOf('确认改期'));
    assert.match(html, /下周/);
    assert.equal((html.match(/<img /g) || []).length, count);
    for (const e of index.entries) assert.ok(html.includes(e.path));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

(async () => {
  checkCoverage();
  checkClockAndSlots();
  await checkScripts();
  await checkBoot();
  for (const mode of ['key', 'compact', 'full', 'failures']) await check(mode);
  console.log('OK flow-story-pack-shots');
})().catch(e => { console.error(e); process.exitCode = 1; });
