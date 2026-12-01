/* v8.58：peach 深色真暗黑 + 浅色回调小满暖桃（减红）
   运行：node scripts/checks/verify-v858.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const tokensCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/tokens.css'), 'utf8');
const tokensJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-tokens.js'), 'utf8');

function block(src, re) {
  const m = src.match(re);
  return m ? m[0] : '';
}

const peachDark = block(tokensCss, /\[data-theme='peach'\]\[data-mode='dark'\]\s*\{[\s\S]*?\n\}/);
const peachLight = block(tokensCss, /\[data-theme='peach'\]\[data-mode='light'\]\s*\{[\s\S]*?\n\}/);
const peachBase = block(tokensCss, /\/\* ===== 预览主题：peach[\s\S]*?\n\[data-theme='peach'\]\s*\{[\s\S]*?\n\}/);

console.log('== v8.58 peach 深色暗黑 ==');
L.assertContains('dark color-scheme', 'color-scheme: dark', peachDark);
(!/color-scheme:\s*light/.test(peachDark) ? L.ok : L.bad)('dark 禁止 color-scheme:light', '仍声明 light');
L.assertContains('dark 炭底 bg0', '--bg0: #12100e', peachDark);
L.assertContains('dark 面板', '--panel: #24201d', peachDark);
L.assertContains('dark 浅字', '--ink: #f0e8e2', peachDark);
L.assertContains('dark 桃点缀', '--accent: #e0a892', peachDark);
L.assertContains('dark peach-soft', '--peach-soft: #322b27', peachDark);

console.log('\n== v8.58 浅色暖桃减红 ==');
L.assertContains('light 小满底', '--bg0: #f6ede9', peachLight);
L.assertContains('light 面板', '--panel: #fafafa', peachLight);
L.assertContains('light 主题桃', '--accent: #d88e73', peachLight);
L.assertContains('light 副色少砖红', '--accent-2: #c9957e', peachLight);
(!peachLight.includes('#c97b62') ? L.ok : L.bad)('light 无旧砖红 #c97b62', '仍含 #c97b62');
L.assertContains('基色小满底', '--bg0: #f6ede9', peachBase);

console.log('\n== v8.58 JS 色板同步 ==');
L.assertContains('JS dark accent', "accent: '#e0a892'", tokensJs);
L.assertContains('JS dark smartGap', "smartGap: '#3a342f'", tokensJs);
L.assertContains('JS light accent2', "accent2: '#c9957e'", tokensJs);
(!tokensJs.includes("'#c97b62'") ? L.ok : L.bad)('JS 无旧砖红 #c97b62', '仍含');

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 8.58 ? L.ok : L.bad)('版本 ≥ 8.58', '当前 ' + curV);

process.exit(L.summary('verify-v858') ? 1 : 0);
