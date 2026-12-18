/* v8.80：时间流/MIT/汇总专注·四修
   运行：node scripts/checks/verify-v880.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const uiJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const modelJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');
const layout = fs.readFileSync(path.join(L.ROOT, 'assets/css/components/layout.css'), 'utf8');

console.log('== v8.80 今日四修 ==');
L.assertFnContains('全局 MIT 对齐最早时刻', 'syncTop', 'earliestTimedTodayCandidate(pool)', uiJs);
L.assertFnContains('无时刻 MIT 独立展示', 'buildPeachAsideModel', 'untimedMit', uiJs);
L.assertFnContains('汇总侧栏共用排期池', 'renderTodayHubPanel', 'refreshTodayAsideTimeline(pool)', uiJs);
L.assertContains('startPomo 显式节点', 'opts.nodeId', modelJs);
L.assertContains('项目选中框', 'peach-proj.on.filt', layout);
L.assertContains('今日只看金框', 'var(--gold', layout);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 8.8 ? L.ok : L.bad)('版本 ≥ 8.80', '当前 ' + curV);

process.exit(L.summary('verify-v880') ? 1 : 0);