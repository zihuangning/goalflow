/* v8.89 —— 反馈可见性 + 今日汇总导航
   ① 业务路径不再用原生 alert（改 showToast）
   ② 汇总子页：顶栏 ↩ 返回执行、再点「今日」退回执行
   ③ peach 移动时间流卡「📊 汇总」入口
   运行：node scripts/checks/verify-v889.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');

console.log('== v8.89 核查 ==');

L.assertNotContains('拼接业务 JS 无 alert(', "alert('", L.APP_JS);
L.assertFnContains('再点今日退出汇总', 'switchView', "currentView() === 'today' && _todaySubview === 'hub'");
L.assertFnContains('汇总返回执行', 'bindPeachProgressMood', "setTodaySubview('exec')");
L.assertFnContains('顶栏汇总返回钮', 'peachTopTodayStripHtml', 'pthBackExec');
L.assertFnContains('移动汇总入口', 'bindPeachMobileChrome', '#peachOpenHub');
L.assertFnContains('移动打开汇总', 'bindPeachMobileChrome', 'openTodayScheduleHub');

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 8.89 ? L.ok : L.bad)('index.html 版本 ≥ 8.89', '当前 ' + (curV || '?'));

process.exit(L.summary('verify-v889') ? 1 : 0);