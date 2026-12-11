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
L.assertFnContains('peach 关注按钮', 'renderTodayAside', 'openFullAttentionPanel');
(ui.includes("closest('#sideTodayHub')) return") ? L.ok('抽屉不关汇总') : L.bad('抽屉不关汇总', ''));
(app.includes('openTodayScheduleHub()') && !app.includes("classList.contains('today-sub-hub')") ? L.ok('侧栏统一 toggle') : L.bad('侧栏统一 toggle', ''));

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 9.01 ? L.ok : L.bad)('版本 ≥ 9.01', '当前 ' + curV);

process.exit(L.summary('verify-v901') ? 1 : 0);