/* v8.64：移动今日收口 + 捕捉无项目 + 洞察缩高 + AI 无子 Tab + 时间流单卡
   运行：node scripts/checks/verify-v864.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const mobCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/mobile.css'), 'utf8');

console.log('== v8.64 移动 UX ==');
L.assertFnContains('peach 移动藏旅程条', 'renderTodayJourneyBar', 'isPeachMobile()');
L.assertFnContains('快速捕捉极简', 'captureFieldsHtml', 'opts.minimal');
L.assertFnContains('捕捉弹窗 minimal', 'openQuickCaptureModal', 'minimal: true');
L.assertContains('时间流标题', 'peach-m-card--stream', uiJs);
L.assertNotContains('双今日安排头卡', 'peach-m-card--head-lite', uiJs);
L.assertContains('洞察缩高', 'min(22vh, 168px)', mobCss);
L.assertFnContains('nav 一致', 'switchView', 'const navOn = name');
{
  const aiStart = html.indexOf('id="view-ai"');
  const aiEnd = html.indexOf('</section>', aiStart);
  L.assertNotContains('AI 无子导航', 'ai-plan-subnav', html.slice(aiStart, aiEnd));
}

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 8.64 ? L.ok : L.bad)('版本 ≥ 8.64', '当前 ' + curV);

process.exit(L.summary('verify-v864') ? 1 : 0);