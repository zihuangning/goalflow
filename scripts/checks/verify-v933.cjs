/* v9.33：QA ISSUE-001 — toast 必须盖过弹层（含 peach 移动 120 / 确认 125 / 云冲突 130）
   运行：node scripts/checks/verify-v933.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const feat = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/features.css'), 'utf8');
const mobile = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/mobile.css'), 'utf8');

console.log('== v9.33 toast 盖过弹层 ==');

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 9.33 ? L.ok : L.bad)('版本 ≥ 9.33', '当前 ' + curV);

const toastBlock = (feat.match(/\.toast \{[\s\S]*?\n  \}/) || [''])[0];
const toastZ = Number((toastBlock.match(/z-index:\s*(\d+)/) || [])[1]);
const maskZ = Number(((feat.match(/\.modal-mask \{[\s\S]*?z-index:\s*(\d+)/) || [])[1]));
const peachMaskZ = Number(((mobile.match(/\[data-theme='peach'\] \.modal-mask \{[\s\S]*?z-index:\s*(\d+)/) || [])[1]));
const confirmZ = Number(((feat.match(/#smartModal\.show:has\(#cfmOk\) \{[\s\S]*?z-index:\s*(\d+)/) || [])[1]));
const cloudZ = Number(((feat.match(/\.modal-mask--cloud-conflict \{[\s\S]*?z-index:\s*(\d+)/) || [])[1]));

(Number.isFinite(toastZ) && toastZ > 0 ? L.ok : L.bad)('toast 块含 z-index', String(toastZ));
(toastZ > maskZ ? L.ok : L.bad)('toast z-index 高于桌面遮罩', toastZ + ' vs ' + maskZ);
(toastZ > peachMaskZ ? L.ok : L.bad)('toast z-index 高于 peach 移动遮罩', toastZ + ' vs ' + peachMaskZ);
(toastZ > confirmZ ? L.ok : L.bad)('toast z-index 高于确认框', toastZ + ' vs ' + confirmZ);
(toastZ > cloudZ ? L.ok : L.bad)('toast z-index 高于云冲突遮罩', toastZ + ' vs ' + cloudZ);
L.assertContains('toast 可见层 140', 'z-index: 140;', toastBlock);

process.exit(L.summary('verify-v933') ? 1 : 0);
