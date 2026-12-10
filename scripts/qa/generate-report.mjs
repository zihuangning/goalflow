#!/usr/bin/env node
/**
 * 对照 TEST-CASES 矩阵与 report.json，生成 qa-report.md
 *   node scripts/qa/generate-report.mjs --run-id 20261210-120000
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  checklistPath,
  escapeMdCell,
  loadChecklist,
  reconcileFlowScenarios,
  reconcileMatrix,
  repoRoot,
} from './lib.mjs';

function argValue(flag) {
  const i = process.argv.indexOf(flag);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function loadStoryReconcile(artDir) {
  const candidates = [
    path.join(artDir, 'story-reconcile.json'),
    path.join(artDir, 'story-pack', 'story-reconcile.json'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, 'utf8'));
  }
  return null;
}

const runId = argValue('--run-id');
if (!runId) {
  console.error('Usage: node scripts/qa/generate-report.mjs --run-id <id>');
  process.exit(2);
}

const artDir = path.join(repoRoot, 'artifacts/goalflow-qa', runId);
const reportPath = path.join(artDir, 'report.json');
if (!fs.existsSync(reportPath)) {
  console.error('Missing', reportPath);
  process.exit(2);
}
if (!fs.existsSync(checklistPath)) {
  console.error('Missing checklist. Run: node scripts/qa/generate-checklist.mjs');
  process.exit(2);
}

const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
const checklist = loadChecklist();
const storyReconcile = loadStoryReconcile(artDir);
const rows = reconcileMatrix(report, checklist, storyReconcile);
const flowRows = reconcileFlowScenarios(report, checklist);

const gaps = rows.filter((r) => r.regressionCoverage === '缺口');
const flowGaps = flowRows.filter((r) => r.covered !== '已覆盖');

const spLine = report.storyPack
  ? `- Story Pack：\`${report.storyPack.path || 'story-pack'}\` · desktop ${
    report.storyPack.desktop ? `失败步 ${report.storyPack.desktop.failed}` : '未跑'
  }${
    report.storyPack.mobile ? ` · mobile 失败步 ${report.storyPack.mobile.failed}` : ''
  }${report.storyPack.strict ? '（**strict**）' : '（软门禁）'}`
  : '- Story Pack：未跑（`--story-pack` / `-StoryPack` 启用）';

const storySummary = storyReconcile
  ? [
      '',
      '## Story × 矩阵摘要',
      '',
      '| 矩阵 ID | Story 覆盖 | 关联 Story |',
      '|---------|------------|------------|',
      ...(storyReconcile.matrixRollup || []).map((r) =>
        `| ${r.matrixId} | ${r.ok ? '已覆盖' : '缺口'} | ${(r.storyIds || []).join(', ')} |`,
      ),
      '',
    ]
  : [];

const md = [
  `# GoalFlow QA 报告 · ${runId}`,
  '',
  `- 时间：${report.at}`,
  `- 流水线：${report.summary?.ok ? '**通过**' : '**失败**'}（${(report.summary?.failed || []).join(', ') || '—'}）`,
  `- E2E：${report.e2eRan ? '已跑' : '未跑（加 \`--e2e\` 启用）'}`,
  spLine,
  '',
  '## 双视口矩阵对账（T-01–T-12）',
  '',
  '| ID | 场景 | Story | D | M | U | S | V | E | 结论 |',
  '|----|------|-------|---|---|---|---|---|---|------|',
  ...rows.map((r) =>
    `| ${r.id} | ${escapeMdCell(r.scenario)} | ${r.storyLayer} | ${r.desktopVm} | ${r.mobileVm} | ${r.layers.U} | ${r.layers.S} | ${r.layers.V} | ${r.layers.E} | ${r.regressionCoverage} |`,
  ),
  '',
  ...storySummary,
  '## Flow 场景覆盖',
  '',
  '| 场景 | flow 套件 | 矩阵 | 结论 |',
  '|------|-----------|------|------|',
  ...flowRows.map((r) =>
    `| ${escapeMdCell(r.title)} | \`${r.flowSuite}\` | ${(r.matrixIds || []).join(', ') || '—'} | ${r.covered} |`,
  ),
  '',
  gaps.length
    ? `## 自动化缺口（${gaps.length}）\n\n${gaps.map((g) => `- **${g.id}** ${g.scenario}`).join('\n')}\n`
    : '## 自动化缺口\n\n无（矩阵列出的自动化项均已对上本次跑结果）。\n',
  flowGaps.length
    ? `## Flow 场景缺口（${flowGaps.length}）\n\n${flowGaps.map((g) => `- **${g.id}** ${g.title}`).join('\n')}\n`
    : '',
  '',
  '## 原始步骤',
  '',
  ...(report.steps || []).map((s) => `- ${s.ok ? '✓' : '✗'} ${s.name}`),
  '',
].join('\n');

const outMd = path.join(artDir, 'qa-report.md');
fs.writeFileSync(outMd, md, 'utf8');
fs.writeFileSync(
  path.join(artDir, 'coverage-reconcile.json'),
  JSON.stringify({ runId, rows, gaps: gaps.map((g) => g.id) }, null, 2) + '\n',
  'utf8',
);
if (flowRows.length) {
  fs.writeFileSync(
    path.join(artDir, 'flow-scenario-reconcile.json'),
    JSON.stringify({ runId, generatedAt: new Date().toISOString(), scenarios: flowRows }, null, 2) + '\n',
    'utf8',
  );
}
console.log('Wrote', outMd);