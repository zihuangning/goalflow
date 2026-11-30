/* v8.12 仪式历史 —— 常驻字符串核查。
   周计划 / 晚回顾 / 晨计划 / 周期回顾四处仪式记录统一可查：
   ① meta.morningPlans 新存储（ensureScoreMeta 兜底）
   ② 晨计划打开即快照留痕（闹钟弹出/手动打开都算），同日重开只刷新
   ③ 评分聚合抽 summarizeScoreEntries/scoreForDk（todayScore 委托，历史按任意 dk 复用同口径）
   ④ 聚合纯函数 historyMorningDays/historyEveningDays/historyWeekPlans/historyReviews + dkWeekLabel
   ⑤ openHistory / renderHistoryView 页内四 tab（v8.34 起不再弹窗；大石头履约 v8.36 起快照优先，否则 live）
   ⑥ 入口：侧栏 sideHistory + #view-history 页面（v8.35 起闹钟条不再重复历史入口）
   ⑦ 样式 .his-* + module.exports 导出（unit-history 真 require）
   注：v8.11 是并行会话的「排期纠偏 + 容量口径」（verify-v811.cjs），本特性顺延 v8.12。
   运行：node scripts/checks/verify-v812.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/features.css'), 'utf8');

console.log('== v8.12 核查 ==');

// ① 存储兜底
L.assertFnContains('ensureScoreMeta 兜底 morningPlans', 'ensureScoreMeta', 'state.meta.morningPlans = {};');

// ② 晨计划快照
L.assertFnContains('晨计划打开即快照', 'openRitualModal', 'state.meta.morningPlans[dk] = {');
L.assertFnContains('快照含 MIT 与预选标记', 'openRitualModal', 'pre: !!preMit');
L.assertFnContains('快照含清单/容量/待确认', 'openRitualModal', 'poolN: pool.length, est: d.est, cap: d.cap, pendN: pendings.length');
L.assertFnContains('快照注释说明语义', 'openRitualModal', '仪式历史');

// ③ 评分聚合抽取（同口径复用）
L.assertFnContains('summarizeScoreEntries 纯函数聚合', 'summarizeScoreEntries', 'grade: scoreGrade(total)');
L.assertFnContains('scoreForDk 按 dk 读 scoreLog', 'scoreForDk', 'state.meta.scoreLog[dk]');
L.assertFnContains('todayScore 委托 scoreForDk', 'todayScore', 'return scoreForDk(dateKey());');
L.assertFnNotContains('todayScore 不再自带聚合', 'todayScore', 'reduce(');

// ④ 聚合纯函数
L.assertFnContains('historyMorningDays 倒序', 'historyMorningDays', '.sort().reverse()');
L.assertFnContains('historyEveningDays 并集三日志', 'historyEveningDays', '[meta.scoreLog, meta.dayNotes, meta.goodThings]');
L.assertFnContains('historyEveningDays 回收 eveningDispo 日期前缀', 'historyEveningDays', "split('|')[0]");
L.assertFnContains('historyEveningDays 处置计数三态', 'historyEveningDays', 'continue: 0, defer: 0, drop: 0');
L.assertFnContains('historyWeekPlans 读 weekPlans', 'historyWeekPlans', 'meta.weekPlans');
L.assertFnContains('historyWeekPlans committedAt 回落 savedAt', 'historyWeekPlans', 'plan.committedAt || plan.savedAt');
L.assertFnContains('historyReviews 合并三周期存储', 'historyReviews', 'REVIEW_STORE');
L.assertFnContains('historyReviews 按 savedAt 倒序', 'historyReviews', 'localeCompare');
L.assertFnContains('dkWeekLabel 输出周几', 'dkWeekLabel', "'日一二三四五六'");

// ⑤ 页面渲染（v8.34：弹窗 → 整页；内容断言仍落在 historyTabBodyHtml / openHistory）
L.assertFnContains('历史内容挂 historyPageBody', 'renderHistoryView', "getElementById('historyPageBody')");
L.assertFnContains('openHistory 切到 history 视图', 'openHistory', "switchView('history')");
L.assertFnContains('openHistory/tab 内容含 data-htab', 'renderHistoryView', 'data-htab');
L.assertFnContains('历史大石头履约快照优先否则 live', 'historyTabBodyHtml', 'rockDoneFromSnapOrLive');
L.assertFnContains('历史已移除石头标注', 'historyTabBodyHtml', '已从树移除');
L.assertFnContains('晨计划空态引导', 'historyTabBodyHtml', '还没有晨计划记录');
L.assertFnContains('晚回顾展示三件好事', 'historyTabBodyHtml', 'his-goods');
L.assertFnContains('回顾仪式问答折叠', 'historyTabBodyHtml', 'his-qa');
L.assertFnContains('closeHistory 离开历史页', 'closeHistory', "switchView('today')");

// ⑥ 入口
L.assertContains('侧栏历史按钮', 'id="sideHistory"', html);
L.assertContains('历史整页容器', 'id="view-history"', html);
L.assertContains('历史页 body', 'id="historyPageBody"', html);
L.assertContains('bindRit 绑 sideHistory', "bindRit('sideHistory', () => openHistory());");
L.assertNotContains('闹钟条不再重复历史入口', 'id="btnHistory"', html);

// ⑦ 样式 + 导出
L.assertContains('his-day 卡片样式', '.his-day {', css);
L.assertContains('his-live 进行中标记样式', '.his-live {', css);
L.assertContains('his-quote 引用样式', '.his-quote {', css);
L.assertContains('导出 summarizeScoreEntries', 'summarizeScoreEntries,');
L.assertContains('导出 historyEveningDays', 'historyEveningDays,');
L.assertContains('导出 openHistory', 'openHistory,');

process.exit(L.summary('verify-v812') ? 1 : 0);
