/* v8.79：Kubai 线性图标接入 gfIcon（A/B/C，非 D）
   运行：node scripts/checks/verify-v879.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const modelJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');
const css = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/features.css'), 'utf8');

console.log('== v8.79 Kubai line icons ==');
L.assertContains('GF_KUBAI_LINE_INNER', 'GF_KUBAI_LINE_INNER', modelJs);
L.assertContains('gfIcon kubai 类', 'gf-icon--kubai', modelJs);
L.assertContains('legacy 回退', 'opts.legacy', modelJs);
const sunPath = path.join(L.ROOT, 'assets/icons/kubai-line/sun.svg');
(fs.existsSync(sunPath) ? L.ok : L.bad)('静态 sun.svg 存在', sunPath);
L.assertContains('rollout 文档', 'GoalFlow 落地计划', fs.readFileSync(path.join(L.ROOT, 'docs/dev/kubai-icons-rollout.md'), 'utf8'));
L.assertContains('demo 实验室', 'Kubai 线性图标', fs.readFileSync(path.join(L.ROOT, 'demos/kubai-icons-lab.html'), 'utf8'));
L.assertContains('kubai hover css', 'gf-icon--kubai', css);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 8.79 ? L.ok : L.bad)('版本 ≥ 8.79', '当前 ' + curV);

process.exit(L.summary('verify-v879') ? 1 : 0);