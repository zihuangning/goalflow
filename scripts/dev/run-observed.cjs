#!/usr/bin/env node
/* 观察式命令包装（Agent 命令执行限制）：给任意命令加「时间上限 + 心跳 + 超时定位 + 日志」。
   node scripts/dev/run-observed.cjs [--timeout=120] [--heartbeat=10] [--tail=5] -- <命令> [参数...]

   - 实时透传子进程 stdout/stderr，同时追加写入 .tmp/run-observed/<时间戳>-<命令名>.log
   - 每 heartbeat 秒打一行心跳：已运行 / 上限 / 最后一行输出（后台轮询也能看到在干嘛）
   - 到 timeout 秒强杀进程树，打印「超时 + 最后几行输出 + 日志路径」，exit 124
   - 命令正常结束透传其退出码；默认上限 120 秒，GF_RUN_TIMEOUT_S 可改默认
   - 选项与命令之间必须用 `--` 分隔；`node ...` 会解析成 process.execPath 免 shell 引号问题 */
'use strict';
const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..', '..');

function optNum(name, dflt) {
  const a = process.argv.find(x => x.startsWith(`--${name}=`));
  const raw = a ? a.slice(name.length + 3) : dflt;
  const n = +raw;
  return Number.isFinite(n) && n > 0 ? n : dflt;
}

const sep = process.argv.indexOf('--');
const cmdArgs = sep >= 0 ? process.argv.slice(sep + 1) : [];
if (!cmdArgs.length) {
  console.error('用法：node scripts/dev/run-observed.cjs [--timeout=120] [--heartbeat=10] [--tail=5] -- <命令> [参数...]');
  process.exit(2);
}

const DEFAULT_TIMEOUT_S = optNum('timeout', +(process.env.GF_RUN_TIMEOUT_S || 120));
const timeoutSec = DEFAULT_TIMEOUT_S;
const heartbeatSec = optNum('heartbeat', Math.min(10, Math.max(1, Math.floor(timeoutSec / 4))));
const tailN = optNum('tail', 5);

const pad2 = n => String(n).padStart(2, '0');
const d = new Date();
const stamp = `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-${pad2(d.getHours())}${pad2(d.getMinutes())}${pad2(d.getSeconds())}`;
const cmdLabel = cmdArgs.slice(0, 2).join(' ').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 48);
const logDir = path.join(ROOT, '.tmp', 'run-observed');
fs.mkdirSync(logDir, { recursive: true });
const logFile = path.join(logDir, `${stamp}-${cmdLabel}.log`);
const relLog = path.relative(ROOT, logFile);

function writeLog(text) { try { fs.appendFileSync(logFile, text); } catch (_) { /* 日志失败不拦主流程 */ } }

const tail = [];
function remember(text) {
  String(text).split(/\r?\n/).map(s => s.trim()).filter(Boolean)
    .forEach(l => { tail.push(l.slice(0, 300)); if (tail.length > tailN) tail.shift(); });
}

/* node 直接走 execPath；其它命令在 Windows 走 shell（npx/npm 是 .cmd） */
let cmd = cmdArgs[0];
const args = cmdArgs.slice(1);
let useShell = false;
if (/^node(\.exe)?$/i.test(cmd)) cmd = process.execPath;
else if (process.platform === 'win32') useShell = true;

console.log(`▶ [run-observed] ${cmdArgs.join(' ')}`);
console.log(`  日志：${relLog} · 上限 ${timeoutSec}s · 心跳每 ${heartbeatSec}s`);

const startedAt = Date.now();
const child = spawn(cmd, args, {
  cwd: ROOT,
  env: process.env,
  stdio: ['ignore', 'pipe', 'pipe'],
  shell: useShell,
  windowsHide: true,
  detached: process.platform !== 'win32',
});

function feed(chunk, dest) {
  dest.write(chunk);
  writeLog(chunk);
  remember(String(chunk));
}
child.stdout.on('data', c => feed(c, process.stdout));
child.stderr.on('data', c => feed(c, process.stderr));

function killTree() {
  if (!child.pid) return;
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    try { process.kill(-child.pid, 'SIGKILL'); } catch (_) { try { child.kill('SIGKILL'); } catch (_) { /* ignore */ } }
  }
}

const hb = setInterval(() => {
  const s = Math.round((Date.now() - startedAt) / 1000);
  const last = tail.length ? tail[tail.length - 1].slice(0, 120) : '（尚无输出）';
  console.log(`⏳ [run-observed] 已运行 ${s}s / ${timeoutSec}s · 最后输出：${last}`);
}, heartbeatSec * 1000);

const to = setTimeout(() => {
  clearInterval(hb);
  killTree();
  console.log(`\n⏱ [run-observed] 超时 ${timeoutSec}s，已中止：${cmdArgs.join(' ')}`);
  console.log(`  卡在最后输出（最近 ${tail.length} 行）：`);
  if (tail.length) tail.forEach(l => console.log('  | ' + l)); else console.log('  | （这个命令一直没输出）');
  console.log(`  日志：${relLog} · 需要更久就调大上限：--timeout=<秒>`);
  process.exit(124);
}, timeoutSec * 1000);

child.on('error', (e) => {
  clearInterval(hb); clearTimeout(to);
  console.error(`✗ [run-observed] 启动失败：${e && e.message || e}`);
  writeLog(`\n[run-observed] 启动失败：${e && e.message || e}\n`);
  process.exit(127);
});

child.on('close', (code, signal) => {
  clearInterval(hb); clearTimeout(to);
  const secs = ((Date.now() - startedAt) / 1000).toFixed(1);
  console.log(`[run-observed] 结束 exit=${code == null ? 'null' : code}${signal ? ' signal=' + signal : ''} · 用时 ${secs}s · 日志：${relLog}`);
  process.exit(code == null ? 1 : code);
});
