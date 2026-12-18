/* 从 .bak-before-v921（或当前文件）重建 mobile.css：
   - 去掉所有顶层 @media (max-width: 900px)
   - 保留触屏基线 / ≤480 / 始终生效模块
   - 文末唯一四分区：壳 / 今日流 / 弹窗 / 画布
   运行：node scripts/tools/reorg-mobile-css.cjs */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const FILE = path.join(ROOT, 'assets/css/components/mobile.css');
const BAK = FILE + '.bak-before-v921';
const src = fs.existsSync(BAK) ? fs.readFileSync(BAK, 'utf8') : fs.readFileSync(FILE, 'utf8');
if (!fs.existsSync(BAK)) fs.writeFileSync(BAK, fs.readFileSync(FILE, 'utf8'));

function extractTopLevelMedia900(s) {
  const needle = '@media (max-width: 900px)';
  const blocks = [];
  let i = 0;
  while (i < s.length) {
    const idx = s.indexOf(needle, i);
    if (idx < 0) break;
    const brace = s.indexOf('{', idx);
    let depth = 0;
    let j = brace;
    for (; j < s.length; j++) {
      if (s[j] === '{') depth++;
      else if (s[j] === '}') {
        depth--;
        if (!depth) { j++; break; }
      }
    }
    blocks.push({ start: idx, end: j, body: s.slice(brace + 1, j - 1) });
    i = j;
  }
  return blocks;
}

function splitRules(body) {
  const rules = [];
  let i = 0;
  const n = body.length;
  while (i < n) {
    while (i < n && /\s/.test(body[i])) i++;
    if (i >= n) break;
    if (body.startsWith('/*', i)) {
      const end = body.indexOf('*/', i + 2);
      rules.push({ type: 'comment', text: body.slice(i, end < 0 ? n : end + 2) });
      i = end < 0 ? n : end + 2;
      continue;
    }
    if (body.startsWith('@media', i)) {
      const brace = body.indexOf('{', i);
      let depth = 0;
      let j = brace;
      for (; j < n; j++) {
        if (body[j] === '{') depth++;
        else if (body[j] === '}') {
          depth--;
          if (!depth) { j++; break; }
        }
      }
      rules.push({ type: 'nested-media', text: body.slice(i, j) });
      i = j;
      continue;
    }
    const brace = body.indexOf('{', i);
    if (brace < 0) {
      rules.push({ type: 'other', text: body.slice(i) });
      break;
    }
    let depth = 0;
    let j = brace;
    for (; j < n; j++) {
      if (body[j] === '{') depth++;
      else if (body[j] === '}') {
        depth--;
        if (!depth) { j++; break; }
      }
    }
    rules.push({ type: 'rule', sel: body.slice(i, brace).trim(), text: body.slice(i, j) });
    i = j;
  }
  return rules;
}

function classify(sel, text) {
  const t = (sel || '') + '\n' + (text || '');
  if (/\.modal|search-modal|\.gs-x|\.mh-x|modal-mask|\.modal-head|\.modal\b/.test(t)) return 'modal';
  if (/canvas|quad-|viewbar|zoombar|\.cal-|rhythm|#diagram|view-insights|sankey|\.kb-|heatmap|\.hs-|\.ht-|spacer-min|#btnFitWidth|fit-width/.test(t)) return 'canvas';
  if (/today-|peach-m-|peach-energy|peach-mit|peach-exec|peach-timeline|peach-top|peach-sec|peach-slots|peach-proj|thub-|\.pth-|#today|mit-|hero|#hero|habit-|cap-zero|\.nlabel|peachToday|inboxCapture|today-pulse|peach-aside|peach-t-|wfm-|#peachExec|peach-nav|peach-body|peach-side/.test(t)) return 'today';
  if (/\[data-theme=['"]peach['"]\]/.test(t)) {
    if (/modal/.test(t)) return 'modal';
    if (/canvas|insights|quad|viewbar/.test(t)) return 'canvas';
    return 'today';
  }
  return 'shell';
}

const blocks = extractTopLevelMedia900(src);
const allRules = { shell: [], today: [], modal: [], canvas: [] };
const order = ['shell', 'today', 'modal', 'canvas'];

for (const b of blocks) {
  const rules = splitRules(b.body);
  let pending = [];
  for (const r of rules) {
    if (r.type === 'comment') { pending.push(r.text); continue; }
    const sec = r.type === 'nested-media'
      ? (/peach|today|wfm/.test(r.text) ? 'today' : 'shell')
      : classify(r.sel, r.text);
    if (pending.length) { allRules[sec].push(...pending); pending = []; }
    allRules[sec].push(r.text);
  }
  if (pending.length) allRules.shell.push(...pending);
}

// Strip top-level 900 blocks; also drop orphaned section headers that only introduced those blocks
let scaffold = '';
let cursor = 0;
for (const b of blocks) {
  let gap = src.slice(cursor, b.start);
  // trim trailing banner comments that sat immediately above the media block
  gap = gap.replace(/(?:\n|^)\/\* =+\s*\n[\s\S]*?\n\s*=+ \*\/\s*$/m, '\n');
  scaffold += gap;
  cursor = b.end;
}
scaffold += src.slice(cursor);
scaffold = scaffold.replace(/\n{3,}/g, '\n\n').trim() + '\n\n';

const titles = {
  shell: '壳（app-shell / 顶栏 / 抽屉 / mtab / 字号触控基线）',
  today: '今日流（清单 / 时间轴 / peach 移动卡 / 汇总）',
  modal: '弹窗（modal / 搜索 / 关闭触控）',
  canvas: '画布（洞察 / 四象限 / 日历 / canvas-wrap）',
};

let bundle = '';
bundle += '/* ============================================================\n';
bundle += '   ≤900px 分区真源（v9.21）— 全文件仅此四处 max-width:900\n';
bundle += '   新补丁写入对应分区；禁止在文末或其他位置再开 900 块。\n';
bundle += '   分区：壳 / 今日流 / 弹窗 / 画布（独立手机布局，非桌面挤窄）\n';
bundle += '   ============================================================ */\n';
for (const key of order) {
  const body = allRules[key].join('\n');
  if (!body.trim()) continue;
  bundle += '\n/* ---- ' + titles[key] + ' ---- */\n';
  bundle += '@media (max-width: 900px) {\n';
  bundle += body.replace(/\n+$/, '') + '\n';
  bundle += '}\n';
}

const header = `/**
 * 移动端 / 触屏（独立手机布局，非桌面挤窄）
 * v9.21：≤900px 合并为文末四分区 — 壳 / 今日流 / 弹窗 / 画布。
 * 新补丁进对应 @media；禁止再开 max-width:900 块。
 * 另保留：触屏基线 (hover:none) · 超窄 ≤480 · 分区外始终生效的模块增强（Hero/AI 等）。
 * 加载顺序：main.css @import 链最后，覆盖桌面规则。
 */

`;

let out = header + scaffold.replace(/^\/\*\*[\s\S]*?\*\/\s*/, '') + bundle;
out = out.replace(/\n{3,}/g, '\n\n');
fs.writeFileSync(FILE, out);

const top900 = [];
{
  const needle = '@media (max-width: 900px)';
  let i = 0;
  while (i < out.length) {
    const idx = out.indexOf(needle, i);
    if (idx < 0) break;
    // count only top-level: brace depth from start of file... approximate: not inside another {
    const before = out.slice(0, idx);
    const open = (before.match(/{/g) || []).length;
    const close = (before.match(/}/g) || []).length;
    if (open === close) top900.push(idx);
    const brace = out.indexOf('{', idx);
    let depth = 0; let j = brace;
    for (; j < out.length; j++) {
      if (out[j] === '{') depth++;
      else if (out[j] === '}') { depth--; if (!depth) { j++; break; } }
    }
    i = j;
  }
}
console.log('OK top-level 900:', top900.length);
for (const k of order) console.log(' ', k, allRules[k].length);
console.log('lines', out.split(/\n/).length);
