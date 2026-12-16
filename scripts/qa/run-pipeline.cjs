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

function runNode(name, script, args = []) {
  try {
    const out = execFileSync(process.execPath, [script, ...args], {
      cwd: ROOT,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    });
    log(name, out);
    steps.push({ name, ok: true });
    return out;
  } catch (e) {
    const out = `${e.stdout || ''}\n${e.stderr || ''}`;
    log(name, out);
    steps.push({ name, ok: false, error: e.message });
    return out;
  }
}

console.log(`=== GoalFlow QA runId=${id} ===`);

const validateScenarios = path.join(__dirname, 'validate-scenarios.cjs');
try {
  execFileSync(process.execPath, [validateScenarios], { cwd: ROOT, stdio: 'pipe' });
  steps.push({ name: 'flow-scenarios', ok: true });
} catch (e) {
  const out = `${e.stdout || ''}\n${e.stderr || ''}`;
  log('flow-scenarios', out);
  steps.push({ name: 'flow-scenarios', ok: false });
}

const validateStories = path.join(__dirname, 'validate-stories.cjs');
try {
  execFileSync(process.execPath, [validateStories], { cwd: ROOT, stdio: 'pipe' });
  steps.push({ name: 'ui-stories', ok: true });
} catch (e) {
  const out = `${e.stdout || ''}\n${e.stderr || ''}`;
  log('ui-stories', out);
  steps.push({ name: 'ui-stories', ok: false });
}

require('../app-scripts.cjs').APP_LOGIC_PARTS.forEach((f) => {
  const name = `syntax-${path.basename(f)}`;
  try {
    execFileSync(process.execPath, ['--check', path.join(ROOT, f)], { stdio: 'pipe' });
    steps.push({ name, ok: true });
  } catch (e) {
    steps.push({ name, ok: false });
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
  try {
    const out = execFileSync(process.execPath, [path.join(ROOT, 'scripts/e2e/run.cjs')], {
      cwd: ROOT,
      encoding: 'utf8',
      env,
      maxBuffer: 64 * 1024 * 1024,
      shell: process.platform === 'win32',
    });
    log('e2e', out);
    steps.push({ name: 'e2e', ok: /✓ E2E/.test(out) });
    if (steps[steps.length - 1].ok) {
      passedSuites.e2e = fs
        .readdirSync(path.join(ROOT, 'scripts/e2e'))
        .filter((f) => f.endsWith('.spec.cjs'));
    }
  } catch (e) {
    log('e2e', `${e.stdout || ''}\n${e.stderr || ''}`);
    steps.push({ name: 'e2e', ok: false });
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
  let spOk = false;
  try {
    const spOut = execFileSync(process.execPath, spArgs, {
      cwd: ROOT,
      encoding: 'utf8',
      env: spEnv,
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: process.platform === 'win32',
    });
    log('story-pack', spOut || 'ok');
    spOk = true;
  } catch (e) {
    const out = `${e.stdout || ''}\n${e.stderr || ''}`;
    log('story-pack', out);
    spOk = false;
  }
  steps.push({ name: 'story-pack', ok: spOk });
  report.storyPack = readStoryPackSummary(packDir);
  spawnSync(process.execPath, [
    path.join(__dirname, 'reconcile-stories.cjs'),
    '--dir', packDir,
    '--out', path.join(artDir, 'story-reconcile.json'),
  ], { cwd: ROOT, stdio: 'inherit' });
}

finalizeReport();

// 刷新清单并生成对账报告
spawnSync(process.execPath, [path.join(__dirname, 'generate-checklist.mjs')], { cwd: ROOT, stdio: 'inherit' });
spawnSync(process.execPath, [path.join(__dirname, 'generate-report.mjs'), '--run-id', id], {
  cwd: ROOT,
  stdio: 'inherit',
});

console.log('\n产物目录:', artDir);
console.log(report.summary.ok ? '✅ QA 流水线通过' : `❌ 失败环节: ${report.summary.failed.join(', ')}`);
if (report.summary.storyPackSoft) {
  console.log('⚠ Story Pack 有红步（软门禁，未拉垮 exit code）；加 --story-pack-strict 可改为硬门禁');
}
process.exit(report.summary.ok ? 0 : 1);