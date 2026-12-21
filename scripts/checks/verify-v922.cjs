/* v9.22：输入法回车、标准滚动条、toSorted / Object.groupBy、清空节点改 replaceChildren
   运行：node scripts/checks/verify-v922.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/features.css'), 'utf8');
const ui = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const model = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');
const scheduler = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-scheduler.js'), 'utf8');
const workflow = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-workflow.js'), 'utf8');

console.log('== v9.22 平台写法 ==');

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 9.22 ? L.ok : L.bad)('版本 ≥ 9.22', '当前 ' + curV);

L.assertContains('submitOnEnter', 'function submitOnEnter', ui);
L.assertContains('组词 isComposing', 'e.isComposing || e.keyCode === 229', ui);
L.assertNotContains('树编辑回车直提', "if (e.key === 'Enter') { e.preventDefault(); inp.blur(); }", ui);
L.assertNotContains('聊天回车直发', "if (e.key === 'Enter') send()", ui);

const colors = (css.match(/scrollbar-color: var\(--scrollbar-thumb\)/g) || []).length;
(colors >= 4 ? L.ok : L.bad)('四组 scrollbar-color', '实际 ' + colors);
const supports = (css.match(/@supports not \(scrollbar-color: auto\)/g) || []).length;
(supports >= 4 ? L.ok : L.bad)('四组滚动条 WebKit 回退', '实际 ' + supports);

L.assertNotContains('model slice().sort', '.slice().sort(', model);
L.assertNotContains('scheduler slice().sort', '.slice().sort(', scheduler);
L.assertNotContains('ui slice().sort', '.slice().sort(', ui);
L.assertContains('习惯分组 Object.groupBy', 'Object.groupBy(habitPool', ui);
L.assertNotContains('model 空 innerHTML', ".innerHTML = ''", model);
L.assertNotContains('ui 空 innerHTML', ".innerHTML = ''", ui);
L.assertContains('遮罩仍是自有弹层', 'if (e.target === overlay) close()', model);
L.assertContains('存档仍走 JSON 拷贝', 'JSON.parse(JSON.stringify', ui + workflow);

process.exit(L.summary('verify-v922') ? 1 : 0);
