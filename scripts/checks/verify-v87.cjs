/* v8.7 四项修复 —— 常驻字符串核查。
   ① 选模板也进 AI 分析（除非模板自带 date/start 具体时间）：templateHasSchedule + 合成目标文本
   ② 今日视图项目过滤：持久化，只影响执行清单，不改变全局 MIT
   ③ 今日执行混入明天任务：todayExecutionPoolFor 最前排除 planDate > 今天的节点
   ④ 顶栏计数口径：renderAppTitle 改 todayAggregatedPool + executionLog 完成数（原只算当前项目且 done 恒 0）
   运行：node scripts/checks/verify-v87.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const features = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/features.css'), 'utf8');
const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const modelJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');

console.log('== v8.7 核查 ==');

// ① 模板 × AI
L.assertFnContains('templateHasSchedule 存在（递归查 children）', 'templateHasSchedule', 'walk(t.children)');
L.assertFnContains('模板自带时间直接套用', 'openWorkflowMetaModal', 'if (templateHasSchedule(tpl)) { applyWorkflowTemplate(tpl, meta); return; }');
L.assertFnContains('模板无描述合成目标文本', 'openWorkflowMetaModal', '模板骨架（可按需调整）');
L.assertFnContains('模板走 AI 带兜底', 'openWorkflowMetaModal', 'autoDecomposeGoal(goalText, meta, { fallbackTpl: tpl })');
L.assertContains('弹窗模板区提示 AI 分解', '创建时 AI 按模板方向分解');

// ② 工作流过滤
L.assertFnContains('_wfOnly 持久化写入', 'setTodayWfFilter', "localStorage.setItem('goalflow.todayWfOnly'");
L.assertFnContains('默认回落 active 项目', 'todayWfFilterId', 'state.activeWorkflowId');
L.assertFnContains('toggleTodayWfOnly 写过滤', 'toggleTodayWfOnly', 'setTodayWfFilter');
L.assertFnContains('toggleTodayWfOnly 触发重渲染', 'toggleTodayWfOnly', 'afterChange()');
L.assertFnContains('全局 MIT 候选不受项目过滤', 'heroGlobalCandidates', 'todayAggregatedPool({ respectFilter: false })');
L.assertFnContains('全项目排期池不受项目过滤', 'todaySchedulePoolAll', 'todayAggregatedPool({ respectFilter: false })');
L.assertFnContains('项目筛选仅应用于执行清单', 'renderTodayPanel', 'poolFull.filter(ent => !todayWfFilterBlocks(ent.wfId))');
L.assertFnContains('MIT 从未筛选的完整池读取', 'renderTodayPanel', 'resolveTodayStreamMit(poolFull)');
L.assertFnContains('聚合池按调用方口径过滤', 'todayAggregatedPool', "const filter = respectFilter ? todayWfFilterId() : '';");
L.assertFnContains('全局预算计算后再过滤结果', 'todayAggregatedPool', 'return filter ? out.filter(ent => ent.wfId === filter) : out;');
L.assertNotContains('无头部过滤开关（v8.72+ 默认单项目）', 'todayWfOnlyBtn', html);
L.assertFnContains('点项目只 set 不清', 'toggleTodayWfFilter', 'setTodayWfFilter(wfId)', uiJs);
L.assertContains('开关样式（历史）', '.today-wfonly.on', features);

// ③ planDate 未来排除
L.assertFnContains('今日池排除未来 planDate', 'todayExecutionPoolFor', "if (pdk && pdk > dateKey()) return false;");
L.assertFnContains('排除判断在其他纳入条款之前', 'todayExecutionPoolFor', '拉回今天，表现为「今日执行混进明天/后天的任务且没有时间」');
L.assertFnContains('成功提醒只数有 time 的叶子', 'insertAITasks', 'collected.filter(n => n.time && !parents.has(n.id)).length');

// ④ 顶栏计数口径
L.assertFnContains('顶栏和进度条共用计数', 'renderAppTitle', 'todayProgressCounts()');
L.assertFnContains('顶栏用全局汇总池', 'todayProgressCounts', 'todayAggregatedPool({ respectFilter: false })');
L.assertFnContains('完成数与历史同源', 'todayProgressCounts', 'completionByDay()[dateKey()]');
L.assertFnNotContains('顶栏不再只算当前项目', 'renderAppTitle', 'pool = todayExecutionPoolFor(state.nodes)');
L.assertFnNotContains('顶栏完成数不再恒 0', 'renderAppTitle', 'pool.filter(n => n.done)');

process.exit(L.summary('verify-v87') ? 1 : 0);
