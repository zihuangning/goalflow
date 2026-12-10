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
  reconcileMatrix,
  repoRoot,
} from './lib.mjs';

function argValue(flag) {
  const i = process.argv.indexOf(flag);
  return i >= 0 ? process.argv[i + 1] : undefined;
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
const rows = reconcileMatrix(report, checklist);

const gaps = rows.filter((r) => r.regressionCoverage === '缺口');
const md = [
  `# GoalFlow QA 报告 · ${runId}`,
  '',
  `- 时间：${report.at}`,
  `- 流水线：${report.summary?.ok ? '**通过**' : '**失败**'}（${(report.summary?.failed || []).join(', ') || '—'}）`,
  `- E2E：${report.e2eRan ? '已跑' : '未跑（加 \`--e2e\` 启用）'}`,
  '',
  '## 双视口矩阵对账（T-01–T-12）',
  '',
  '| ID | 场景 | U | S | V | E | 结论 |',
  '|----|------|---|---|---|---|------|',
  ...rows.map((r) =>
    `| ${r.id} | ${escapeMdCell(r.scenario)} | ${r.layers.U} | ${r.layers.S} | ${r.layers.V} | ${r.layers.E} | ${r.regressionCoverage} |`,
  ),
  '',
  gaps.length
    ? `## 自动化缺口（${gaps.length}）\n\n${gaps.map((g) => `- **${g.id}** ${g.scenario}`).join('\n')}\n`
    : '## 自动化缺口\n\n无（矩阵列出的自动化项均已对上本次跑结果）。\n',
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
console.log('Wrote', outMd);