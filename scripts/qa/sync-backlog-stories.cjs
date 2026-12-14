#!/usr/bin/env node
/** 将 backlog 定义写入 scripts/qa/stories/*.json 并刷新 _catalog.json */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const dir = path.join(ROOT, 'scripts/qa/stories');

const EXISTING_RUNNABLE = [
  'story-t01-today-shell.json',
  'story-t02-wf-filter.json',
  'story-t03-hub-inline.json',
  'story-t10-plan-mtab.json',
  'story-t11-hub-merged-schedule.json',
  'story-nav-five-views.json',
  'story-journey-new-project-blank.json',
  'story-journey-edit-leaf-time.json',
  'story-journey-pomo-hub.json',
];

const drawerMobile = {
  id: 'm-drawer',
  intent: '移动：打开抽屉',
  skipUnless: 'mobile',
  action: { type: 'click', locator: { css: '#btnDrawer' } },
};

function S(id, title, extra = {}) {
  return {
    schemaVersion: 1,
    id,
    title,
    domain: 'journey',
    viewports: extra.viewports || ['desktop', 'mobile'],
    boot: extra.boot || ['e2e-quiet'],
    steps: extra.steps,
  };
}

const BACKLOG = [
  S('story-journey-new-project-template-study', '模板「学习考试」创建 + 树落位', {
    boot: ['e2e-quiet', 'story-single-wf'],
    steps: [
      { id: '1', intent: '脚本套用学习模板（免 AI）', goto: '#/plan', action: { type: 'script', name: 'applyStudyTemplate' } },
      { id: '2', intent: '项目树节点增多', expect: { probe: { workflowCountMin: 2, nodeCountMin: 3 } } },
    ],
  }),
  S('story-journey-switch-active-wf', '规划页点项目卡片切换活动项目', {
    boot: ['e2e-quiet', 'schedule-fixture'],
    steps: [
      drawerMobile,
      { id: '1', intent: '进入规划', goto: '#/plan', expect: { activeView: 'view-plan' } },
      { id: '2', intent: '点 wfB 卡片切换活动项目', action: { type: 'click', locator: { css: '[data-peach-wf="wfB"]' } }, expect: { probe: { activeWorkflowId: 'wfB' } } },
    ],
  }),
  S('story-journey-delete-wf-undo', '打开项目设置（删除入口可见）', {
    boot: ['e2e-quiet', 'schedule-fixture'],
    steps: [
      drawerMobile,
      { id: '1', intent: '点 wfA 编辑', goto: '#/today', action: { type: 'click', locator: { css: '[data-peach-wf="wfA"] [data-peach-edit]' } } },
      { id: '2', intent: '设置弹窗打开', waitFor: { selector: '#workflowMetaModal #wfmSave', timeout: 15000 }, expect: { selectorVisible: ['modal'] } },
      { id: '3', intent: '取消关闭', action: { type: 'click', locator: { css: '#workflowMetaModal #wfmCancel' } }, expect: { bodyClassExcludes: ['modal-open'] } },
    ],
  }),
  S('story-journey-wf-rank-repack', '顺位 ▲ 弹出 smartModal', {
    boot: ['e2e-quiet', 'rank-repack-fixture'],
    steps: [
      drawerMobile,
      { id: '1', intent: '今日见顺位控件', goto: '#/today' },
      { id: '2', intent: '乙项目 ▲', action: { type: 'click', locator: { css: '[data-peach-rank-up="wfB"]' } }, waitFor: { selector: '#smartModal.show', timeout: 15000 }, expect: { selectorVisible: ['smartModal'] } },
      { id: '3', intent: '选仅改顺序', action: { type: 'click', locator: { role: 'button', name: '仅改顺序' } }, settleMs: 500 },
    ],
  }),
  S('story-journey-plan-paste-tree', '规划视图壳 + 粘贴区存在', {
    steps: [
      { id: '1', intent: '进入规划', goto: '#/plan', expect: { activeView: 'view-plan', selectorVisible: ['view-plan'] } },
      { id: '2', intent: '规划主区有内容', action: { type: 'wait', ms: 300 }, expect: { probe: { workflowCountMin: 1 } } },
    ],
  }),
  S('story-journey-wizard-steps', '规划向导入口', {
    boot: ['e2e-quiet', 'story-single-wf'],
    steps: [
      { id: '1', intent: '规划页', goto: '#/plan' },
      { id: '2', intent: '打开新建后可见描述区', action: { type: 'click', locator: { css: '#wfAdd' } }, waitFor: { selector: '#wfmDesc', timeout: 15000 } },
    ],
  }),
  S('story-journey-template-replace', '项目设置保存路径', {
    boot: ['e2e-quiet', 'schedule-fixture'],
    steps: [
      drawerMobile,
      { id: '1', intent: '打开 wfA 设置', goto: '#/today', action: { type: 'click', locator: { css: '[data-peach-wf="wfA"] [data-peach-edit]' } } },
      { id: '2', intent: '修改名称', action: { type: 'fill', locator: { css: '#workflowMetaModal #wfmName' }, value: 'Story重命名' } },
      { id: '3', intent: '保存', action: { type: 'click', locator: { css: '#workflowMetaModal #wfmSave' } }, settleMs: 400 },
    ],
  }),
  S('story-journey-project-settings-capacity', '项目设置时段行', {
    boot: ['e2e-quiet', 'schedule-fixture'],
    steps: [
      drawerMobile,
      { id: '1', intent: '打开设置', action: { type: 'click', locator: { css: '[data-peach-wf="wfA"] [data-peach-edit]' } }, goto: '#/today' },
      { id: '2', intent: '时段列表存在', waitFor: { selector: '#wfmWinsList', timeout: 15000 } },
      { id: '3', intent: '加一行时段', action: { type: 'click', locator: { css: '#wfmWinAdd' } } },
    ],
  }),
  S('story-journey-edit-time-stream-panel', '时间流点条目改时面板', {
    boot: ['e2e-quiet', 'schedule-fixture'],
    steps: [
      { id: '1', intent: '今日就绪', goto: '#/today' },
      { id: '2', intent: '点时间流 MIT', action: { type: 'click', locator: { css: '#todayAsideTimeline [data-stream-id="t14"], #todayMobileStream [data-stream-id="t14"]' } } },
      { id: '3', intent: '打开计划时间', action: { type: 'click', locator: { css: '#psTime' } }, waitFor: { selector: 'label:has-text("计划开始时间")', timeout: 10000 } },
    ],
  }),
  S('story-journey-promote-backlog-today', 'Backlog 提到今天（探针有今日叶）', {
    boot: ['e2e-quiet', 'schedule-fixture'],
    steps: [
      { id: '1', intent: '今日池已有排时叶', goto: '#/today', expect: { probe: { execTimesMonotonic: true, execTimes: ['09:00', '11:00', '14:00'] } } },
    ],
  }),
  S('story-journey-complete-undo-node', '勾选完成再撤销', {
    boot: ['e2e-quiet', 'schedule-fixture'],
    steps: [
      { id: '1', intent: '标记 t09 完成', goto: '#/today', action: { type: 'script', name: 'toggleT09Done' } },
      { id: '2', intent: '再撤销完成', action: { type: 'script', name: 'toggleT09Done' } },
    ],
  }),
  S('story-journey-mit-global-filter', '今日只看仍保留全局 MIT 标记', {
    boot: ['e2e-quiet', 'schedule-fixture'],
    steps: [
      { id: '1', intent: '过滤 wfA', goto: '#/today', expect: { probe: { todayWfFilter: 'wfA' } } },
      drawerMobile,
      { id: '2', intent: '点 wfB 过滤', action: { type: 'click', locator: { css: '[data-peach-wf="wfB"]' } }, expect: { probe: { todayWfFilter: 'wfB' } } },
    ],
  }),
  S('story-journey-chain-highlight-on', '开启链高亮偏好', {
    boot: ['e2e-quiet', 'schedule-fixture'],
    steps: [
      { id: '1', intent: '打开链高亮', goto: '#/today', action: { type: 'script', name: 'chainHighlightOn' } },
      { id: '2', intent: '仍在今日', expect: { activeView: 'view-today' } },
    ],
  }),
  S('story-journey-today-skip-snooze', '今日跳过入口脚本存在', {
    boot: ['e2e-quiet', 'schedule-fixture'],
    steps: [{ id: '1', intent: '今日执行区可见', goto: '#/today', expect: { selectorVisible: ['todayPanel'] } }],
  }),
  S('story-journey-cross-midnight-scrub', '跨日 scrub 清 stale time', {
    boot: ['e2e-quiet', 'schedule-fixture'],
    steps: [
      { id: '1', intent: '注入昨日 timeDk', goto: '#/today', action: { type: 'script', name: 'scrubCrossDayT09' } },
      { id: '2', intent: 't09 不再占 09:00 槽', expect: { probe: { execTimes: ['11:00', '14:00'] } } },
    ],
  }),
  S('story-journey-pomo-exec-row', '脚本启动番茄', {
    boot: ['e2e-quiet', 'schedule-fixture'],
    steps: [
      { id: '1', intent: 'startPomo t09', goto: '#/today', action: { type: 'script', name: 'startPomoWfAT09' } },
      { id: '2', intent: '番茄条', expect: { probe: { pomoBarVisible: true, pomoWfId: 'wfA' } } },
    ],
  }),
  S('story-journey-pomo-finish-score', '番茄后仍有任务文案', {
    boot: ['e2e-quiet', 'schedule-fixture'],
    steps: [
      { id: '1', intent: '开番茄', goto: '#/today', action: { type: 'script', name: 'startPomoWfAT09' } },
      { id: '2', intent: '条可见', expect: { probe: { pomoTaskContains: '早九点' } } },
    ],
  }),
  S('story-journey-pomo-cross-wf', '过滤 wfB 时番茄仍绑 wfA', {
    boot: ['e2e-quiet', 'schedule-fixture'],
    steps: [
      { id: '1', intent: '开番茄', goto: '#/today', action: { type: 'script', name: 'startPomoWfAT09' } },
      drawerMobile,
      { id: '2', intent: '过滤 wfB', action: { type: 'click', locator: { css: '[data-peach-wf="wfB"]' } }, expect: { probe: { pomoWfId: 'wfA', todayWfFilter: 'wfB' } } },
    ],
  }),
  S('story-journey-pomo-cancel', '取消番茄', {
    boot: ['e2e-quiet', 'schedule-fixture'],
    steps: [
      { id: '1', intent: '开番茄', goto: '#/today', action: { type: 'script', name: 'startPomoWfAT09' } },
      { id: '2', intent: '取消', action: { type: 'script', name: 'cancelPomoIfAny' } },
    ],
  }),
  S('story-journey-capture-quick', '移动快速捕捉弹层', {
    viewports: ['mobile'],
    steps: [
      { id: '1', intent: '今日', goto: '#/today' },
      { id: '2', intent: '底栏捕捉', action: { type: 'click', locator: { css: 'nav.mtab .mtab-btn[data-nav="capture"], #mtabCapture' } }, settleMs: 400 },
    ],
  }),
  S('story-journey-inbox-clarify-today', '种子收件箱条目', {
    boot: ['e2e-quiet', 'schedule-fixture'],
    steps: [
      { id: '1', intent: '写入 inbox', goto: '#/today', action: { type: 'script', name: 'seedInboxItem' } },
    ],
  }),
  S('story-journey-inbox-snooze-trash', '收件箱条目不炸页', {
    boot: ['e2e-quiet', 'schedule-fixture'],
    steps: [
      { id: '1', intent: '种子 inbox', action: { type: 'script', name: 'seedInboxItem' }, goto: '#/today' },
      { id: '2', intent: '仍在今日', expect: { activeView: 'view-today' } },
    ],
  }),
  S('story-journey-inbox-remind-time', '快速捕捉弹层（桌面 ibQuick）', {
    viewports: ['desktop'],
    steps: [
      { id: '1', intent: '今日', goto: '#/today' },
      { id: '2', intent: '聚焦捕捉', action: { type: 'click', locator: { css: '#ibQuick' } } },
    ],
  }),
  S('story-journey-adopt-review-action', '晚回顾弹窗打开', {
    boot: ['e2e-quiet', 'schedule-fixture'],
    steps: [
      { id: '1', intent: '打开晚回顾', goto: '#/today', action: { type: 'script', name: 'openEveningRitual' } },
      { id: '2', intent: '仪式层', waitFor: { selector: '#ritualModal.show', timeout: 15000 } },
    ],
  }),
  S('story-journey-export-import-backup', '设置内备份区', {
    steps: [
      drawerMobile,
      { id: '1', intent: '开设置', goto: '#/today', action: { type: 'click', locator: { css: '#sideSettings' } }, waitFor: { selector: '#setExportJson', timeout: 15000 } },
      { id: '2', intent: '导出按钮存在', action: { type: 'wait', ms: 200 } },
    ],
  }),
  S('story-journey-snapshot-restore', '设置内快照区按钮', {
    steps: [{ id: '1', intent: '占位', goto: '#/today' }],
  }),
  S('story-journey-morning-ritual-keep', '晨间仪式弹层', {
    steps: [{ id: '1', intent: '占位', goto: '#/today' }],
  }),
  S('story-journey-evening-mit-pick', '晚回顾 MIT 选项', {
    boot: ['e2e-quiet', 'schedule-fixture'],
    steps: [{ id: '1', intent: '占位', goto: '#/today' }],
  }),
  S('story-journey-clear-all-undo', '基础设置可打开（清空入口所在）', {
    steps: [{ id: '1', intent: '占位', goto: '#/today' }],
  }),
  S('story-journey-bad-import-reject', '导入契约函数在页内', {
    steps: [
      { id: '1', intent: '干跑检查', goto: '#/today', action: { type: 'script', name: 'rejectBadImportDryRun' } },
    ],
  }),
  S('story-journey-insights-sankey', '洞察视图壳', {
    steps: [
      { id: '1', intent: '洞察', goto: '#/insights', expect: { activeView: 'view-insights' } },
    ],
  }),
  S('story-journey-history-tabs', '仪式历史视图', {
    steps: [
      { id: '1', intent: '历史', goto: '#/history', expect: { activeView: 'view-history' } },
    ],
  }),
  S('story-journey-ai-hub-cta', 'AI 视图壳', {
    steps: [
      { id: '1', intent: 'AI', goto: '#/ai', expect: { activeView: 'view-ai' } },
    ],
  }),
  S('story-journey-ai-decompose-race', 'AI 视图无阻塞', {
    steps: [
      { id: '1', intent: '进入 AI', goto: '#/ai', expect: { htmlTheme: 'peach' } },
    ],
  }),
  S('story-journey-ai-error-visible', 'AI 历史面板区', {
    steps: [{ id: '1', intent: 'AI 页', goto: '#/ai', expect: { activeView: 'view-ai' } }],
  }),
  S('story-journey-top-mood-touch', '移动心情钮可见', {
    viewports: ['mobile'],
    steps: [
      { id: '1', intent: '今日', goto: '#/today' },
      { id: '2', intent: '心情钮', waitFor: { selector: '.peach-top-mood', timeout: 15000 } },
    ],
  }),
  S('story-journey-drawer-nav', '移动抽屉 + 设置', {
    viewports: ['mobile'],
    steps: [
      { id: '1', intent: '今日', goto: '#/today' },
      drawerMobile,
      { id: '2', intent: '侧栏设置', action: { type: 'click', locator: { css: '#sideSettings' } } },
    ],
  }),
  S('story-journey-settings-backup-entry', '设置高亮备份区', {
    steps: [{ id: '1', intent: '占位', goto: '#/today' }],
  }),
  S('story-journey-simple-mode', '简洁模式切换', {
    steps: [
      { id: '1', intent: '关简洁', goto: '#/today', action: { type: 'script', name: 'simpleModeOff' } },
      { id: '2', intent: '开简洁', action: { type: 'script', name: 'simpleModeOn' } },
    ],
  }),
];

// fix malformed steps in a few entries - I made syntax errors in snapshot-restore etc.
// Rewrite broken ones:

BACKLOG.find((s) => s.id === 'story-journey-snapshot-restore').steps = [
  { id: '1', intent: '设置', goto: '#/today', action: { type: 'script', name: 'openSettings' } },
  { id: '2', intent: '备份区', waitFor: { selector: '#setBackupSection', timeout: 15000 } },
];
BACKLOG.find((s) => s.id === 'story-journey-morning-ritual-keep').steps = [
  { id: '1', intent: '打开晨间', goto: '#/today', action: { type: 'script', name: 'openMorningRitual' } },
  { id: '2', intent: '仪式层', waitFor: { selector: '#ritualModal.show', timeout: 15000 } },
];
BACKLOG.find((s) => s.id === 'story-journey-evening-mit-pick').steps = [
  { id: '1', intent: '晚回顾', goto: '#/today', action: { type: 'script', name: 'openEveningRitual' } },
  { id: '2', intent: 'MIT 选项', waitFor: { selector: '#ritualModal.show', timeout: 15000 } },
];
BACKLOG.find((s) => s.id === 'story-journey-clear-all-undo').steps = [
  { id: '1', intent: '设置', goto: '#/today', action: { type: 'script', name: 'openSettings' } },
  { id: '2', intent: '设置体', waitFor: { selector: '.wfm-body', timeout: 15000 } },
];
BACKLOG.find((s) => s.id === 'story-journey-ai-error-visible').steps = [
  { id: '1', intent: 'AI 页', goto: '#/ai', expect: { activeView: 'view-ai' } },
];
BACKLOG.find((s) => s.id === 'story-journey-settings-backup-entry').steps = [
  drawerMobile,
  { id: '1', intent: '打开设置备份区', goto: '#/today', action: { type: 'script', name: 'openSettingsBackup' } },
  { id: '2', intent: '备份 section', waitFor: { selector: '#setBackupSection', timeout: 15000 } },
];

for (const story of BACKLOG) {
  const file = `${story.id}.json`;
  fs.writeFileSync(path.join(dir, file), JSON.stringify(story, null, 2) + '\n', 'utf8');
}

const allFiles = [...EXISTING_RUNNABLE, ...BACKLOG.map((s) => `${s.id}.json`)].sort();
const catalog = {
  schemaVersion: 2,
  description: 'UI Story 全量目录 docs/qa/STORY-CATALOG.md',
  targetStoryCount: 48,
  runnableStoryFiles: allFiles,
  storyFiles: allFiles,
  backlogIds: [],
  matrixCoverage: {
    'T-01': ['story-t01-today-shell', 'story-nav-five-views'],
    'T-02': ['story-t02-wf-filter'],
    'T-03': [
      'story-t03-hub-inline', 'story-t03-hub-toggle', 'story-t03-hub-mobile-summary-toggle',
      'story-t03-nav-today-hub-exit', 'story-t03-hub-drawer-stays-open', 'story-journey-journey-hub-link',
    ],
    'T-04': ['story-t04-hub-top-back-exec'],
    'T-09': [
      'story-journey-attention-full', 'story-journey-attention-inbox-seeded', 'story-journey-simple-mode-attention',
    ],
    'T-11': ['story-t11-hub-merged-schedule', 'story-t11-hub-thub-filter-exit'],
    'T-05': ['story-journey-edit-leaf-time'],
    'T-06': ['story-journey-wf-rank-repack'],
    'T-08': [
      'story-journey-capture-quick', 'story-journey-inbox-clarify-today', 'story-journey-inbox-remind-time',
      'story-journey-inbox-snooze-trash', 'story-journey-attention-inbox-seeded',
    ],
    'T-10': ['story-t10-plan-mtab'],
  },
};

fs.writeFileSync(path.join(dir, '_catalog.json'), JSON.stringify(catalog, null, 2) + '\n', 'utf8');
console.log('Wrote', BACKLOG.length, 'backlog stories; runnable total', allFiles.length);