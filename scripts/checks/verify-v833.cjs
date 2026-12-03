/* v8.33：洞察滚动减卡顿 + 桑基图例「?」+ 移动规划并入 AI
   运行：node scripts/checks/verify-v833.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const featCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/features.css'), 'utf8');
const mobCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/mobile.css'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const appJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/app.js'), 'utf8');

console.log('== v8.33 核查 ==');

// 1) 洞察：取消图区纵向嵌套滚动
L.assertContains('移动 canvas 禁纵向滚动', 'overflow-y: hidden', mobCss);
L.assertContains('fit 模式 touch-action', 'touch-action: manipulation', mobCss);
L.assertFnContains('切洞察默认适应宽度', 'ensureMobileCanvasFit', 'classList.add(\'fit\')');
L.assertContains('init 绑 ensureMobileCanvasFit', 'ensureMobileCanvasFit()', appJs);

// 2) 图例 → ?
L.assertContains('帮助按钮', 'id="btnCanvasHelp"', html);
L.assertContains('帮助弹层', 'id="canvasHelpPop"', html);
L.assertContains('弹层内图例', 'canvasHelpPop', html);
L.assertContains('canvas-help-btn 样式', '.canvas-help-btn', featCss);
L.assertContains('canvas-help-pop 样式', '.canvas-help-pop', featCss);
L.assertFnContains('bindCanvasHelp', 'bindCanvasHelp', 'btnCanvasHelp');
L.assertContains('init 绑 canvas help', 'bindCanvasHelp()', appJs);
L.assertNotContains('不再常驻 legend-details', 'legend-details', html);

// 3) 规划并入 AI（移动）
L.assertContains('规划页子导航', 'data-ai-plan="plan"', html);
// v8.64：底栏五键外置；AI 页不再嵌规划子 Tab
{
  const aiStart = html.indexOf('id="view-ai"');
  const aiEnd = html.indexOf('</section>', aiStart);
  const aiSec = aiStart >= 0 ? html.slice(aiStart, aiEnd) : '';
  L.assertNotContains('AI 页无子导航', 'ai-plan-subnav', aiSec);
}
L.assertNotContains('AI 页不再重复开规划按钮', 'id="aiOpenPlan"', html);
L.assertContains('ai-plan-subnav 样式', '.ai-plan-subnav', mobCss);
L.assertFnContains('底栏与视图一致', 'switchView', 'const navOn = name');
L.assertNotContains('规划不再偷亮 AI', "name === 'plan') ? 'ai'", uiJs);
L.assertFnContains('syncAiPlanSubnav', 'syncAiPlanSubnav', 'dataset.aiPlan');
L.assertContains('init 绑子导航', 'bindAiPlanSubnav()', appJs);
// 底栏：v8.55 五键（今日|规划|捕捉|洞察|AI）
{
  const mtab = html.slice(html.indexOf('class="mtab"'), html.indexOf('</nav>', html.indexOf('class="mtab"')));
  L.assertContains('mtab 有规划', 'data-nav="plan"', mtab);
  L.assertContains('mtab 有 AI', 'data-nav="ai"', mtab);
  L.assertContains('mtab 有洞察', 'data-nav="insights"', mtab);
  L.assertContains('mtab 捕捉', 'id="mtabCapture"', mtab);
}
// 桌面 rail 仍保留规划
L.assertContains('rail 仍有规划', 'data-nav="plan"', html);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(String(curV) === '8.33' || +curV >= 8.33 ? L.ok : L.bad)('版本 ≥ 8.33', '当前 ' + curV);

process.exit(L.summary('verify-v833') ? 1 : 0);
