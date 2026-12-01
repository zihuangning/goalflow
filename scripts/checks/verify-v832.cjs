/* v8.32：移动端进度落底 + 今日更多排版 + 弹窗可滚到底
   运行：node scripts/checks/verify-v832.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const featCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/features.css'), 'utf8');
const mobCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/mobile.css'), 'utf8');
const layoutCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/layout.css'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');

console.log('== v8.32 核查 ==');

// 1) 进度脉搏仍在今日视图（v8.42 起改置顶；不再要求在 checklist 之后）
{
  const todaySec = html.slice(html.indexOf('id="view-today"'), html.indexOf('id="view-plan"'));
  const pulseAt = todaySec.indexOf('id="todayPulse"');
  const panelAt = todaySec.indexOf('id="todayPanel"');
  (pulseAt >= 0 ? L.ok : L.bad)('todayPulse 仍在今日视图', 'pulse@' + pulseAt);
  // v8.42：脉搏在执行面板之前（置顶）
  (pulseAt >= 0 && panelAt > pulseAt ? L.ok : L.bad)('todayPulse 在 todayPanel 之前（置顶）', 'pulse@' + pulseAt + ' panel@' + panelAt);
  // v8.35：progressChipFoot 去掉，叶子进度并入 todayPulse / 顶栏 chip
  L.assertNotContains('不再双写 progressChipFoot', 'id="progressChipFoot"', html);
  L.assertFnContains('renderProgress 不再写 foot', 'renderProgress', 'progressChip');
}

// 2) 更多区字段
L.assertContains('开始时间字段标签', '🕐 开始', uiJs);
L.assertContains('提醒字段块', 'today-time-field', uiJs);
L.assertContains('today-time-field 样式', '.today-time-field', layoutCss);
L.assertContains('移动更多两列 timing', 'grid-template-columns: 1fr 1fr', mobCss);
L.assertContains('移动删除通栏', '.today-row.expanded .today-del', mobCss);

// 3) 弹窗滚动钉脚
L.assertContains('modal-foot flex-shrink', 'flex-shrink: 0', featCss);
L.assertContains('modal-head flex-shrink', '.modal-head', featCss);
L.assertContains('wfm-body min-height 0', 'min-height: 0', featCss);
L.assertContains('po-body flex 可滚', '.po-body', featCss);
L.assertContains('移动取消 set-body max-height', 'set-body', featCss);
L.assertContains('≤900 弹窗可滚规则', 'max-height: none !important', featCss);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(String(curV) === '8.32' || +curV >= 8.32 ? L.ok : L.bad)('版本 ≥ 8.32', '当前 ' + curV);

process.exit(L.summary('verify-v832') ? 1 : 0);
