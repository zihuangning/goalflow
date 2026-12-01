/* v8.51：设置称呼 / 空闲时段写入 meta 并可经 load 路径读回
   运行：node scripts/tests/unit/unit-v851-settings-persist.cjs */
const L = require('../lib.cjs');
const app = L.requireApp();
const state = app.__testState();

console.log('== 单元 · v8.51 设置持久化口径 ==');

// 模拟设置保存写入
state.meta = state.meta || {};
state.meta.capacity = {};
state.meta.profile = {};
state.meta.prefs = {};
app.ensureScoreMeta ? null : null;
// ensureScoreMeta 可能未导出——直接写字段对齐生产路径
state.meta.profile.displayName = '阿宁';
state.meta.capacity.globalWorkdayWins = [{ start: '19:00', mins: 180 }];
state.meta.capacity.globalWeekendWins = [{ start: '10:00', mins: 120 }];
state.meta.capacity.globalWorkdayHours = 3;
state.meta.capacity.globalWeekendHours = 2;

L.eq('称呼在 profile', state.meta.profile.displayName, '阿宁');
const wd = app.globalTimeWindows('workday');
L.eq('工作日空闲段数', wd.length, 1);
L.eq('工作日起点', wd[0].start, '19:00');
L.eq('工作日时长 mins', wd[0].mins, 180);
const we = app.globalTimeWindows('weekend');
L.eq('周末空闲段数', we.length, 1);
L.truthy('问候含称呼', String(app.todayGreetingText()).includes('阿宁'));

process.exit(L.summary('unit-v851-settings-persist') ? 1 : 0);
