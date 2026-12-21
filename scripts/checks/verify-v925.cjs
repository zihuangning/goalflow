/* v9.25：时段文案、MIT 建议口径、弹窗 inert、main landmark、a11y 壳与 Agent 测试脚本
   运行：node scripts/checks/verify-v925.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const modelJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');
const appJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/app.js'), 'utf8');
const featuresCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/features.css'), 'utf8');
const layoutCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/layout.css'), 'utf8');
const mobileCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/mobile.css'), 'utf8');

console.log('== v9.25 时段与建议时刻 ==');
L.assertContains('function daypartCopy', 'function daypartCopy', uiJs);
L.assertContains('function proposedStartLabel', 'function proposedStartLabel', uiJs);
L.assertContains('function refreshDaypartChrome', 'function refreshDaypartChrome', uiJs);
L.assertFnContains('晨计划 part.ritualTitle', 'openRitualModal', 'daypartCopy()', uiJs);
L.assertContains('11 点前仍早安', "h < 11) return { hello: '早上好', ritualTitle: '早安 · 制订今日计划'", uiJs);
L.assertContains('export daypartCopy', 'daypartCopy', appJs);
L.assertContains('export proposedStartLabel', 'proposedStartLabel', appJs);
L.assertContains('wakeCheck 刷新时段', 'refreshDaypartChrome()', appJs);

console.log('\n== v9.25 弹窗 inert ==');
L.assertContains('function syncModalBackgroundInert', 'function syncModalBackgroundInert', modelJs);
L.assertContains('inert app-shell', "'.app-shell', '.mtab'", modelJs);
L.assertFnContains('openModalMask 同步 inert', 'openModalMask', 'syncModalBackgroundInert()', modelJs);

console.log('\n== v9.25 壳与 a11y CSS ==');
L.assertContains('main landmark', '<main class="main"', html);
L.assertContains('桌面藏标题 clip', 'clip-path:inset(50%)', layoutCss);
L.assertContains('弹窗 ghost ink-2', '.modal-foot .gf-btn--ghost', featuresCss);
L.assertContains('ghost color token', 'color: var(--ink-2)', featuresCss);
L.assertContains('移动弹窗脚栏', '.modal-foot .gf-btn', mobileCss);
L.assertContains('移动脚栏 44px', 'min-height: 44px', mobileCss);
L.assertContains('晨计划焦点 rtAdjust', "ritualFocus = '#rtAdjust'", uiJs);
L.assertContains('心情 aria-label', 'aria-label="${esc(name)}"', uiJs);

console.log('\n== v9.25 Agent 测试三件套（文档+脚本）==');
L.assertContains('agent-test-guardrails 文档', 'check-test-tampering.cjs',
  fs.readFileSync(path.join(L.ROOT, 'docs/dev/agent-test-guardrails.md'), 'utf8'));
fs.existsSync(path.join(L.ROOT, 'scripts/checks/check-test-tampering.cjs'))
  ? L.ok('check-test-tampering.cjs 存在')
  : L.bad('check-test-tampering.cjs 存在');

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 8 ? L.ok : L.bad)('index.html 版本一致 ×8（当前 ' + curV + '）', '实际 ' + vCount);
(parseFloat(curV) >= 9.25 ? L.ok : L.bad)('版本 ≥ 9.25', '当前 ' + curV);

console.log('\n== v9.25 Story（T-15/T-16）==');
['story-journey-a11y-v925-ritual.json', 'story-journey-a11y-v925-evening.json'].forEach((f) => {
  fs.existsSync(path.join(L.ROOT, 'scripts/qa/stories', f))
    ? L.ok('Story ' + f)
    : L.bad('Story ' + f);
});

process.exit(L.summary('verify-v925') ? 1 : 0);