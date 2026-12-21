/* v9.25：问候和晨计划文案跟随时段；建议时刻不写成已经排上
   运行：node scripts/tests/unit/unit-v925-daypart.cjs */
const L = require('../lib.cjs');
const app = L.requireApp();

console.log('== 单元 · v9.25 时段文案 ==');

L.eq('上午仍是早安', app.daypartCopy(8).ritualTitle, '早安 · 制订今日计划');
L.eq('上午保持按钮', app.daypartCopy(8).keepLabel, '保持计划，开始一天');
L.eq('晚上标题', app.daypartCopy(18).ritualTitle, '晚上好 · 确认今日计划');
L.eq('晚上不再说开始一天', app.daypartCopy(18).keepLabel, '保持计划，按这个做');
L.eq('晚上问候', app.daypartCopy(18).hello, '晚上好');
L.eq('中午标题', app.daypartCopy(12).ritualTitle, '中午 · 确认今日计划');
L.eq('中午保持', app.daypartCopy(12).keepLabel, '保持计划，继续今天');
L.eq('下午标题', app.daypartCopy(16).ritualTitle, '下午好 · 确认今日计划');
L.eq('下午问候', app.daypartCopy(16).hello, '下午好');
L.eq('已保存时刻', app.proposedStartLabel('09:00', '18:17'), '🕐 09:00');
L.eq('建议时刻尚未写入', app.proposedStartLabel('', '18:17'), '尚未写入，确认后排到 18:17');
L.eq('没有建议仍提示未排', app.proposedStartLabel('', ''), '⚠ 未排开始');

process.exit(L.summary('unit-v925-daypart') ? 1 : 0);
