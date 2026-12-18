const fs = require('fs');
const path = require('path');

function loadStorySuites(repoRoot) {
  const p = path.join(repoRoot, 'scripts/qa/story-suites.json');
  if (!fs.existsSync(p)) return { schemaVersion: 0, suites: {} };
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function listStorySuiteIds(repoRoot) {
  const data = loadStorySuites(repoRoot);
  return ['journeys', ...Object.keys(data.suites || {})].sort();
}

/**
 * @param {string} repoRoot
 * @param {{ suite?: string }} [opts]
 * @returns {string[]} runnable 文件名（与 catalog runnableStoryFiles 同源格式）
 */
function filterRunnableBySuite(repoRoot, runnableList, opts = {}) {
  const suite = (opts.suite || process.env.GF_STORY_SUITE || '').trim();
  if (!suite || suite === 'full') return runnableList.slice();
  if (suite === 'journeys') {
    const files = runnableList.filter(file => {
      const story = JSON.parse(fs.readFileSync(path.join(repoRoot, 'scripts/qa/stories', file), 'utf8'));
      return story.steps.some(step => step.outcome);
    });
    if (!files.length) throw new Error('未找到声明业务结果的 Story');
    return files;
  }
  const data = loadStorySuites(repoRoot);
  const def = (data.suites || {})[suite];
  if (!def) throw new Error(`未知 Story 套件 "${suite}"；可选: ${listStorySuiteIds(repoRoot).join(', ')}, full`);
  const allowed = new Set(def.stories || []);
  const filtered = runnableList.filter((f) => allowed.has(f));
  if (!filtered.length) throw new Error(`套件 "${suite}" 与当前 catalog 无交集`);
  const missing = [...allowed].filter((f) => !runnableList.includes(f));
  if (missing.length) {
    console.warn(`[story-suite] 套件 "${suite}" 含未在 runnable 列表中的项: ${missing.join(', ')}`);
  }
  return filtered;
}

function validateStorySuites(repoRoot, runnableList) {
  const errors = [];
  const data = loadStorySuites(repoRoot);
  const runnable = new Set(runnableList);
  for (const [suiteId, def] of Object.entries(data.suites || {})) {
    for (const f of def.stories || []) {
      if (!runnable.has(f)) errors.push(`story-suites.${suiteId}: 未在 runnableStoryFiles: ${f}`);
    }
    if (!(def.stories || []).length) errors.push(`story-suites.${suiteId}: stories 为空`);
  }
  return errors;
}

module.exports = {
  loadStorySuites,
  listStorySuiteIds,
  filterRunnableBySuite,
  validateStorySuites,
};