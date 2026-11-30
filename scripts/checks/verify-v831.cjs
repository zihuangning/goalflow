/* v8.31：Skip 换一批 / Cmd+K 增强 / 目标链 / 日时间轴 / 休息提醒 / 收件箱保鲜
   运行：node scripts/checks/verify-v831.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const featCss = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/features.css'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const modelJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');
const appJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/app.js'), 'utf8');

console.log('== v8.31 核查 ==');

L.assertContains('skipTodayCandidate', 'function skipTodayCandidate(', modelJs);
L.assertContains('filterUnskippedCandidates', 'function filterUnskippedCandidates(', modelJs);
L.assertContains('ancestorChainIds', 'function ancestorChainIds(', modelJs);
L.assertContains('expireStaleInbox', 'function expireStaleInbox(', modelJs);
L.assertContains('buildDayTimelineBlocks', 'function buildDayTimelineBlocks(', modelJs);
L.assertContains('restMinutesForPomo', 'function restMinutesForPomo(', modelJs);
L.assertContains('todaySkips meta 默认', 'todaySkips', modelJs);
L.assertContains('prefs.restRemind 默认', 'restRemind', modelJs);
L.assertContains('prefs.inboxFreshDays 默认', 'inboxFreshDays', modelJs);

L.assertContains('skipTodayMit UI', 'function skipTodayMit(', uiJs);
L.assertFnContains('syncTop 过滤跳过', 'syncTop', 'filterUnskippedCandidates');
L.assertContains('换一批按钮', 'btnSkipMit', uiJs);
L.assertContains('searchAll', 'function searchAll(', uiJs);
L.assertContains('搜索 →今天', 'gs-today', uiJs);
L.assertContains('chainFocusIdSet', 'function chainFocusIdSet(', uiJs);
L.assertContains('chainBreadcrumbHtml', 'function chainBreadcrumbHtml(', uiJs);
L.assertContains('renderTodayTimelineHtml', 'function renderTodayTimelineHtml(', uiJs);
L.assertContains('offerPomoRest', 'function offerPomoRest(', uiJs);
L.assertContains('finishPomo 调休息', 'offerPomoRest', modelJs);
L.assertFnContains('afterChange 保鲜', 'afterChange', 'expireStaleInbox');
L.assertContains('设置休息开关', 'setRestRemind', uiJs);
L.assertContains('设置保鲜天数', 'setInboxFresh', uiJs);

L.assertContains('CSS mit-skip', '.mit-skip', featCss);
L.assertContains('CSS chain-dim', '.today-row.chain-dim', featCss);
L.assertContains('CSS timeline', '.today-timeline', featCss);
L.assertContains('CSS tl-block', '.tl-block', featCss);

L.assertContains('app exports skipTodayCandidate', 'skipTodayCandidate', appJs);
L.assertContains('app exports expireStaleInbox', 'expireStaleInbox', appJs);
L.assertContains('app exports searchAll', 'searchAll', appJs);
L.assertContains('app exports buildDayTimelineBlocks', 'buildDayTimelineBlocks', appJs);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
const vCount = (html.match(new RegExp('\\?v=' + String(curV).replace(/\./g, '\\.'), 'g')) || []).length;
(vCount >= 6 ? L.ok : L.bad)('index.html ≥6 处 ?v=（当前 ' + curV + '）', '实际 ' + vCount);
(+curV >= 8.31 || String(curV) === '8.31' ? L.ok : L.bad)('版本 ≥ 8.31', '当前 ' + curV);

process.exit(L.summary('verify-v831') ? 1 : 0);
