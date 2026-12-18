/* v9.21：mobile.css ≤900 四分区（壳 / 今日流 / 弹窗 / 画布）
   运行：node scripts/checks/verify-v921.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const mobileCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/mobile.css'), 'utf8');

console.log('== v9.21 mobile.css 四分区 ==');

L.assertContains('文件头 v9.21', 'v9.21', mobileCss);
L.assertContains('分区真源注释', '仅此四处 max-width:900', mobileCss);
L.assertContains('壳分区', '---- 壳（', mobileCss);
L.assertContains('今日流分区', '---- 今日流（', mobileCss);
L.assertContains('弹窗分区', '---- 弹窗（', mobileCss);
L.assertContains('画布分区', '---- 画布（', mobileCss);

// 顶层 @media (max-width: 900px) 恰好 4 个
const needle = '@media (max-width: 900px)';
let i = 0;
let top = 0;
while (i < mobileCss.length) {
  const idx = mobileCss.indexOf(needle, i);
  if (idx < 0) break;
  const before = mobileCss.slice(0, idx);
  const open = (before.match(/{/g) || []).length;
  const close = (before.match(/}/g) || []).length;
  if (open === close) top++;
  const brace = mobileCss.indexOf('{', idx);
  let depth = 0;
  let j = brace;
  for (; j < mobileCss.length; j++) {
    if (mobileCss[j] === '{') depth++;
    else if (mobileCss[j] === '}') {
      depth--;
      if (!depth) { j++; break; }
    }
  }
  i = j;
}
(top === 4 ? L.ok : L.bad)('顶层 max-width:900 恰好 4 处', '实际 ' + top);

L.assertContains('触屏基线仍独立', '@media (hover: none) and (pointer: coarse)', mobileCss);
L.assertContains('超窄 480 仍保留', '@media (max-width: 480px)', mobileCss);
L.assertContains('peach 今日卡仍在', '.peach-m-card', mobileCss);
L.assertContains('hub 防溢出仍在', "[data-theme='peach'] .today-hub-panel", mobileCss);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 9.21 ? L.ok : L.bad)('版本 ≥ 9.21', '当前 ' + curV);

process.exit(L.summary('verify-v921') ? 1 : 0);
