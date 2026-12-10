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

['gf-model.js', 'gf-ui.js', 'app.js'].forEach((f) => {
  const name = `syntax-${f}`;
  try {
    execFileSync(process.execPath, ['--check', path.join(ROOT, 'assets/js', f)], { stdio: 'pipe' });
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

const report = {
  runId: id,
  at: new Date().toISOString(),
  withE2e,
  e2eRan,
  steps,
  passedSuites,
  summary: {
    ok: steps.every((s) => s.ok),
    failed: steps.filter((s) => !s.ok).map((s) => s.name),
  },
};
fs.writeFileSync(path.join(artDir, 'report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
fs.writeFileSync(path.join(artDir, 'LATEST_RUN_ID.txt'), id, 'utf8');

// 刷新清单并生成对账报告
spawnSync(process.execPath, [path.join(__dirname, 'generate-checklist.mjs')], { cwd: ROOT, stdio: 'inherit' });
spawnSync(process.execPath, [path.join(__dirname, 'generate-report.mjs'), '--run-id', id], {
  cwd: ROOT,
  stdio: 'inherit',
});

console.log('\n产物目录:', artDir);
console.log(report.summary.ok ? '✅ QA 流水线通过' : `❌ 失败环节: ${report.summary.failed.join(', ')}`);
process.exit(report.summary.ok ? 0 : 1);