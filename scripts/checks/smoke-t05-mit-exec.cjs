/* T-05 冒烟：实跑 MIT 英雄卡、桌面执行分区、移动全部任务折叠
   运行：node scripts/checks/smoke-t05-mit-exec.cjs */
const L = require('./lib.cjs');

console.log('== T-05 冒烟 · MIT / 执行清单 ==');

const stubs = {
  esc: (s) => String(s == null ? '' : s),
  focusScoreParts: () => ({ total: 42 }),
  state: { meta: { prefs: { pomoMinutes: 25 } } },
  MIT_SKIP_BTN_TITLE: '换一批',
  workflowById: (id) => (id === 'wfA' ? { id: 'wfA', name: '甲项目' } : null),
  todayWfFilterId: () => 'wfA',
  renderTodayTimelineHtml: () => '',
  todayShiftedPlanHintHtml: () => '',
  bindPeachMitHero: () => {},
  todayExecOrderedRowsHtml: () => '<div class="today-row" data-id="t09" data-wf="wfA">MIT九点</div>',
  todayHabitsBlockHtml: () => '',
  todayLegacyMitPinHtml: () => '',
};

const ctx = L.buildCtx([
  'todayExecShellHtml',
  'wrapPeachExecAllHtml',
  'renderPeachMitHeroHtml',
  'buildTodaySlotsMarkup',
], stubs);

const deskShell = ctx.todayExecShellHtml({ peachDesk: true }, { chainBtn: '', addWf: 'wfA', execCount: 2 });
deskShell.includes('peach-section--exec') && deskShell.includes('执行清单')
  ? L.ok('桌面执行壳含 peach-section--exec')
  : L.bad('桌面执行壳', deskShell.slice(0, 80));

const mobileShell = ctx.todayExecShellHtml({ peachMobile: true }, { chainBtn: '', addWf: 'wfA', execCount: 2 });
!mobileShell.includes('peach-section--exec') && mobileShell.includes('peach-exec-tools')
  ? L.ok('移动执行壳用工具条而不是桌面分区')
  : L.bad('移动执行壳', mobileShell.slice(0, 80));

const hero = ctx.renderPeachMitHeroHtml({
  wfId: 'wfA', wfName: '甲项目',
  node: { id: 't09', text: '写方案', estimateMinutes: 30, done: false },
});
hero.includes('peach-hero') && hero.includes('写方案') && hero.includes('data-wf="wfA"')
  ? L.ok('MIT 英雄卡含色条壳、标题与项目双键')
  : L.bad('MIT 英雄卡', hero.slice(0, 120));

const folded = ctx.wrapPeachExecAllHtml('<div class="today-row">行</div>', { execCount: 3, addWf: 'wfA', expanded: false });
folded.includes('id="peachExecAll"') && !/\sopen/.test(folded) && folded.includes('甲项目')
  ? L.ok('移动全部任务默认折叠并显示只看项目')
  : L.bad('移动折叠', folded.slice(0, 120));

const opened = ctx.wrapPeachExecAllHtml('<div class="today-row">行</div>', { execCount: 3, addWf: '', expanded: true });
/\sopen/.test(opened) ? L.ok('已展开时保留 open') : L.bad('展开态', opened.slice(0, 80));

{
  const mit = { innerHTML: '' };
  const slots = { querySelector: () => null };
  const out = ctx.buildTodaySlotsMarkup({
    mode: { peachDesk: true, peachMobile: false, legacyToday: false },
    slots, mit,
    mitEntry: { wfId: 'wfA', wfName: '甲项目', node: { id: 't09', text: '写方案', estimateMinutes: 30 } },
    pool: [], mitId: 't09', ordered: [], pins: [], overflowed: [], nextTopId: null,
    habitPool: [], execCount: 1, addWf: 'wfA', chainBtn: '',
    rowChainOpts: () => ({}), isMitEntry: () => true,
  });
  out.peachSlots && out.html.includes('peach-section--exec') && mit.innerHTML.includes('peach-hero')
    ? L.ok('桌面今日槽写入执行分区并把 MIT 画进英雄卡')
    : L.bad('桌面今日槽', JSON.stringify({ peachSlots: out.peachSlots, html: out.html.slice(0, 80), mit: mit.innerHTML.slice(0, 40) }));
}

{
  const slots = { querySelector: () => ({ open: false }) };
  const out = ctx.buildTodaySlotsMarkup({
    mode: { peachDesk: false, peachMobile: true, legacyToday: false },
    slots, mit: { innerHTML: '' },
    mitEntry: { wfId: 'wfA', node: { id: 't09', text: '写方案' } },
    pool: [], mitId: 't09', ordered: [], pins: [], overflowed: [], nextTopId: null,
    habitPool: [], execCount: 1, addWf: 'wfA', chainBtn: '',
    rowChainOpts: () => ({}), isMitEntry: () => true,
  });
  out.html.includes('id="peachExecAll"') && out.html.includes('today-row')
    ? L.ok('移动今日槽把执行清单包进全部任务折叠')
    : L.bad('移动今日槽', out.html.slice(0, 120));
}

process.exit(L.summary('smoke-t05-mit-exec') ? 1 : 0);
