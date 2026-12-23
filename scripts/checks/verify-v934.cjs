/* v9.34：QA ISSUE-002 — 无 Key 时 aiDecompose 不提示「正在拆解」
   运行：node scripts/checks/verify-v934.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const model = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');

console.log('== v9.34 无 Key 不假装拆解 ==');

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 9.34 ? L.ok : L.bad)('版本 ≥ 9.34', '当前 ' + curV);

const body = L.grabFn('aiDecompose', model);
body ? L.ok('能提取 aiDecompose') : L.bad('aiDecompose 缺失');
if (body) {
  const keyAt = body.indexOf("typeof getLLMKey === 'function' && !getLLMKey()");
  const toastAt = body.indexOf("showToast('🤖 AI 正在拆解目标...'");
  const guideAt = body.indexOf("showDecomposeGuide(n, '未配置 API Key')");
  (keyAt >= 0 ? L.ok : L.bad)('无 Key 早退');
  (guideAt >= 0 ? L.ok : L.bad)('无 Key 走降级引导');
  (toastAt >= 0 ? L.ok : L.bad)('有 Key 仍显示加载 toast');
  (keyAt >= 0 && toastAt > keyAt ? L.ok : L.bad)('加载 toast 在 Key 检查之后');
  (guideAt >= 0 && toastAt > guideAt ? L.ok : L.bad)('无 Key 引导在加载 toast 之前');
}

process.exit(L.summary('verify-v934') ? 1 : 0);
