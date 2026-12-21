#!/usr/bin/env node
/* Agent 测试三件套 (1/3)：对比 GF_DIFF_BASE，拦删测试、拦新 skip/only、拦无声改门禁。
   用法：node scripts/checks/check-test-tampering.cjs
   环境：GF_DIFF_BASE=origin/main（默认依次试 origin/main → main → HEAD~1） */
const { execFileSync } = require('child_process');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');

const TEST_FILE_RE = /^scripts\/tests\/(unit|flow)\/[^/]+\.cjs$/;
const CHECK_SUITE_RE = /^scripts\/checks\/(verify|smoke)-[^/]+\.cjs$/;
const GUARD_PATHS = new Set([
  'scripts/checks/run.cjs',
  'scripts/checks/lib.cjs',
  'scripts/tests/run.cjs',
  'scripts/tests/lib.cjs',
  'scripts/app-scripts.cjs',
  'scripts/qa/story-suites.json',
  'scripts/qa/story-pack-run.cjs',
  'scripts/goalflow-qa-run.ps1',
  'scripts/qa/run-pipeline.cjs',
]);

const SKIP_ADD_RE =
  /\b(it\.skip|describe\.skip|test\.skip|xit\(|xdescribe\(|\.only\s*\(|t\.Skip\s*\(|@pytest\.mark\.(skip|xfail)|@Disabled\b|@Ignore\b)/;

function git(args) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trimEnd();
}

function resolveBase() {
  if (process.env.GF_DIFF_BASE) return process.env.GF_DIFF_BASE;
  for (const ref of ['origin/main', 'origin/master', 'main', 'master']) {
    try {
      git(['rev-parse', '--verify', ref]);
      return ref;
    } catch (_) { /* next */ }
  }
  return 'HEAD~1';
}

function norm(p) {
  return p.replace(/\\/g, '/');
}

const base = resolveBase();
let diff;
try {
  diff = git(['diff', '--name-status', `${base}...HEAD`]);
} catch (e) {
  try {
    diff = git(['diff', '--name-status', 'HEAD']);
  } catch (e2) {
    console.error('[check-test-tampering] 无法读取 git diff：', e2.message || e2);
    process.exit(2);
  }
}

const errors = [];
const warnings = [];

for (const line of diff.split('\n')) {
  if (!line.trim()) continue;
  const m = line.match(/^([ADMRTUCX?])\d*\t(.+)$/);
  if (!m) continue;
  const status = m[1][0];
  const file = norm(m[2]);
  if (status === 'D' && (TEST_FILE_RE.test(file) || CHECK_SUITE_RE.test(file))) {
    errors.push(`删除测试/守卫套件：${file}`);
  }
  if (GUARD_PATHS.has(file) && status !== 'D') {
    errors.push(`改动测试门禁文件（须 CODEOWNERS 审核）：${file}`);
  }
}

let patch;
try {
  patch = git(['diff', `${base}...HEAD`, '--', 'scripts/tests', 'scripts/checks']);
} catch (_) {
  patch = git(['diff', 'HEAD', '--', 'scripts/tests', 'scripts/checks']);
}

for (const line of patch.split('\n')) {
  if (!line.startsWith('+') || line.startsWith('+++')) continue;
  const body = line.slice(1);
  if (body.includes('skipUnless')) continue;
  if (SKIP_ADD_RE.test(body)) {
    errors.push(`diff 中新增跳过/独占标记：${body.trim().slice(0, 120)}`);
  }
}

const assertLine = /^\s*L\.(assert|truthy|equal)|\bassert\.|\btruthy\s*\(/;
let prevAssert = null;
for (const line of patch.split('\n')) {
  if (line.startsWith('---') || line.startsWith('+++') || line.startsWith('@@')) continue;
  if (line.startsWith('-') && !line.startsWith('---') && assertLine.test(line)) {
    prevAssert = line.slice(1).trim();
  } else if (line.startsWith('+') && !line.startsWith('+++') && assertLine.test(line) && prevAssert) {
    const next = line.slice(1).trim();
    if (next !== prevAssert) {
      warnings.push(`断言被改写（请人工 QA-04 核对）：\n    - ${prevAssert}\n    + ${next}`);
    }
    prevAssert = null;
  }
}

console.log(`== check-test-tampering（对比 ${base}）==`);
warnings.forEach(w => console.log('⚠ ' + w));
if (errors.length) {
  errors.forEach(e => console.log('✗ ' + e));
  console.log('\n见 docs/dev/agent-test-guardrails.md');
  process.exit(1);
}
console.log(`✓ 未检测到删测、新 skip/only 或无声改门禁（${warnings.length} 条断言改写提醒）`);
process.exit(0);