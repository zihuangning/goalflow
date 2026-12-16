#!/usr/bin/env node
/**
 * 前后端联调一键：起 API（可选）→ Story Pack（填表+截图）→ 汇总 HTTP 日志
 * 由 scripts/goalflow-fullstack-test.ps1 调用；也可：
 *   node scripts/qa/fullstack-test-run.cjs --api=local --suite=smoke
 */
const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..', '..');
const API_URL = 'http://127.0.0.1:8091';
const ENV_PROD_SMOKE = path.join(ROOT, 'server/deploy/.env.goalflow.prod.smoke');

function argValue(name, def) {
  const a = process.argv.find((x) => x.startsWith(`${name}=`));
  return a ? a.slice(name.length + 1) : def;
}

function hasFlag(name) {
  return process.argv.includes(name);
}

async function httpJson(url, ms = 5000) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  try {
    const res = await fetch(url, { signal: ac.signal });
    const text = await res.text();
    return { ok: res.ok, status: res.status, text };
  } finally {
    clearTimeout(t);
  }
}

async function waitApiReady(seconds) {
  const deadline = Date.now() + seconds * 1000;
  let last = '';
  while (Date.now() < deadline) {
    for (const p of ['/readyz', '/healthz']) {
      try {
        const r = await httpJson(API_URL + p, 4000);
        last = `${p} ${r.status}`;
        if (r.ok || (p === '/healthz' && r.status === 200)) return true;
      } catch (e) {
        last = e.message || String(e);
      }
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new Error(`API 未就绪（${seconds}s）：${last}`);
}

function parseEnvFile(filePath) {
  const out = {};
  if (!fs.existsSync(filePath)) return out;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const m = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(line.trim());
    if (m) out[m[1]] = m[2];
  }
  return out;
}

function runPowerShell(scriptRel, psArgs) {
  const script = path.join(ROOT, 'scripts', scriptRel);
  const r = spawnSync(
    'powershell',
    ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, ...psArgs],
    { cwd: ROOT, stdio: 'inherit', shell: false },
  );
  if (r.status !== 0) throw new Error(`${scriptRel} 失败 exit=${r.status}`);
}

function startApiCaptureLogs(apiMode, logPath) {
  const compose = apiMode === 'prod-smoke'
    ? path.join(ROOT, 'server/deploy/docker-compose.goalflow.prod.yml')
    : path.join(ROOT, 'server/deploy/docker-compose.local.yml');
  const envFile = apiMode === 'prod-smoke' ? ENV_PROD_SMOKE : '';
  const args = ['compose', '-f', compose];
  if (envFile) args.push('--env-file', envFile);
  args.push('logs', '-f', 'api');
  const out = fs.openSync(logPath, 'a');
  const child = spawn('docker', args, {
    cwd: path.join(ROOT, 'server'),
    stdio: ['ignore', out, out],
    detached: true,
  });
  child.unref();
  return child;
}

function runId() {
  const a = process.argv.find((x) => x.startsWith('--run-id='));
  if (a) return a.slice('--run-id='.length);
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `fs-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

async function main() {
  const apiMode = argValue('--api', 'local');
  const suite = argValue('--suite', 'smoke');
  const skipApiUp = hasFlag('--skip-api-up');
  const keepApi = hasFlag('--keep-api');
  const id = runId();
  const outRoot = path.join(ROOT, 'artifacts', 'fullstack-test', id);
  const packDir = path.join(outRoot, 'story-pack');
  const summaryPath = path.join(outRoot, 'summary.json');
  fs.mkdirSync(packDir, { recursive: true });

  let syncToken = '';
  if (apiMode === 'prod-smoke') {
    const env = parseEnvFile(ENV_PROD_SMOKE);
    syncToken = env.GOALFLOW_SYNC_SECRET || '';
  }

  let startedApi = false;
  if (!skipApiUp) {
    const health = await httpJson(API_URL + '/healthz', 2000).catch(() => null);
    if (!health || !health.ok) {
      console.log('启动 Go API 栈（', apiMode, '）…');
      if (apiMode === 'prod-smoke') {
        runPowerShell('goalflow-api-deploy.ps1', ['-Mode', 'prod-smoke']);
      } else {
        const psArgs = hasFlag('--api-build') ? [] : ['-NoBuild'];
        runPowerShell('goalflow-api-docker-up.ps1', psArgs);
      }
      startedApi = true;
      await waitApiReady(90);
    } else {
      console.log('API 已在运行', API_URL);
    }
  } else {
    await waitApiReady(30);
  }

  const apiLogPath = path.join(outRoot, 'api-docker.log');
  const logChild = startApiCaptureLogs(apiMode, apiLogPath);

  const env = {
    ...process.env,
    GF_FULLSTACK: '1',
    GF_CLOUD_SYNC_LOG: '1',
    GF_API_BASE: API_URL,
    GF_SYNC_TOKEN: syncToken,
    GF_STORY_PACK_ROOT: packDir,
    GF_STORY_CAPTURE: '1',
    GF_STORY_SUITE: suite,
  };

  console.log('Story Pack 全栈联调 suite=', suite, '→', packDir);
  const packScript = path.join(__dirname, 'story-pack-run.cjs');
  const r = spawnSync(
    process.execPath,
    [packScript, '--desktop-only', `--suite=${suite}`, `--run-id=${id}`],
    { cwd: ROOT, env, stdio: 'inherit' },
  );

  try {
    logChild.kill();
  } catch (e) { /* */ }

  const httpLog = path.join(packDir, 'cloud-http-traffic.jsonl');
  const summary = {
    runId: id,
    apiMode,
    suite,
    apiBase: API_URL,
    syncTokenConfigured: !!syncToken,
    startedApi,
    storyPackExit: r.status,
    artifacts: {
      storyPack: path.relative(ROOT, packDir).replace(/\\/g, '/'),
      storyIndex: path.relative(ROOT, path.join(packDir, 'index.html')).replace(/\\/g, '/'),
      cloudHttpLog: fs.existsSync(httpLog) ? path.relative(ROOT, httpLog).replace(/\\/g, '/') : null,
      apiDockerLog: path.relative(ROOT, apiLogPath).replace(/\\/g, '/'),
    },
    finishedAt: new Date().toISOString(),
  };
  fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2) + '\n', 'utf8');
  fs.writeFileSync(
    path.join(ROOT, 'artifacts/fullstack-test/LATEST_RUN_ID.txt'),
    id + '\n',
    'utf8',
  );

  if (!keepApi && startedApi) {
    console.log('停止本次启动的 API 栈…');
    if (apiMode === 'prod-smoke') {
      runPowerShell('goalflow-api-deploy.ps1', ['-Mode', 'prod-smoke', '-Down']);
    } else {
      runPowerShell('goalflow-api-docker-down.ps1', []);
    }
  }

  console.log('\n全栈测试完成。摘要:', summaryPath);
  if (summary.artifacts.cloudHttpLog) console.log('前端云同步 HTTP:', summary.artifacts.cloudHttpLog);
  console.log('后端 docker 日志:', summary.artifacts.apiDockerLog);
  console.log('UI 报告:', summary.artifacts.storyIndex);

  process.exit(r.status === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});