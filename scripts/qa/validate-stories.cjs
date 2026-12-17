#!/usr/bin/env node
/**
 * 校验 scripts/qa/stories/*.json
 *   node scripts/qa/validate-stories.cjs
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const storiesDir = path.join(ROOT, 'scripts/qa/stories');
const { validateStorySuites } = require('./lib/story-suites.cjs');
const { storyScriptMap } = require('../e2e/lib/story-scripts.cjs');

function validateStories() {
  const errors = [];
  const scripts = storyScriptMap();
  if (!fs.existsSync(storiesDir)) {
    return { ok: false, errors: ['缺少 scripts/qa/stories'] };
  }
  const catalogPath = path.join(storiesDir, '_catalog.json');
  if (!fs.existsSync(catalogPath)) errors.push('缺少 _catalog.json');
  const files = fs
    .readdirSync(storiesDir)
    .filter((f) => f.endsWith('.json') && f !== '_catalog.json')
    .sort();

  let catalog;
  try {
    catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  } catch (e) {
    return { ok: false, errors: [`_catalog.json: ${e.message}`] };
  }
  const runnable = new Set(catalog.runnableStoryFiles || catalog.storyFiles || []);
  for (const f of runnable) {
    if (!files.includes(f)) errors.push(`runnable 列出但文件不存在: ${f}`);
  }
  for (const f of files) {
    if (!runnable.has(f)) errors.push(`存在 JSON 但未在 runnableStoryFiles: ${f}`);
  }
  const backlog = catalog.backlogIds || [];
  if ((catalog.targetStoryCount || 0) > 0) {
    const total = runnable.size + backlog.length;
    if (total < catalog.targetStoryCount) {
      errors.push(`目录条目 ${total} < targetStoryCount ${catalog.targetStoryCount}`);
    }
  }
  if (runnable.size < 40) {
    errors.push(`runnable Story 仅 ${runnable.size}，全量目标 ≥40`);
  }
  const catalogMd = path.join(ROOT, 'docs/qa/STORY-CATALOG.md');
  if (!fs.existsSync(catalogMd)) errors.push('缺少 docs/qa/STORY-CATALOG.md');

  for (const file of files) {
    let data;
    try {
      data = JSON.parse(fs.readFileSync(path.join(storiesDir, file), 'utf8'));
    } catch (e) {
      errors.push(`${file}: JSON ${e.message}`);
      continue;
    }
    if (data.id !== file.replace(/\.json$/, '')) errors.push(`${file}: id 与文件名不一致`);
    for (const k of ['id', 'title', 'steps']) {
      if (data[k] == null) errors.push(`${file}: 缺少 ${k}`);
    }
    if (!Array.isArray(data.steps) || !data.steps.length) errors.push(`${file}: steps 为空`);
    data.steps?.forEach((step, i) => {
      if (!step.id || !step.intent) errors.push(`${file} steps[${i}]: 需 id + intent`);
      const hasNav = step.goto || step.route || step.action || step.waitFor;
      if (!hasNav && !step.expect) {
        errors.push(`${file} steps[${i}]: 需 goto/route/action/waitFor 或 expect`);
      }
      if (step.action && !['click', 'fill', 'wait', 'press', 'setTime', 'reload', 'script'].includes(step.action.type)) {
        errors.push(`${file} steps[${i}]: 未知 action.type`);
      }
      if (step.action && step.action.type === 'setTime') {
        if (!step.action.nodeId || !step.action.wfId || !step.action.value) {
          errors.push(`${file} steps[${i}]: setTime 需 nodeId/wfId/value`);
        }
      }
      if (step.action && ['click', 'fill'].includes(step.action.type) && !step.action.locator) {
        errors.push(`${file} steps[${i}]: click/fill 需 locator`);
      }
      if (step.action?.type === 'script') {
        const { name } = step.action;
        if (typeof name !== 'string' || !name) {
          errors.push(`${file} steps[${i}]: script 需非空字符串 name`);
        } else if (!Object.hasOwn(scripts, name)) {
          errors.push(`${file} steps[${i}]: 未登记的脚本 ${name}`);
        }
      }
    });
  }
  const runnableArr = [...runnable];
  errors.push(...validateStorySuites(ROOT, runnableArr));
  return { ok: !errors.length, errors, count: files.length };
}

if (require.main === module) {
  const r = validateStories();
  if (r.ok) {
    console.log(`✓ Story 校验通过（${r.count} 个）`);
    process.exit(0);
  }
  console.error('✗ Story 校验失败:');
  r.errors.forEach((e) => console.error('  -', e));
  process.exit(1);
}

module.exports = { validateStories };