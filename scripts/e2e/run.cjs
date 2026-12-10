/* E2E 入口（可选第 5 层）：GF_E2E=1 node scripts/e2e/run.cjs
   启动零依赖静态服 → npx @playwright/test（首次需联网拉包）
   未设 GF_E2E 时 exit 0 并提示跳过（不挡默认 CI/checks） */
const fs = require('fs');
const path = require('path');
const { execFileSync, spawn } = require('child_process');
const { startStaticServer } = require('./static-server.cjs');

const ROOT = path.join(__dirname, '..', '..');
const E2E_DIR = __dirname;
const PORT = +(process.env.GF_E2E_PORT || 4173);

function ensurePlaywrightDeps() {
  const mod = path.join(E2E_DIR, 'node_modules', '@playwright', 'test');
  if (fs.existsSync(mod)) return;
  console.log('首次 E2E：安装 scripts/e2e 依赖（仅 @playwright/test）…');
  execFileSync('npm', ['install', '--no-audit', '--no-fund'], {
    cwd: E2E_DIR,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
}

if (!process.env.GF_E2E) {
  console.log('⏭ 跳过 E2E（设 GF_E2E=1 启用今日双视口 Playwright）');
  console.log('  Bash:        GF_E2E=1 node scripts/e2e/run.cjs');
  console.log('  PowerShell:  $env:GF_E2E=\'1\'; node scripts/e2e/run.cjs');
  process.exit(0);
}

(async () => {
  let srv;
  try {
    ensurePlaywrightDeps();
    srv = await startStaticServer(PORT);
    process.env.GF_BASE_URL = srv.baseURL;
    process.env.GF_E2E_PORT = String(PORT);
    console.log('静态服', srv.baseURL);
    fs.writeFileSync(path.join(E2E_DIR, '.e2e-base'), srv.baseURL, 'utf8');
    await new Promise((resolve, reject) => {
      require('http').get(`${srv.baseURL}/index.html`, (res) => { res.resume(); res.statusCode === 200 ? resolve() : reject(new Error('ping ' + res.statusCode)); }).on('error', reject);
    });
    const config = path.join(E2E_DIR, 'playwright.config.cjs');
    /** 必须异步 spawn：spawnSync 会卡死事件循环，同进程静态服无法处理 page.goto */
    const exitCode = await new Promise((resolve) => {
      const child = spawn(
        'npx',
        ['playwright', 'test', '--config', config],
        {
          cwd: E2E_DIR,
          stdio: 'inherit',
          shell: true,
          env: { ...process.env, GF_BASE_URL: srv.baseURL, GF_E2E_PORT: String(PORT) },
        },
      );
      child.on('close', (code) => resolve(code == null ? 1 : code));
      child.on('error', () => resolve(1));
    });
    if (exitCode !== 0) process.exit(exitCode);
    console.log('✓ E2E 今日双视口通过');
    process.exit(0);
  } catch (e) {
    console.error('E2E 失败:', e.message || e);
    process.exit(1);
  } finally {
    try { fs.unlinkSync(path.join(E2E_DIR, '.e2e-base')); } catch (e) { /* ignore */ }
    if (srv && srv.server) srv.server.close();
  }
})();