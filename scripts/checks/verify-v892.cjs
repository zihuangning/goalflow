/* v8.92 QA Story 对账 + EXPECT-ACTUAL + 步超时契约
   运行：node scripts/checks/verify-v892.cjs */
const L = require('./lib.cjs');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

console.log('== v8.92 Story Pack 对账管线 ==');

const reconcile = path.join(L.ROOT, 'scripts/qa/reconcile-stories.cjs');
fs.existsSync(reconcile) ? L.ok('reconcile-stories.cjs 存在') : L.bad('缺少 reconcile-stories.cjs');

const packReport = path.join(L.ROOT, 'scripts/qa/generate-story-pack-report.cjs');
const prSrc = fs.readFileSync(packReport, 'utf8');
/writeExpectActual|EXPECT-ACTUAL\.json/.test(prSrc)
  ? L.ok('generate-story-pack-report 写入 EXPECT-ACTUAL.json')
  : L.bad('generate-story-pack-report 未生成 EXPECT-ACTUAL');

const explore = fs.readFileSync(path.join(L.ROOT, 'scripts/e2e/story-explore-run.manual.cjs'), 'utf8');
explore.includes("path.join(PACK_ROOT, SHOTS_DIR)") || explore.includes("path.join(PACK_ROOT, 'shots')")
  ? L.ok('Story Pack 截图目录为 pack 根 shots/')
  : L.bad('Story Pack 未使用 pack 根 shots/ 扁平目录');

const layout = fs.readFileSync(path.join(L.ROOT, 'scripts/e2e/lib/story-pack-layout.cjs'), 'utf8');
layout.includes('viewport') && layout.includes('return `${vp}_')
  ? L.ok('buildShotFileName 含 viewport 前缀')
  : L.bad('buildShotFileName 缺少 viewport');

const runner = fs.readFileSync(path.join(L.ROOT, 'scripts/e2e/lib/story-runner.cjs'), 'utf8');
/runner.*stepBudgetMs|step\.timeoutMs/.test(runner) && /waitCap \+ 8000/.test(runner)
  ? L.ok('story-runner 步预算与 waitFor 对齐')
  : L.bad('story-runner 缺少 stepBudgetMs 逻辑');

const dom = fs.readFileSync(path.join(L.ROOT, 'scripts/e2e/lib/dom-snapshot.cjs'), 'utf8');
dom.includes('settingsModal') && dom.includes('workflowMetaModal')
  ? L.ok('dom-snapshot 含 settingsModal / workflowMetaModal')
  : L.bad('dom-snapshot 遮罩探针未扩展');

const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const hubStart = uiJs.indexOf('function openTodayScheduleHub');
const hubEnd = hubStart >= 0 ? uiJs.indexOf('\nfunction ', hubStart + 5) : -1;
const hubBlock = hubStart >= 0 ? uiJs.slice(hubStart, hubEnd > hubStart ? hubEnd : hubStart + 320) : '';
const sw = hubBlock.indexOf('switchView');
const sub = hubBlock.indexOf("setTodaySubview('hub')");
if (sw >= 0 && sub > sw) L.ok('openTodayScheduleHub 先 switchView 再 hub（避免 v8.89 误关）');
else L.bad('openTodayScheduleHub 顺序错误，汇总子页可能秒关');
hubBlock.includes("_todaySubview === 'hub'") && hubBlock.includes("setTodaySubview('exec')")
  ? L.ok('openTodayScheduleHub 已在 hub 时再点退回执行（v9.01）')
  : L.bad('openTodayScheduleHub 缺 hub toggle');

const pipeline = fs.readFileSync(path.join(L.ROOT, 'scripts/qa/run-pipeline.cjs'), 'utf8');
pipeline.includes('--story-pack') && pipeline.includes('story-reconcile.json')
  ? L.ok('run-pipeline 支持 Story Pack + story-reconcile 输出')
  : L.bad('run-pipeline 未挂 Story Pack');

const genReport = fs.readFileSync(path.join(L.ROOT, 'scripts/qa/generate-report.mjs'), 'utf8');
genReport.includes('storyLayer') && genReport.includes('reconcileFlowScenarios')
  ? L.ok('generate-report 含 Story/D/M 与 Flow 场景表')
  : L.bad('generate-report 矩阵扩展未完成');

const fixtureRoot = path.join(L.ROOT, 'scripts/qa/fixtures/story-pack-mini');
const deskMf = path.join(fixtureRoot, 'desktop/manifest.json');
if (fs.existsSync(deskMf)) {
  try {
    execFileSync(process.execPath, [reconcile, '--dir', fixtureRoot], {
      cwd: L.ROOT,
      stdio: 'pipe',
      encoding: 'utf8',
    });
    const outJson = path.join(fixtureRoot, 'story-reconcile.json');
    fs.existsSync(outJson) ? L.ok('reconcile-stories fixture smoke') : L.bad('fixture 未写出 story-reconcile.json');
  } catch (e) {
    L.bad(`reconcile-stories fixture 失败: ${e.message}`);
  }
} else {
  const tmp = path.join(L.ROOT, 'scripts/qa/fixtures/_v892-pack-tmp');
  fs.mkdirSync(path.join(tmp, 'desktop'), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, 'desktop/manifest.json'),
    JSON.stringify({
      summary: { storyCount: 1, failed: 0 },
      steps: [{
        storyId: 'story-t01-today-shell',
        storyTitle: 'T01',
        stepId: '1',
        intent: 'smoke',
        ok: true,
        probeDelta: {},
        expectFailures: [],
      }],
    }, null, 2),
    'utf8',
  );
  try {
    execFileSync(process.execPath, [reconcile, '--dir', tmp], { cwd: L.ROOT, stdio: 'pipe' });
    fs.existsSync(path.join(tmp, 'story-reconcile.json'))
      ? L.ok('reconcile-stories 临时 manifest smoke')
      : L.bad('临时 manifest 对账失败');
  } catch (e) {
    L.bad(`reconcile-stories smoke: ${e.message}`);
  }
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (err) { /* ignore */ }
}

process.exit(L.summary('verify-v892') ? 1 : 0);