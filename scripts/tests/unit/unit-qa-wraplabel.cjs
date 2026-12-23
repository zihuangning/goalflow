/* Regression: ISSUE-003 — 桑基标签超过两行时必须省略，不能静默截断
   Found by /qa on 2026-12-23
   Report: .gstack/qa-reports/qa-report-127-0-0-1-2026-12-23.md
   运行：node scripts/tests/unit/unit-qa-wraplabel.cjs */
const L = require('../lib.cjs');
const app = L.requireApp();

console.log('== QA 单元 · wrapLabel ==');

L.eq('短标题单行', app.wrapLabel('销售方法'), ['销售方法']);
L.eq('空标题仍给一行', app.wrapLabel(''), ['']);
L.eq('刚好 13 字不折行', app.wrapLabel('一二三四五六七八九十一二三'), ['一二三四五六七八九十一二三']);
L.eq('14 字折成两行', app.wrapLabel('一二三四五六七八九十一二三四'), ['一二三四五六七八九十一二三', '四']);

const long = '目标：2026 年实现月入 5 万，建立可持续的销售体系';
const wrapped = app.wrapLabel(long);
L.eq('超长标题只保留两行', wrapped.length, 2);
L.truthy('超长第二行以省略号收尾', /…$/.test(wrapped[1]));
L.truthy('省略后第二行不超过 13 字', wrapped[1].length <= 13);
L.truthy('第一行仍是原文开头', long.startsWith(wrapped[0]));

process.exit(L.summary('unit-qa-wraplabel') ? 1 : 0);
