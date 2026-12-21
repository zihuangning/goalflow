// 按用户要完成的事情归类。结果只取运行时 manifest，不能用新版用例给旧报告补记通过。
const groups = [
  ['建立和管理项目', /^(new-project|project-edit|delete-|zero-workflows|switch-active|template-|wizard|plan-paste|project-settings)/],
  ['捕捉想法与澄清任务', /^(attention|capture|inbox|peach-inbox|simple-mode-attention)/],
  ['安排时间与跨项目调度', /^(edit-|wf-rank|lock-preview|pull-forward|promote-|cross-midnight|mit-|t02|t11)/],
  ['执行任务与专注计分', /^(complete-|pomo-|top-mood)/],
  ['晨晚计划与每周回顾', /^(morning-|evening-|today-skip|week-|review-|adopt-|history-)/],
  ['AI 辅助规划', /^(ai-|project-ai|settings-ai)/],
  ['个人设置与数据恢复', /^(settings-|export-|bad-import|snapshot-|clear-all|simple-mode|chain-)/],
  ['视图导航与布局', /.*/],
];

function groupOf(id) {
  const slug = id.replace(/^story-(journey-)?/, '');
  return groups.find(([, pattern]) => pattern.test(slug))[0];
}

// 这些场景已有入口检查，但入口可见不等于用户目标实现。
const goals = {
  'delete-wf-undo': '确认删除项目后核对剩余任务与关联记录',
  'plan-paste-tree': '粘贴多层目标，核对树结构和保存结果',
  'project-settings-capacity': '修改可用时段并验证排期遵守容量',
  'promote-backlog-today': '把待安排任务移入今日清单',
  'review-week-open': '从周回顾生成下一步行动并核对归属',
  'snapshot-restore': '恢复历史快照并核对原项目与其他项目',
  'export-import-backup': '导出、修改再恢复，核对实际数据',
  'bad-import-reject': '拒绝错误备份并保留原数据',
};

function hasCheck(step) {
  return !!Object.keys(step.expected || {}).length || !!step.expectProbe;
}

function summarize(manifests, projects = manifests.map(m => m.project)) {
  const byId = new Map();
  const index = new Map();
  for (const { project, manifest } of manifests) {
    for (const def of manifest.stories || []) byId.set(def.id, def);
    const byStory = new Map();
    index.set(project, byStory);
    for (const rec of manifest.steps || []) {
      if (!rec.storyId) continue;
      if (rec.skippedStory) {
        byStory.set(rec.storyId, null);
        continue;
      }
      if (!byId.has(rec.storyId)) byId.set(rec.storyId, { id: rec.storyId, title: rec.storyTitle });
      if (!byStory.has(rec.storyId)) byStory.set(rec.storyId, []);
      byStory.get(rec.storyId).push(rec);
    }
  }
  const rows = [];
  for (const def of byId.values()) {
    const runs = [];
    for (const project of projects) {
      if (def.viewports && !def.viewports.includes(project)) continue;
      if (index.get(project)?.get(def.id) === null) continue;
      const records = index.get(project)?.get(def.id) || [];
      const active = records.filter(s => !s.skipped);
      const errors = active.filter(s => !s.ok || s.screenshotErrors?.length || s.pageErrors?.length);
      const results = active.filter(s => s.outcome && hasCheck(s));
      const missing = !active.length || (results.length && !def.stepCount) || (def.stepCount && records.length !== def.stepCount) ||
        def.outcomes?.some(id => !records.some(s => s.stepId === id && (s.skipped || (s.outcome && hasCheck(s)))));
      const status = errors.length ? '失败' : missing ? '未跑完' : results.length ? '结果已验证' : '辅助检查';
      runs.push({
        project, status, folder: active[0]?.storyFolder, steps: active.length,
        assertions: active.filter(hasCheck).length,
        reload: results.some(s => s.actionType === 'reload' && s.ok),
        results: results.map(s => s.outcome),
        errors: errors.map(s => ({
          seq: s.stepSeq, intent: s.intent,
          reason: [s.actionError || s.expectFailures?.join('；') || s.pageErrors?.join('；'), ...(s.screenshotErrors || [])]
            .filter(Boolean).join('；') || '步骤失败',
        })),
        frames: active.filter(s => (s.outcome || s.keyframe || errors.includes(s)) && s.screenshotAfter)
          .map(s => ({ path: s.screenshotAfter, label: errors.includes(s) ? `失败：${s.intent}` : s.outcome || s.intent })),
      });
    }
    if (!runs.length) continue;
    const status = ['失败', '未跑完', '辅助检查', '结果已验证'].find(v => runs.some(r => r.status === v));
    const gap = def.id === 'story-journey-today-skip-snooze'
      ? '这条故事只覆盖晨计划「换一个」。今日「换一批」在桌面 MIT 行和移动时间流标题旁，撤销仍走提示。'
      : status === '辅助检查' ? goals[def.id.replace(/^story-journey-/, '')] : undefined;
    rows.push({ id: def.id, group: groupOf(def.id), title: def.title || def.id, status, gap, runs });
  }
  const runs = rows.flatMap(s => s.runs);
  return {
    projects,
    missingProjects: projects.filter(p => !index.has(p)),
    total: rows.length,
    verified: rows.filter(r => r.status === '结果已验证').length,
    auxiliary: rows.filter(r => r.status === '辅助检查').length,
    failed: rows.filter(r => r.status === '失败').length,
    incomplete: rows.filter(r => r.status === '未跑完').length,
    persisted: rows.filter(r => r.status === '结果已验证' && r.runs.every(v => v.reload)).length,
    steps: runs.reduce((n, r) => n + r.steps, 0),
    assertions: runs.reduce((n, r) => n + r.assertions, 0),
    groups: groups.map(([title]) => ({ title, stories: rows.filter(r => r.group === title) })).filter(g => g.stories.length),
  };
}

module.exports = { summarize, hasCheck };
