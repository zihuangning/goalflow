#!/usr/bin/env node
/**
 * GoalFlow QA 流水线（对标 wechat_fitness flutter-qa-run + apitest 发版前一键）。
 *   node scripts/qa/run-pipeline.cjs
 *   node scripts/qa/run-pipeline.cjs --e2e
 */
const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..', '..');
const withE2e = process.argv.includes('--e2e');
const withStoryPack =
  process.argv.includes('--story-pack') || process.argv.includes('--story-pack-desktop-only');
const storyPackDesktopOnly = process.argv.includes('--story-pack-desktop-only');
const storyPackStrict = process.argv.includes('--story-pack-strict');
const storyPackSuiteArg = process.argv.find((x) => x.startsWith('--story-pack-suite='));
const storyPackSuite = storyPackSuiteArg ? storyPackSuiteArg.slice('--story-pack-suite='.length) : '';

function runId() {
  const a = process.argv.find((x) => x.startsWith('--run-id='));
  if (a) return a.slice('--run-id='.length);
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

const id = runId();
const artDir = path.join(ROOT, 'artifacts', 'goalflow-qa', id);
fs.mkdirSync(artDir, { recursive: true });

const steps = [];
const passedSuites = { unit: [], flow: [], smoke: [], e2e: [] };

function log(name, out) {
  fs.writeFileSync(path.join(artDir, `${name}.log`), out, 'utf8');
}

/* Agent 命令执行限制：每一步默认上限 120 秒（GF_STEP_TIMEOUT_MS 可调；e2e/story-pack 用更长默认值，
   GF_E2E_TIMEOUT_MS / GF_STORY_PACK_TIMEOUT_MS 可改）。跑前打 ▶ [QA] 进度、跑完打耗时，
   超时写明「卡在哪一步 + 最后一行输出」，不留无限等待的静默步骤。 */
const STEP_TIMEOUT_MS = +(process.env.GF_STEP_TIMEOUT_MS || 120000);
const E2E_TIMEOUT_MS = +(process.env.GF_E2E_TIMEOUT_MS || 300000);
const STORY_PACK_TIMEOUT_MS = +(process.env.GF_STORY_PACK_TIMEOUT_MS || 900000);
const secsOf = (t0) => ((Date.now() - t0) / 1000).toFixed(1) + 's';
const lastLine = (text) => {
  const lines = String(text || '').trim().split(/\r?\n/).filter(Boolean);
  return lines.length ? lines[lines.length - 1].slice(0, 200) : '';
};
const isTimeoutErr = (e) => !!(e && (e.code === 'ETIMEDOUT' || e.signal === 'SIGTERM' || (e.error && e.error.code === 'ETIMEDOUT')));
function phaseEnd(name, ok, t0, extra) {
  console.log(`${ok ? '✓' : '✗'} [QA] ${name}（${secsOf(t0)}）${extra ? ' — ' + extra : ''}`);
}

/* 同步跑一个 node 步骤：返回 { ok, out, reason }；inherit=true 时子进程输出直通控制台（长步骤看得见） */
function execNodeStep(name, script, args = [], opts = {}) {
  const timeoutMs = opts.timeoutMs || STEP_TIMEOUT_MS;
  const t0 = Date.now();
  console.log(`▶ [QA] ${name}（上限 ${Math.round(timeoutMs / 1000)}s）…`);
  try {
    const out = execFileSync(process.execPath, [script, ...args], {
      cwd: ROOT,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      timeout: timeoutMs,
      env: opts.env || process.env,
      shell: opts.shell || false,
      stdio: opts.inherit ? 'inherit' : ['ignore', 'pipe', 'pipe'],
    }) || '';
    phaseEnd(name, true, t0);
    return { ok: true, out, reason: '' };
  } catch (e) {
    const out = `${e.stdout || ''}\n${e.stderr || ''}`;
    const reason = isTimeoutErr(e)
      ? `超时（上限 ${Math.round(timeoutMs / 1000)}s）未结束 · 最后输出：${lastLine(out) || '（无输出）'}`
      : (e.message || '失败');
    phaseEnd(name, false, t0, reason);
    return { ok: false, out, reason };
  }
}

function runNode(name, script, args = []) {
  const r = execNodeStep(name, script, args);
  log(name, r.out || (r.ok ? 'ok' : r.reason));
  steps.push({ name, ok: r.ok, ...(r.ok ? {} : { error: r.reason }) });
  return r.out;
}

console.log(`=== GoalFlow QA runId=${id} ===`);

const validateScenarios = path.join(__dirname, 'validate-scenarios.cjs');
const scenStep = execNodeStep('flow-scenarios', validateScenarios);
log('flow-scenarios', scenStep.out || (scenStep.ok ? 'ok' : scenStep.reason));
steps.push({ name: 'flow-scenarios', ok: scenStep.ok, ...(scenStep.ok ? {} : { error: scenStep.reason }) });

const validateStories = path.join(__dirname, 'validate-stories.cjs');
const storyStep = execNodeStep('ui-stories', validateStories);
log('ui-stories', storyStep.out || (storyStep.ok ? 'ok' : storyStep.reason));
steps.push({ name: 'ui-stories', ok: storyStep.ok, ...(storyStep.ok ? {} : { error: storyStep.reason }) });

require('../app-scripts.cjs').APP_LOGIC_PARTS.forEach((f) => {
  const name = `syntax-${path.basename(f)}`;
  try {
    execFileSync(process.execPath, ['--check', path.join(ROOT, f)], { stdio: 'pipe', timeout: STEP_TIMEOUT_MS });
    steps.push({ name, ok: true });
  } catch (e) {
    steps.push({ name, ok: false, error: isTimeoutErr(e) ? 'syntax 校验超时' : undefined });
  }
});

const testsOut = runNode('tests', path.join(ROOT, 'scripts/tests/run.cjs'), ['--with-checks']);
const unitRe = /^✓ unit\/([^\s]+)/gm;
const flowRe = /^✓ flow\/([^\s]+)/gm;
let m;
while ((m = unitRe.exec(testsOut))) passedSuites.unit.push(`${m[1]}.cjs`);
while ((m = flowRe.exec(testsOut))) passedSuites.flow.push(`${m[1]}.cjs`);
if (testsOut.includes('✅ 全部通过') && testsOut.includes('smoke-v')) {
  passedSuites.smoke = fs
    .readdirSync(path.join(ROOT, 'scripts/checks'))
    .filter((f) => f.startsWith('smoke-'));
}

let e2eRan = false;
if (withE2e) {
  e2eRan = true;
  const env = { ...process.env, GF_E2E: '1' };
  // e2e 用 inherit：Playwright 逐条输出直接打屏，后台轮询能看到跑到哪
  const r = execNodeStep('e2e', path.join(ROOT, 'scripts/e2e/run.cjs'), [], {
    env,
    shell: process.platform === 'win32',
    timeoutMs: E2E_TIMEOUT_MS,
    inherit: true,
  });
  log('e2e', r.out || (r.ok ? 'ok（输出直通控制台）' : r.reason));
  steps.push({ name: 'e2e', ok: r.ok, ...(r.ok ? {} : { error: r.reason }) });
  if (r.ok) {
    passedSuites.e2e = fs
      .readdirSync(path.join(ROOT, 'scripts/e2e'))
      .filter((f) => f.endsWith('.spec.cjs'));
  }
}

const checksOk = testsOut.includes('✅ 全部通过');
if (testsOut.includes('checks 全量守卫')) {
  steps.push({ name: 'checks', ok: checksOk });
}

/** @param {{ name: string }} s */
function countsTowardGate(s) {
  if (s.name === 'story-pack' && !storyPackStrict) return false;
  return true;
}

function readStoryPackSummary(packDir) {
  const out = { path: path.relative(ROOT, packDir).replace(/\\/g, '/'), strict: storyPackStrict };
  for (const project of ['desktop', 'mobile']) {
    const mf = path.join(packDir, project, 'manifest.json');
    if (!fs.existsSync(mf)) continue;
    const manifest = JSON.parse(fs.readFileSync(mf, 'utf8'));
    out[project] = {
      storyCount: manifest.summary?.storyCount ?? null,
      failed: manifest.summary?.failed ?? null,
    };
  }
  return out;
}

function finalizeReport() {
  report.summary = {
    ok: steps.filter(countsTowardGate).every((s) => s.ok),
    failed: steps.filter((s) => !s.ok).map((s) => s.name),
    storyPackSoft: withStoryPack && !storyPackStrict && steps.some((s) => s.name === 'story-pack' && !s.ok),
  };
  fs.writeFileSync(path.join(artDir, 'report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
}

const report = {
  runId: id,
  at: new Date().toISOString(),
  withE2e,
  e2eRan,
  withStoryPack,
  steps,
  passedSuites,
  summary: { ok: false, failed: [] },
};
fs.writeFileSync(path.join(artDir, 'LATEST_RUN_ID.txt'), id, 'utf8');

if (withStoryPack) {
  const packDir = path.join(artDir, 'story-pack');
  fs.mkdirSync(packDir, { recursive: true });
  const spArgs = [
    path.join(__dirname, 'story-pack-run.cjs'),
    `--run-id=${id}`,
  ];
  if (storyPackDesktopOnly) spArgs.push('--desktop-only');
  if (storyPackSuite) spArgs.push(`--suite=${storyPackSuite}`);
  const spEnv = { ...process.env, GF_STORY_PACK_ROOT: packDir };
  if (storyPackSuite) spEnv.GF_STORY_SUITE = storyPackSuite;
  // story-pack 用 inherit：Playwright 逐条输出直通，长包也能看到在跑哪条 story
  const sp = execNodeStep('story-pack', path.join(__dirname, 'story-pack-run.cjs'), spArgs, {
    env: spEnv,
    shell: process.platform === 'win32',
    timeoutMs: STORY_PACK_TIMEOUT_MS,
    inherit: true,
  });
  log('story-pack', sp.out || (sp.ok ? 'ok（输出直通控制台）' : sp.reason));
  steps.push({ name: 'story-pack', ok: sp.ok, ...(sp.ok ? {} : { error: sp.reason }) });
  report.storyPack = readStoryPackSummary(packDir);
  spawnSync(process.execPath, [
    path.join(__dirname, 'reconcile-stories.cjs'),
    '--dir', packDir,
    '--out', path.join(artDir, 'story-reconcile.json'),
  ], { cwd: ROOT, stdio: 'inherit', timeout: STEP_TIMEOUT_MS });
}

finalizeReport();

// 刷新清单并生成对账报告
spawnSync(process.execPath, [path.join(__dirname, 'generate-checklist.mjs')], { cwd: ROOT, stdio: 'inherit', timeout: STEP_TIMEOUT_MS });
spawnSync(process.execPath, [path.join(__dirname, 'generate-report.mjs'), '--run-id', id], {
  cwd: ROOT,
  stdio: 'inherit',
  timeout: STEP_TIMEOUT_MS,
});

console.log('\n产物目录:', artDir);
console.log(report.summary.ok ? '✅ QA 流水线通过' : `❌ 失败环节: ${report.summary.failed.join(', ')}`);
if (report.summary.storyPackSoft) {
  console.log('⚠ Story Pack 有红步（软门禁，未拉垮 exit code）；加 --story-pack-strict 可改为硬门禁');
}
process.exit(report.summary.ok ? 0 : 1);