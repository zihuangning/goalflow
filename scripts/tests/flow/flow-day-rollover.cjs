/* 真实脚本 + 本地时钟与内存存档；只替换弹窗外壳和重绘。 */
const L = require('../lib.cjs');
const { APP_SCRIPT_PARTS, readConcat } = require('../../app-scripts.cjs');
const D = '2026-12-31', NEXT = '2027-01-01';
const MAIN = 'goalfocus.workflows.v2', META = 'goalfocus.meta.v1';
const boot = new Function('Date', 'localStorage', 'view', 'let document;\n' + readConcat(APP_SCRIPT_PARTS) + `
  document = {getElementById: () => ({}), createElement: () => ({})};
  afterChange = () => { invalidateTreeCache(); syncTop(); };
  showToast = msg => view.messages.push(msg);
  switchView = setTodaySubview = () => {};
  openModalMask = (id, html) => {
    view.html = html;
    const row = {dataset: {wf:'b',node:'t',dk:dateKey()+'|b|t'}, classList:{add(){}},
      querySelector:()=>null, appendChild(){}};
    const btn = {dataset:{dispo:'continue'}, closest:()=>row};
    view.controls = {'#rtSave':{}, '#rtOk':{}, '#rtAdjust':{}, '#rtMitKeep':{}, '#rtMitSwap':{},
      '#rtNote':{value:'晚记'}, '#rtGood1':{value:'小赢'}, '.rt-dispo-done':{querySelector:()=>({appendChild(){}})}};
    view.continue = () => btn.onclick();
    return {close(){},overlay:{
      querySelector: s => s.startsWith('input[name') ? view.pick : view.controls[s] || null,
      querySelectorAll: s => s === '[data-dispo]' ? [btn] : []
    }};
  };
  load(); rolloverTodayState(); afterChange();
  return {state, dateKey, refreshTodayIfNeeded, setNodeDoneInWorkflow, openRitualModal,
    nodeInWorkflow, completionByDay, todaySchedulePoolAll, historyEveningDays, setNodeDeadline, save};
`);
function fixture() {
  let now = +new Date(D + 'T23:59:58');
  class Clock extends Date {
    constructor(...a) { super(...(a.length ? a : [now])); }
    static now() { return now; }
  }
  const leaf = (id, props) => ({id, parentId:'r', text:id, scale:'day', im:4, ur:3, estimateMinutes:30, ...props});
  const wf = (id, ...nodes) => ({id, name:id, nodes:[{id:'r', text:'根', parentId:null}, ...nodes]});
  const workflows = [
    wf('a', leaf('t', {time:'14:00', timeDk:D}), leaf('h', {role:'habit', recur:true, time:'07:30', timeDk:D}),
      leaf('fixed', {planDate:NEXT+'T17:30'}), leaf('skip', {role:'habit', dropped:true, done:true, doneAt:now})),
    wf('b', leaf('t', {time:'12:00', timeDk:D})),
  ];
  const disk = new Map([[MAIN, JSON.stringify({activeWorkflowId:'a',workflows})], [META, JSON.stringify({lastTodayDk:D})]]);
  const view = {messages:[]};
  const storage = {
    getItem:k=>disk.get(k) ?? null, removeItem:k=>disk.delete(k),
    setItem(k,v) {
      if (view.reject === k) { view.reject = null; throw Error('模拟写入失败'); }
      disk.set(k,String(v));
    },
  };
  const start = () => boot(Clock,storage,view);
  return {app:start(), start, view, disk, at:s=>{now=+new Date(s);}, meta:()=>JSON.parse(disk.get(META)),
    click:id=>view.controls['#'+id].onclick()};
}

for (const reload of [false,true]) {
  const f = fixture(), a = f.app, label = reload ? '重开' : '过夜';
  a.setNodeDoneInWorkflow('a','h',true);
  a.openRitualModal('evening');
  L.truthy(label+' 未主动预选就不勾选', !/name="rtMitPick"[^>]* checked/.test(f.view.html));
  f.view.continue();
  f.view.pick = {dataset:{wf:'b'},value:'t'};
  f.click('rtSave');
  L.eq(label+' 保留明日已有时间', a.nodeInWorkflow('a','fixed').planDate,NEXT+'T17:30');
  f.at(NEXT+'T08:00:00');
  const b = reload ? f.start() : a;
  if (!reload) b.refreshTodayIfNeeded();
  const pool = b.todaySchedulePoolAll().map(e=>e.wfId+'|'+e.node.id);
  L.truthy(label+' 习惯复位但放弃不复活',pool.includes('a|h') && !pool.includes('a|skip'));
  const task = b.nodeInWorkflow('b','t');
  L.eq(label+' 继续按目标日期到期且不串同 ID',[task.time,task.timeDk,task.daysLeft,b.nodeInWorkflow('a','t').time],['09:00',NEXT,0,'']);
  const eve = b.historyEveningDays(b.state.meta)[0];
  L.eq(label+' 昨日记录保留',[eve.dk,eve.note,eve.goods,eve.dispo.continue,eve.count],[D,'晚记',['小赢'],1,1]);
  b.openRitualModal('morning');
  f.click('rtMitKeep');
  const mit = f.meta().morningPlans[NEXT].mit;
  L.eq(label+' 确认后保留昨晚来源',[mit.wfId,mit.nodeId,mit.pre],['b','t',true]);
  b.setNodeDoneInWorkflow('a','h',true);
  L.eq(label+' 隔日打卡不丢连续数',f.meta().habitStreaks['a|h'].cur,2);
}
{
  const f = fixture(), a = f.app;
  a.openRitualModal('evening');
  L.truthy('习惯不参与明日重点', !/name="rtMitPick" value="h"/.test(f.view.html));
  f.at(NEXT+'T00:00:02');
  f.click('rtSave');
  L.truthy('轮询前拒绝跨日晚总结',!f.meta().dayNotes?.[D] && f.view.messages.some(m=>m.includes('日期')));
  a.setNodeDoneInWorkflow('a','t',true);
  a.refreshTodayIfNeeded();
  L.eq('零点第一次完成只计入新日',[Object.keys(f.meta().executionLog),Object.keys(f.meta().scoreLog),a.completionByDay()],[[NEXT],[NEXT],{[NEXT]:1}]);
}
{
  const f = fixture(), a = f.app;
  a.openRitualModal('evening');
  f.view.pick = {dataset:{wf:'b'}, value:'t'};
  a.setNodeDoneInWorkflow('b','t', true);
  f.click('rtSave');
  L.truthy('预选失效时提示并保留草稿', !a.state.meta.dayNotes[D] && !f.meta().dayNotes[D] &&
    f.view.messages.some(m=>m.includes('预选')) && f.view.controls['#rtNote'].value === '晚记');
  f.view.pick = null;
  f.click('rtSave');
  L.eq('取消失效预选后仍可保存总结', [f.meta().dayNotes[D],f.meta().tomorrowMit], ['晚记',null]);
}
{
  const f = fixture(), a = f.app;
  f.at(NEXT+'T00:00:02');
  f.view.reject = MAIN;
  L.eq('换日拒写时不继续完成操作',a.setNodeDoneInWorkflow('a','t',true),false);
  L.eq('拒写后没有残留日志',[f.meta().lastTodayDk, a.completionByDay()],[D,{}]);
  a.setNodeDoneInWorkflow('a','t',true);
  L.eq('重试完成只记今天一次',a.completionByDay(),{[NEXT]:1});
}
for (const key of [MAIN,META]) {
  const f = fixture(), a = f.app;
  const before = [f.disk.get(MAIN),f.disk.get(META)];
  f.view.reject = key;
  f.at(NEXT+'T08:00:00');
  a.refreshTodayIfNeeded();
  L.truthy(key+' 拒写不部分提交',f.disk.get(MAIN)===before[0] && f.disk.get(META)===before[1]);
  L.eq(key+' 拒写回滚内存',[a.state.meta.lastTodayDk,a.nodeInWorkflow('a','t').time,a.nodeInWorkflow('a','fixed').planDate],[D,'14:00',NEXT+'T17:30']);
  L.truthy(key+' 下一轮重试成功',a.refreshTodayIfNeeded() && f.meta().lastTodayDk===NEXT);
  L.eq(key+' 换日只提交一次',f.meta().sync.revision,1);
}
{
  const f = fixture(), a = f.app;
  a.openRitualModal('morning');
  const beforeTime = a.nodeInWorkflow('a', 't').time;
  f.at(NEXT + 'T08:00:00');
  // 只拨时钟、不 refresh：闭包 dk 仍是旧日，sameDay 应拒交（不依赖 page.clock）
  f.click('rtOk');
  L.truthy('跨日晨保持提示日期变化', f.view.messages.some(m => String(m).includes('日期')));
  L.eq('拒交不改写既有排期', a.nodeInWorkflow('a', 't').time, beforeTime);
  L.truthy('拒交后弹窗控件仍在', !!f.view.controls['#rtOk']);
}
{
  const f = fixture(), a = f.app;
  a.setNodeDeadline(a.nodeInWorkflow('a','t'),'明天');
  a.save();
  f.at('2027-01-03T08:00:00');
  const b = f.start();
  L.eq('多日后不复用过期计划时刻',b.nodeInWorkflow('a','fixed').time,'');
  L.eq('相对期限不会每日顺延',b.nodeInWorkflow('a','t').daysLeft,-2);
}
process.exitCode = L.summary('flow-day-rollover') ? 1 : 0;
