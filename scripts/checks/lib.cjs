/* checks 公共工具：源码提取 + 断言。
   所有 checks/*.cjs（除 run.cjs）通过 require('./lib.cjs') 使用。 */
const fs = require('fs');
const path = require('path');
const { ROOT, logicSource } = require('../app-scripts.cjs');

/* 业务三文件拼接，供 grabFn / 字符串断言扫描全量逻辑 */
const APP_JS = logicSource();

let passed = 0, failed = 0;
const failures = [];

function ok(name) { passed++; console.log('  ✓ ' + name); }
function bad(name, detail) { failed++; failures.push(name + (detail ? ' — ' + detail : '')); console.log('  ✗ ' + name + (detail ? ' — ' + detail : '')); }

/* 字符串断言：源码包含目标串 */
function assertContains(name, needle, src) {
  (src || APP_JS).includes(needle) ? ok(name) : bad(name, '未找到: ' + needle.slice(0, 80));
}
function assertNotContains(name, needle, src) {
  !(src || APP_JS).includes(needle) ? ok(name) : bad(name, '不应存在: ' + needle.slice(0, 80));
}

/* 按函数名提取整个函数体（大括号计数），返回源码文本；保留 async 前缀（v8.8 起 deleteWorkflow 等为 async） */
function grabFn(name, src) {
  const s = src || APP_JS;
  const re = new RegExp('(async\\s+)?function\\s+' + name + '\\s*\\(');
  const m = re.exec(s);
  if (!m) return null;
  let i = s.indexOf('{', m.index);
  let depth = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === '{') depth++;
    else if (s[j] === '}') { depth--; if (!depth) return s.slice(m.index, j + 1); }
  }
  return null;
}

/* 函数体范围断言（避免跨函数误匹配） */
function assertFnContains(name, fnName, needle, src) {
  const body = grabFn(fnName, src);
  if (!body) return bad(name, '函数不存在: ' + fnName);
  body.includes(needle) ? ok(name) : bad(name, fnName + ' 内未找到: ' + needle.slice(0, 60));
}
function assertFnNotContains(name, fnName, needle, src) {
  const body = grabFn(fnName, src);
  if (!body) return bad(name, '函数不存在: ' + fnName);
  !body.includes(needle) ? ok(name) : bad(name, fnName + ' 内不应存在: ' + needle.slice(0, 60));
}

/* 用 new Function 把提取的函数 + stub 组装成可调用环境 */
function buildCtx(fnNames, stubs, src) {
  const s = src || APP_JS;
  const fns = fnNames.map(n => {
    const body = grabFn(n, s);
    if (!body) throw new Error('grabFn 失败: ' + n);
    return body;
  }).join('\n');
  const stubNames = Object.keys(stubs);
  const factory = new Function(
    ...stubNames,
    fns + '\nreturn { ' + fnNames.map(n => n + ': ' + n).join(', ') + ' };'
  );
  return factory(...stubNames.map(n => stubs[n]));
}

function summary(suite) {
  console.log('\n[' + suite + '] ' + passed + ' 通过, ' + failed + ' 失败');
  if (failed) { console.log('失败项:'); failures.forEach(f => console.log('  - ' + f)); }
  return failed;
}

/* Windows 偶发：node 子进程输出完整（[suite] N 通过, 0 失败）但以 3221226505
   （0xC0000409 STATUS_STACK_BUFFER_OVERRUN，libuv/管道层崩溃）异常退出——与测试逻辑无关。
   策略：catch 后若 stdout 汇总行证明全过 → 重试 1 次；仍崩但内容仍全过 → 按过处理（flaky 标注）。
   真失败（输出含「M 失败」/无输出/崩溃堆栈）不匹配 okPattern，原样抛出。 */
/* 单套件运行上限（Agent 命令执行限制）：默认 120 秒；超时杀子进程并把「卡在哪 + 最后一行输出」
   带进 Error.message（code=ETIMEDOUT，不重试不无限等）。GF_STEP_TIMEOUT_MS 可覆盖。 */
const { spawnSync } = require('child_process');
const STEP_TIMEOUT_MS = +(process.env.GF_STEP_TIMEOUT_MS || 120000);
const MAX_BUFFER = 64 * 1024 * 1024;

function tailLine(text) {
  const lines = String(text || '').trim().split(/\r?\n/).filter(Boolean);
  return lines.length ? lines[lines.length - 1].slice(0, 200) : '';
}

/* 跑一次子进程：非 0 退出或超时都抛 Error（带 stdout/stderr/code），交给 runSuite 判 flaky */
function runOnce(file) {
  const r = spawnSync(process.execPath, [file], {
    stdio: 'pipe', encoding: 'utf8', timeout: STEP_TIMEOUT_MS, maxBuffer: MAX_BUFFER,
  });
  const out = r.stdout || '';
  const stderr = r.stderr || '';
  if (r.error && r.error.code === 'ETIMEDOUT') {
    const e = new Error(`套件超时（${Math.round(STEP_TIMEOUT_MS / 1000)} 秒）未结束：${path.basename(file)}；最后输出：${tailLine(out) || tailLine(stderr) || '（无输出）'}`);
    e.stdout = out; e.stderr = stderr; e.code = 'ETIMEDOUT';
    throw e;
  }
  if (r.error || r.status !== 0) {
    const e = new Error(r.error ? r.error.message : `退出码 ${r.status}${r.signal ? '（' + r.signal + '）' : ''}`);
    e.stdout = out; e.stderr = stderr; e.status = r.status;
    throw e;
  }
  return out;
}

function runSuite(file, okPattern) {
  const pat = okPattern || /\[[^\]]+\] \d+ 通过, 0 失败/;
  const t0 = Date.now();
  try {
    const out = runOnce(file);
    return { out, flaky: false, crashedTwice: false, ms: Date.now() - t0 };
  } catch (e) {
    if (e.code === 'ETIMEDOUT') throw e; // 卡死就是卡死，不重试
    const out = e.stdout || '';
    if (!pat.test(out)) throw e;
    try {
      const out2 = runOnce(file);
      return { out: out2, flaky: true, crashedTwice: false, ms: Date.now() - t0 };
    } catch (e2) {
      if (e2.code === 'ETIMEDOUT') throw e2;
      const out2 = e2.stdout || '';
      if (pat.test(out2)) return { out: out2, flaky: true, crashedTwice: true, ms: Date.now() - t0 };
      throw e2;
    }
  }
}

module.exports = { ROOT, APP_JS, ok, bad, assertContains, assertNotContains, grabFn, assertFnContains, assertFnNotContains, buildCtx, summary, runSuite, STEP_TIMEOUT_MS };
