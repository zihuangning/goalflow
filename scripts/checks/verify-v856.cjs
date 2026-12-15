/* v8.56：本周重点文案（去「大石头」用户可见）+ 模块同色系 panel-tint
   运行：node scripts/checks/verify-v856.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const tokensCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/tokens.css'), 'utf8');
const layoutCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/layout.css'), 'utf8');

console.log('== v8.56 本周重点文案（v9.04 内联 #weekPlanPanel） ==');
L.assertContains('周计划标题', '周计划 · 本周重点', uiJs);
L.assertContains('周计划下一步', '下一步：写承诺', uiJs);
L.assertContains('今日条标签', '本周重点 ${doneCount}/${plan.rocks.length}', uiJs);
L.assertContains('空态标题', "title: '本周重点还没定'", uiJs);
L.assertContains('晨间提示', '先选本周重点', uiJs);
L.assertContains('承诺卡重点', '件重点：', uiJs);
// 用户可见串不得再出现「大石头」（允许注释里保留术语）
const uiNoComment = uiJs
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\/\/[^\n]*/g, '');
(!uiNoComment.includes('大石头') ? L.ok : L.bad)(
  'gf-ui 用户串无「大石头」',
  uiNoComment.includes('大石头') ? '仍有用户可见「大石头」' : 'ok'
);

console.log('\n== v8.56 panel-tint ==');
L.assertContains('tint 变量 focus', '--panel-tint-focus:', tokensCss);
L.assertContains('tint 变量 rocks', '--panel-tint-rocks:', tokensCss);
L.assertContains('tint 变量 insight', '--panel-tint-insight:', tokensCss);
L.assertContains('MIT 用 focus', 'var(--panel-tint-focus)', layoutCss);
L.assertContains('执行用 exec', 'var(--panel-tint-exec)', layoutCss);
L.assertContains('习惯用 habit', 'var(--panel-tint-habit)', layoutCss);
L.assertContains('规划用 plan', 'var(--panel-tint-plan)', layoutCss);
L.assertContains('洞察用 insight', 'var(--panel-tint-insight)', layoutCss);
L.assertContains('AI 用 ai', 'var(--panel-tint-ai)', layoutCss);
L.assertContains('历史用 history', 'var(--panel-tint-history)', layoutCss);
L.assertContains('石头条用 rocks', 'var(--panel-tint-rocks)', layoutCss);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 8.56 ? L.ok : L.bad)('版本 ≥ 8.56', '当前 ' + curV);

process.exit(L.summary('verify-v856') ? 1 : 0);
