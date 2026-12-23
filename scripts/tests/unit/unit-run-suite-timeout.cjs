/* 命令执行限制：runSuite 对卡死的套件按 GF_STEP_TIMEOUT_MS 中断（不无限等），
   Error 上带 code=ETIMEDOUT 并写明「卡在哪个文件 + 最后一行输出」；默认单步上限 120 秒。 */
const fs = require('fs');
const path = require('path');
process.env.GF_STEP_TIMEOUT_MS = '3000'; // 必须早于 require：lib.cjs 读取时固化（要大于 normal 套件的 node 启动耗时）
const L = require('../lib.cjs');
const C = require('../../checks/lib.cjs');
const { spawnSync } = require('child_process');

const tmpDir = path.join(L.ROOT, '.tmp', 'test-run-suite-timeout');
fs.mkdirSync(tmpDir, { recursive: true });
const hang = path.join(tmpDir, 'hang-suite.cjs');
fs.writeFileSync(hang, "console.log('开始等一个永不返回的东西');\nsetInterval(() => {}, 1000);\n", 'utf8');
const good = path.join(tmpDir, 'good-suite.cjs');
fs.writeFileSync(good, "console.log('[fixture-good] 1 通过, 0 失败');\n", 'utf8');

// 覆盖值生效：3s 就中断，而不是默认 120 秒
L.eq('GF_STEP_TIMEOUT_MS 覆盖单步上限', C.STEP_TIMEOUT_MS, 3000);

let err = null;
const t0 = Date.now();
try { C.runSuite(hang); } catch (e) { err = e; }
const ms = Date.now() - t0;
L.truthy('卡死套件会抛错', !!err);
L.eq('超时错误码 ETIMEDOUT', err && err.code, 'ETIMEDOUT');
L.truthy('超时错误说明卡在哪个文件', !!err && err.message.includes('hang-suite.cjs'));
L.truthy('超时错误带最后一行输出', !!err && err.message.includes('开始等一个永不返回的东西'));
L.truthy('超时后不再无限等（3s 上限）', ms < 30000);

const okRun = C.runSuite(good);
L.truthy('正常套件输出透传', okRun.out.includes('[fixture-good] 1 通过, 0 失败'));
L.eq('正常套件不标 flaky', [okRun.flaky, okRun.crashedTwice], [false, false]);
L.truthy('runSuite 返回耗时', typeof okRun.ms === 'number' && okRun.ms >= 0);

// 默认值（不设 env）仍是 120 秒
const cleanEnv = { ...process.env };
delete cleanEnv.GF_STEP_TIMEOUT_MS;
const libPath = path.join(L.ROOT, 'scripts', 'checks', 'lib.cjs');
const dflt = spawnSync(process.execPath, ['-e', `console.log(require(${JSON.stringify(libPath)}).STEP_TIMEOUT_MS)`], { env: cleanEnv, encoding: 'utf8', timeout: 30000 });
L.eq('默认单步上限 120 秒', String(dflt.stdout || '').trim(), '120000');

try { fs.unlinkSync(hang); fs.unlinkSync(good); } catch (_) { /* 清理失败不影响断言 */ }

process.exit(L.summary('unit-run-suite-timeout') ? 1 : 0);
