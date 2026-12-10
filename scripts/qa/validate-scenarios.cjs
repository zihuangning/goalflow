#!/usr/bin/env node
/**
 * 校验 scripts/qa/scenarios/*.json 与 scripts/tests/flow/*.cjs 一一对应。
 *   node scripts/qa/validate-scenarios.cjs
 */
const fs = require('fs');
const path = require('path');

const DEFAULT_ROOT = path.join(__dirname, '..', '..');

function validateScenarios(root = DEFAULT_ROOT) {
  const scenariosDir = path.join(root, 'scripts/qa/scenarios');
  const flowDir = path.join(root, 'scripts/tests/flow');
  const errors = [];
  const scenarios = [];

  if (!fs.existsSync(scenariosDir)) {
    return { ok: false, errors: ['缺少目录 scripts/qa/scenarios'], scenarios: [] };
  }
  if (!fs.existsSync(flowDir)) {
    return { ok: false, errors: ['缺少目录 scripts/tests/flow'], scenarios: [] };
  }

  const flowFiles = fs
    .readdirSync(flowDir)
    .filter((f) => f.endsWith('.cjs'))
    .sort();
  const jsonFiles = fs
    .readdirSync(scenariosDir)
    .filter((f) => f.endsWith('.json') && f !== '_catalog.json')
    .sort();

  const bySuiteBasename = new Map();

  for (const file of jsonFiles) {
    const fullPath = path.join(scenariosDir, file);
    let data;
    try {
      data = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
    } catch (e) {
      errors.push(`${file}: JSON 解析失败 — ${e.message}`);
      continue;
    }
    for (const key of ['id', 'title', 'flowSuite', 'steps']) {
      if (data[key] == null || data[key] === '') errors.push(`${file}: 缺少 ${key}`);
    }
    if (data.id && data.id !== file.replace(/\.json$/, '')) {
      errors.push(`${file}: id 应为 ${file.replace(/\.json$/, '')}`);
    }
    if (!Array.isArray(data.steps) || data.steps.length === 0) {
      errors.push(`${file}: steps 必须为非空数组`);
    } else {
      data.steps.forEach((step, i) => {
        if (!step || (!step.action && !step.expect)) {
          errors.push(`${file}: steps[${i}] 需含 action 或 expect`);
        }
      });
    }
    const suiteRel = data.flowSuite;
    const suiteAbs = path.join(root, suiteRel.replace(/\//g, path.sep));
    if (!fs.existsSync(suiteAbs)) {
      errors.push(`${file}: flowSuite 不存在 — ${data.flowSuite}`);
    } else {
      const base = path.basename(suiteAbs);
      if (bySuiteBasename.has(base)) {
        errors.push(`${file}: 与 ${bySuiteBasename.get(base)} 重复绑定 ${base}`);
      } else {
        bySuiteBasename.set(base, file);
      }
    }
    scenarios.push({ file, id: data.id, flowSuite: data.flowSuite, matrixIds: data.matrixIds || [] });
  }

  for (const flow of flowFiles) {
    if (!bySuiteBasename.has(flow)) {
      errors.push(`缺少场景 JSON：flow/${flow}`);
    }
  }

  const catalogPath = path.join(scenariosDir, '_catalog.json');
  if (!fs.existsSync(catalogPath)) {
    errors.push('缺少 _catalog.json');
  } else {
    try {
      const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
      const listed = new Set(catalog.scenarioFiles || []);
      for (const f of jsonFiles) {
        if (!listed.has(f)) errors.push(`_catalog.json 未列出 ${f}`);
      }
      if ((catalog.scenarioFiles || []).length !== jsonFiles.length) {
        errors.push('_catalog.json scenarioFiles 数量与目录 JSON 不一致');
      }
    } catch (e) {
      errors.push(`_catalog.json 解析失败 — ${e.message}`);
    }
  }

  return { ok: errors.length === 0, errors, scenarios, flowFiles, jsonFiles };
}

if (require.main === module) {
  const result = validateScenarios();
  if (result.ok) {
    console.log(`✓ 场景校验通过（${result.jsonFiles.length} 个 JSON ↔ ${result.flowFiles.length} 个 flow）`);
    process.exit(0);
  }
  console.error('✗ 场景校验失败:');
  result.errors.forEach((e) => console.error('  -', e));
  process.exit(1);
}

module.exports = { validateScenarios };