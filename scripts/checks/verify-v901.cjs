/* v9.01：今日汇总 toggle + 查看全部关注弹窗 */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
const ui = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const app = fs.readFileSync(path.join(L.ROOT, 'assets/js/app.js'), 'utf8');
const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const unit = fs.readFileSync(path.join(L.ROOT, 'scripts/tests/unit/unit-v901-hub-toggle.cjs'), 'utf8');

console.log('== v9.01 今日汇总 / 关注区 ==');
L.assertContains('unit toggle', 'app.openTodayScheduleHub()', unit);
L.assertContains('story hub toggle', 'openTodayHub', fs.readFileSync(path.join(L.ROOT, 'scripts/qa/stories/story-t03-hub-toggle.json'), 'utf8'));
L.assertContains('story 关注弹窗', 'peachExpandAttn', fs.readFileSync(path.join(L.ROOT, 'scripts/qa/stories/story-journey-attention-full.json'), 'utf8'));
L.assertFnContains('汇总 toggle', 'openTodayScheduleHub', "_todaySubview === 'hub'");
L.assertFnContains('关注弹窗', 'openFullAttentionPanel', 'openAttentionPanelModal');
L.assertFnContains('移动关注卡接入共用交互', 'fillTodayMobileStream', 'bindPeachAttention(mobile)');
L.assertFnContains('peach 关注按钮', 'bindPeachAttention', 'openFullAttentionPanel');
L.assertFnContains('关注卡直接定位收件箱', 'bindPeachAttention', 'revealInboxClarify');
L.assertFnNotContains('澄清不得重开关注摘要', 'revealInboxClarify', 'openAttentionPanelModal');
L.assertFnContains('移动汇总立即收起抽屉', 'bindAppShell', "if (e.target.closest('#sideTodayHub')) { close(); return; }", ui);
L.assertContains('侧栏统一 toggle 并允许冒泡', "bindRit('sideTodayHub', () => openTodayScheduleHub())", app);
L.assertNotContains('侧栏不另判汇总状态', "classList.contains('today-sub-hub')", app);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 9.01 ? L.ok : L.bad)('版本 ≥ 9.01', '当前 ' + curV);

process.exit(L.summary('verify-v901') ? 1 : 0);