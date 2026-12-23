/* 常驻核查统一入口：node scripts/checks/run.cjs
   流程：node --check app.js → 版本号一致性 → 依次跑 checks 目录下 verify-*.cjs / smoke-*.cjs
   全部通过 exit 0；任一失败 exit 1。
   新增版本核查：直接在本目录新建 verify-vXX.cjs / smoke-vXX.cjs 即可被自动扫到。
   每环节上限 120 秒（GF_STEP_TIMEOUT_MS 可调，见 lib.cjs）：跑前打 ▶ [i/N]，跑完打耗时；
   卡死会中断并写明「卡在哪个环节 + 最后一行输出」。 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const L = require('./lib.cjs');

const ROOT = path.join(__dirname, '..', '..');
const STEP_LIMIT_S = Math.round(L.STEP_TIMEOUT_MS / 1000);
const secsOf = t0 => ((Date.now() - t0) / 1000).toFixed(1) + 's';
let failed = 0;
let ran = 0;

// 1. 业务脚本与浏览器入口使用同一清单。
const logicParts = require('../app-scripts.cjs').APP_LOGIC_PARTS;
// 3. 依次跑 checks（run.cjs/lib.cjs 除外，按文件名排序）
const suites = fs.readdirSync(__dirname)
  .filter(f => /^(verify|smoke)-.*\.cjs$/.test(f))
  .sort();
const total = logicParts.length + 1 + suites.length;

function step(name, fn) {
  ran++;
  const t0 = Date.now();
  console.log(`\n▶ [${ran}/${total}] ${name}（上限 ${STEP_LIMIT_S}s）`);
  try { fn(); console.log(`✓ ${name}  (${secsOf(t0)})`); }
  catch (e) {
    failed++;
    console.log(`✗ ${name}  (${secsOf(t0)})`);
    // 超时/无输出时打印 message（卡在哪 + 最后一行输出）；有子进程输出照样打
    if (e.code === 'ETIMEDOUT' || !e.stdout) console.log(e.message || e);
    if (e.stdout) console.log(e.stdout.toString());
    if (e.stderr) console.log(e.stderr.toString());
  }
}

logicParts.forEach(f => {
  step('node --check ' + f, () => {
    execFileSync(process.execPath, ['--check', path.join(ROOT, f)], { stdio: 'pipe', timeout: L.STEP_TIMEOUT_MS });
  });
});

// 2. index.html ?v= 版本号一致（含多 script）
step('index.html 资源版本号一致', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const vs = [...html.matchAll(/\?v=([\d.]+)/g)].map(m => m[1]);
  if (!vs.length) throw new Error('未找到 ?v= 版本号');
  if (new Set(vs).size !== 1) throw new Error('版本号不一致: ' + vs.join(', '));
  console.log('  版本 v' + vs[0] + ' × ' + vs.length + ' 处');
});

// runSuite：Windows 子进程偶发 0xC0000409 崩溃时重试/按输出判定（见 lib.cjs 注释）
suites.forEach(f => step(f.replace('.cjs', ''), () => {
  const r = L.runSuite(path.join(__dirname, f));
  process.stdout.write(r.out);
  if (r.crashedTwice) console.log('  ⚠ 子进程两次异常退出（0xC0000409 Windows 管道层已知问题），输出证明全过，按通过计');
  else if (r.flaky) console.log('  ⚠ 首次进程异常退出（0xC0000409），重试通过');
}));

console.log('\n========================================');
console.log(failed ? '❌ 共 ' + failed + ' 个环节失败' : '✅ 全部通过（' + (2 + suites.length) + ' 个环节）');
process.exit(failed ? 1 : 0);
