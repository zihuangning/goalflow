/* 命令执行限制：观察式包装 scripts/dev/run-observed.cjs
   正常命令透传输出与退出码；卡住的命令到 --timeout 被中止（exit 124），
   并且说清「最后一行输出 / 日志路径」，后台轮询时有心跳可见。 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const L = require('../lib.cjs');

const WRAP = path.join(L.ROOT, 'scripts', 'dev', 'run-observed.cjs');
const tmpDir = path.join(L.ROOT, '.tmp', 'test-run-observed');
fs.mkdirSync(tmpDir, { recursive: true });
const okFixture = path.join(tmpDir, 'ok-fixture.cjs');
fs.writeFileSync(okFixture, "console.log('OBSERVED_OK_LINE');\n", 'utf8');
const hangFixture = path.join(tmpDir, 'hang-fixture.cjs');
fs.writeFileSync(hangFixture, "console.log('STUCK_HERE_LINE');\nsetInterval(() => {}, 1000);\n", 'utf8');

const logs = [];
function cleanupLog(stdout) {
  const m = String(stdout || '').match(/日志：([^\s]+\.log)/);
  if (!m) return null;
  const p = path.join(L.ROOT, m[1]);
  logs.push(p);
  return p;
}

// 1) 正常命令：透传输出 / 退出码 0 / 写日志 / 报结束行
const okRun = spawnSync(process.execPath, [WRAP, '--timeout=20', '--heartbeat=5', '--', 'node', okFixture], { cwd: L.ROOT, encoding: 'utf8', timeout: 30000 });
L.eq('正常命令透传退出码 0', okRun.status, 0);
L.truthy('正常命令透传子进程输出', String(okRun.stdout).includes('OBSERVED_OK_LINE'));
L.truthy('启动行写明上限与心跳', /上限 20s/.test(String(okRun.stdout)) && /心跳每 5s/.test(String(okRun.stdout)));
L.truthy('结束行报退出码与用时', /结束 exit=0/.test(String(okRun.stdout)));
const okLog = cleanupLog(okRun.stdout);
L.truthy('启动行给出日志路径', !!okLog);
if (okLog) L.truthy('日志文件写入子进程输出', fs.existsSync(okLog) && fs.readFileSync(okLog, 'utf8').includes('OBSERVED_OK_LINE'));

// 2) 卡住的命令：2 秒上限中止、exit 124、心跳和超时定位都在输出里
const t0 = Date.now();
const hangRun = spawnSync(process.execPath, [WRAP, '--timeout=2', '--heartbeat=1', '--', 'node', hangFixture], { cwd: L.ROOT, encoding: 'utf8', timeout: 30000 });
const elapsed = Date.now() - t0;
const hangOut = String(hangRun.stdout || '');
L.eq('超时退出码 124', hangRun.status, 124);
L.truthy('超时输出写明上限', hangOut.includes('超时 2s'));
L.truthy('超时输出带最后一行输出', hangOut.includes('STUCK_HERE_LINE'));
L.truthy('超时输出带日志路径', /日志：[^\s]+\.log/.test(hangOut));
L.truthy('跑着时有心跳（知道在干嘛）', /已运行 \d+s \/ 2s/.test(hangOut));
L.truthy('超时后会中止而不是无限等', elapsed < 15000, true);
cleanupLog(hangOut);

for (const f of [okFixture, hangFixture, ...logs]) { try { fs.unlinkSync(f); } catch (_) { /* ignore */ } }

process.exit(L.summary('unit-run-observed') ? 1 : 0);
