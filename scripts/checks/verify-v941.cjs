/* v9.41：模块底色略加深；收件箱正文用 ink，悬停/点击后不再落到浅强调色
   运行：node scripts/checks/verify-v941.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const tokensCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/tokens.css'), 'utf8');
const layoutCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/layout.css'), 'utf8');
const featuresCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/features.css'), 'utf8');
const formsCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/forms.css'), 'utf8');

console.log('== v9.41 模块底色与收件箱对比 ==');

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 9.41 ? L.ok : L.bad)('版本 ≥ 9.41', '当前 ' + curV);
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 8 ? L.ok : L.bad)('index.html ≥8 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);

L.assertContains('执行模块底色加深', '--panel-tint-exec: color-mix(in srgb, var(--accent) 12%, var(--panel));', tokensCss);
L.assertContains('规划模块底色加深', '--panel-tint-plan: color-mix(in srgb, var(--accent) 11%, var(--panel));', tokensCss);
L.assertContains('暖桃分区底色加深', 'color-mix(in srgb, var(--gf-edge) 22%, var(--panel))', layoutCss);
(!layoutCss.includes('color-mix(in srgb, var(--gf-edge) 14%, var(--panel))') ? L.ok : L.bad)('暖桃分区不再用 14% 淡底', '仍含 14%');

L.assertContains('折叠正文用主文字色', '.zone { margin-top: 8px; color: var(--ink); }', featuresCss);
L.assertContains('摘要悬停保持主文字色', 'details summary:hover {\n    color: var(--ink);\n  }', featuresCss);
L.assertContains('分区摘要悬停保持主文字色', '.zone>summary:hover{background:color-mix(in srgb,var(--panel-strong) 70%,var(--ink) 5%);color:var(--ink);}', layoutCss);
(!/details summary:hover \{\s*color: var\(--accent\);/.test(featuresCss) ? L.ok : L.bad)('摘要悬停不再用浅强调色', '仍用 accent');

L.assertContains('收件箱标题用主文字色', '.ib-tt { font-weight: 700; color: var(--ink); }', featuresCss);
L.assertContains('收件箱计数用次文字色', '.ib-cnt { font-size: 13px; color: var(--ink-2); }', featuresCss);
L.assertContains('收件箱行标题用主文字色', '.ib-row.gf-row .gf-row-title { color: var(--ink); }', featuresCss);
(!/#inboxPanel[\s\S]{0,400}#8a93ab/.test(featuresCss) && !featuresCss.includes('.ib-cnt { font-size: 13px; color: var(--dim, #8a93ab); }') ? L.ok : L.bad)('收件箱计数不再回退冷灰', '仍含 #8a93ab');

L.assertContains('浅色输入底用面板色', "[data-mode='light'] .gf-input", formsCss);
L.assertContains('占位符用次文字色', 'color: var(--ink-2);', formsCss);
(!formsCss.includes('background: rgba(0, 0, 0, 0.22);') ? L.ok : L.bad)('输入框不再用深色半透明底', '仍含 rgba(0, 0, 0, 0.22)');

process.exit(L.summary('verify-v941') ? 1 : 0);
