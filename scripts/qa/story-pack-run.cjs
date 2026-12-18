#!/usr/bin/env node
/**
 * 一键 Story Pack：起静态服 → 跑完全部 story（截图+探针）→ 生成报告
 *   node scripts/qa/story-pack-run.cjs
 *   node scripts/qa/story-pack-run.cjs --desktop-only
 */
const fs = require('fs');
const path = require('path');
const net = require('net');
const { spawn, spawnSync } = require('child_process');
const { shotMode } = require('../e2e/lib/story-pack-layout.cjs');
const { validateStories } = require('./validate-stories.cjs');

const ROOT = path.join(__dirname, '..', '..');
const PORT = +(process.env.GF_E2E_PORT || 4173);
const BASE = process.env.GF_BASE_URL || `http://127.0.0.1:${PORT}`;
const desktopOnly = process.argv.includes('--desktop-only');
const mobileOnly = process.argv.includes('--mobile-only');
const suiteArg = process.argv.find((x) => x.startsWith('--suite='));
const storySuite = suiteArg ? suiteArg.slice('--suite='.length) : (process.env.GF_STORY_SUITE || '');
const mode = shotMode(process.argv.find(x => x.startsWith('--shot-mode='))?.slice('--shot-mode='.length));

function runId() {
  const a = process.argv.find((x) => x.startsWith('--run-id='));
  if (a) return a.slice('--run-id='.length);
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

function portOpen(port) {
  return new Promise((resolve) => {
    const s = net.connect(port, '127.0.0.1', () => { s.end(); resolve(true); });
    s.on('error', () => resolve(false));
  });
}

async function ensureServer() {
  if (await portOpen(PORT)) {
    console.log('静态服已在', BASE);
    return null;
  }
  console.log('启动静态服端口', PORT);
  const child = spawn(process.execPath, [path.join(ROOT, 'scripts/e2e/serve-once.cjs')], {
    cwd: ROOT,
    env: { ...process.env, GF_E2E_PORT: String(PORT) },
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: true,
  });
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 500));
    if (await portOpen(PORT)) {
      console.log('静态服就绪', BASE);
      return child;
    }
  }
  child.kill();
  throw new Error('静态服启动超时');
}

function runPlaywright(packDir) {
  const env = {
    ...process.env,
    GF_BASE_URL: BASE,
    GF_STORY_PACK_ROOT: packDir,
    GF_STORY_CAPTURE: '1',
    GF_STORY_SHOT_MODE: mode,
  };
  if (storySuite) env.GF_STORY_SUITE = storySuite;
  const args = [
    'playwright', 'test',
    '--config', path.join(ROOT, 'scripts/e2e/playwright.story-explore.config.cjs'),
  ];
  if (desktopOnly) args.push('--project=desktop');
  else if (mobileOnly) args.push('--project=mobile');

  console.log('Playwright Story Pack · 截图模式:', mode);
  const r = spawnSync('npx', args, {
    cwd: path.join(ROOT, 'scripts/e2e'),
    env,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  return r.status === 0;
}

function resolvePackDir(id) {
  const envRoot = process.env.GF_STORY_PACK_ROOT;
  if (envRoot) {
    return path.isAbsolute(envRoot) ? envRoot : path.join(ROOT, envRoot);
  }
  return path.join(ROOT, 'artifacts', 'story-pack', id);
}

async function main() {
  const validation = validateStories();
  if (!validation.ok) throw new Error('Story 校验失败：\n' + validation.errors.join('\n'));
  const id = runId();
  const packDir = resolvePackDir(id);
  fs.mkdirSync(packDir, { recursive: true });
  fs.writeFileSync(
    path.join(packDir, 'run.json'),
    JSON.stringify({
      runId: id,
      startedAt: new Date().toISOString(),
      base: BASE,
      projects: desktopOnly ? ['desktop'] : mobileOnly ? ['mobile'] : ['desktop', 'mobile'],
      storySuite: storySuite || 'full',
      shotMode: mode,
    }, null, 2),
    'utf8',
  );

  let serverChild = null;
  try {
    serverChild = await ensureServer();
    const ok = runPlaywright(packDir);
    const report = spawnSync(process.execPath, [
      path.join(__dirname, 'generate-story-pack-report.cjs'),
      '--dir', packDir,
    ], { cwd: ROOT, stdio: 'inherit' });
    const reconciliation = spawnSync(process.execPath, [
      path.join(__dirname, 'reconcile-stories.cjs'),
      '--dir', packDir,
    ], { cwd: ROOT, stdio: 'inherit' });

    if (![0, 2].includes(report.status) || reconciliation.status !== 0) throw new Error('Story Pack 报告生成或对账失败');
    const latest = path.join(ROOT, 'artifacts', 'story-pack', 'LATEST_RUN_ID.txt');
    fs.mkdirSync(path.dirname(latest), { recursive: true });
    fs.writeFileSync(latest, id + '\n', 'utf8');

    console.log('\n========================================');
    console.log('Story Pack 产物:', packDir);
    console.log('浏览: 打开', path.join(packDir, 'index.html'));
    console.log('摘要:', path.join(packDir, 'REPORT.md'));
    console.log('========================================\n');
    process.exitCode = ok && report.status === 0 ? 0 : 1;
  } finally {
    if (serverChild && serverChild.pid) {
      try { process.kill(-serverChild.pid); } catch (e) { serverChild.kill(); }
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});