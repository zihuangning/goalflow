/* 单元/流程测试统一入口：node scripts/tests/run.cjs [--with-checks]
   unit/*.cjs → flow/*.cjs 按文件名排序执行（每文件独立进程，require 缓存天然隔离）。
   --with-checks 追加 scripts/checks/run.cjs 全量守卫（verify 字符串核查 + smoke 冒烟）。
   新增测试：直接往 unit/ 或 flow/ 放 .cjs 文件即可被自动扫到。
   每套件单步上限 120 秒（GF_STEP_TIMEOUT_MS 可调）：跑前打 ▶ [i/N]，跑完打耗时；
   卡死会中断并写明「卡在哪个套件 + 最后一行输出」，不无限等。 */
const fs = require('fs');
const path = require('path');
const L = require(path.join(__dirname, '..', 'checks', 'lib.cjs'));

let failed = 0, count = 0;
const STEP_LIMIT_S = Math.round(L.STEP_TIMEOUT_MS / 1000);
const withChecks = process.argv.includes('--with-checks');
const secsOf = t0 => ((Date.now() - t0) / 1000).toFixed(1) + 's';

function step(name, file) {
  count++;
  const t0 = Date.now();
  console.log(`\n▶ [${count}/${total}] ${name}（上限 ${STEP_LIMIT_S}s）`);
  try {
    // runSuite：Windows 子进程偶发 0xC0000409 崩溃时重试/按输出判定（见 checks/lib.cjs 注释）
    const r = L.runSuite(file);
    process.stdout.write(r.out);
    if (r.crashedTwice) console.log('  ⚠ 子进程两次异常退出（0xC0000409 Windows 管道层已知问题），输出证明全过，按通过计');
    else if (r.flaky) console.log('  ⚠ 首次进程异常退出（0xC0000409），重试通过');
    console.log(`✓ ${name}  (${secsOf(t0)})`);
  } catch (e) {
    failed++;
    console.log(`✗ ${name}  (${secsOf(t0)})`);
    if (e.code === 'ETIMEDOUT') { console.log('  ' + e.message); if (e.stdout) console.log(e.stdout.toString()); if (e.stderr) console.log(e.stderr.toString()); return; }
    // v8.9 教训：失败时 stdout 与 stderr 都要打出来（崩溃堆栈在 stderr）
    console.log(e.stdout ? e.stdout.toString() : '');
    if (e.stderr) console.log(e.stderr.toString());
    if (!e.stdout && !e.stderr) console.log(e.message);
  }
}

const suites = [];
['unit', 'flow'].forEach(dir => {
  const d = path.join(__dirname, dir);
  if (!fs.existsSync(d)) return;
  fs.readdirSync(d).filter(f => f.endsWith('.cjs')).sort()
    .forEach(f => suites.push({ name: dir + '/' + f.replace('.cjs', ''), file: path.join(d, f) }));
});
const filter = process.argv.find(a => a.startsWith('--groups='));
if (filter) {
  const groups = require('../gw.cjs');
  const selected = filter.slice('--groups='.length).split(',').map(key => {
    if (!Object.hasOwn(groups, key) || !suites.some(s => groups[key].test(s.name))) {
      throw new Error('未知或没有匹配套件的模块：' + key);
    }
    return groups[key];
  });
  const matches = suites.filter(s => selected.some(pattern => pattern.test(s.name)));
  suites.splice(0, suites.length, ...matches);
  console.log('模块选测（非全量）：' + filter);
}
const total = suites.length + (withChecks ? 1 : 0);

console.log(`测试入口：${suites.length} 个套件${withChecks ? ' + checks 全量守卫' : ''} · 每步上限 ${STEP_LIMIT_S}s（GF_STEP_TIMEOUT_MS 可调）`);
suites.forEach(s => step(s.name, s.file));

if (withChecks) {
  count++;
  const t0 = Date.now();
  console.log(`\n▶ [${count}/${total}] checks 全量守卫（verify+smoke，上限 ${STEP_LIMIT_S}s）`);
  try {
    const r = L.runSuite(path.join(__dirname, '..', 'checks', 'run.cjs'), /✅ 全部通过/);
    process.stdout.write(r.out);
    if (r.crashedTwice) console.log('  ⚠ 子进程两次异常退出（0xC0000409 Windows 管道层已知问题），输出证明全过，按通过计');
    else if (r.flaky) console.log('  ⚠ 首次进程异常退出（0xC0000409），重试通过');
    console.log(`✓ checks 全量守卫  (${secsOf(t0)})`);
  } catch (e) {
    failed++;
    console.log(`✗ checks 全量守卫  (${secsOf(t0)})`);
    if (e.code === 'ETIMEDOUT') console.log('  ' + e.message);
    console.log(e.stdout ? e.stdout.toString() : '');
    if (e.stderr) console.log(e.stderr.toString());
    if (!e.stdout && !e.stderr) console.log(e.message);
  }
}

console.log('\n========================================');
console.log(failed ? '❌ 共 ' + failed + '/' + count + ' 个套件失败' : '✅ 全部通过（' + count + ' 个套件）');
process.exit(failed ? 1 : 0);
