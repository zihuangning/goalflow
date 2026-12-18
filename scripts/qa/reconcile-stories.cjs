#!/usr/bin/env node
/**
 * Story Pack manifest → story-reconcile.json（期望 vs 实际）
 *   node scripts/qa/reconcile-stories.cjs --dir <packRoot> [--out <path>]
 *   node scripts/qa/reconcile-stories.cjs --dir artifacts/goalflow-qa/<runId>/story-pack
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const STORIES_DIR = path.join(ROOT, 'scripts/qa/stories');

function arg(flag) {
  const i = process.argv.indexOf(flag);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function packDirFromArgs() {
  const d = arg('--dir');
  if (!d) {
    console.error('用法: reconcile-stories.cjs --dir <pack 根目录> [--out <json 路径>]');
    process.exit(1);
  }
  return path.isAbsolute(d) ? d : path.join(ROOT, d);
}

function loadCatalog() {
  const p = path.join(STORIES_DIR, '_catalog.json');
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function loadStoryDef(storyId) {
  const file = path.join(STORIES_DIR, `${storyId}.json`);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function stepExpectSummary(step) {
  if (!step || !step.expect) return null;
  const e = step.expect;
  const out = {};
  if (e.probe) out.probe = e.probe;
  if (e.localStorage) out.localStorage = e.localStorage;
  if (e.hash != null) out.hash = e.hash;
  if (e.activeView != null) out.activeView = e.activeView;
  if (e.selectorVisible) out.selectorVisible = e.selectorVisible;
  if (e.bodyClassIncludes) out.bodyClassIncludes = e.bodyClassIncludes;
  if (e.bodyClassExcludes) out.bodyClassExcludes = e.bodyClassExcludes;
  if (e.nodeTime) out.nodeTime = e.nodeTime;
  if (e.navShell) out.navShell = e.navShell;
  return Object.keys(out).length ? out : { _raw: e };
}

function actualSummary(rec) {
  return {
    visibleText: rec.visibleTextActual,
    pendingOwners: rec.pendingOwners,
    nodeField: rec.nodeFieldActual,
    screenshotErrors: rec.screenshotErrors || [],
    pageErrors: rec.pageErrors || [],
    probeAfter: rec.probeAfter || null,
    probeDelta: rec.probeDelta || {},
    expectFailures: rec.expectFailures || [],
    actionError: rec.actionError || null,
  };
}

function buildFromManifest(packDir, project, manifest) {
  const steps = (manifest.steps || []).filter((s) => !s.skippedStory);
  const byStory = new Map();

  for (const rec of steps) {
    if (!rec.storyId) continue;
    if (!byStory.has(rec.storyId)) {
      byStory.set(rec.storyId, { storyId: rec.storyId, storyTitle: rec.storyTitle, steps: [] });
    }
    const def = loadStoryDef(rec.storyId);
    const defStep = def && (def.steps || []).find((s) => String(s.id) === String(rec.stepId));
    byStory.get(rec.storyId).steps.push({
      viewport: project,
      stepId: rec.stepId,
      intent: rec.intent,
      skipped: !!rec.skipped,
      ok: !!rec.ok && !rec.screenshotErrors?.length && !rec.pageErrors?.length,
      outcome: rec.outcome,
      expected: rec.expected === undefined ? stepExpectSummary(defStep) : rec.expected,
      actual: actualSummary(rec),
      screenshotBefore: rec.screenshotBefore || null,
      screenshotAfter: rec.screenshotAfter || null,
    });
  }

  const stories = [...byStory.values()].map((s) => {
    const active = s.steps.filter((x) => !x.skipped);
    const def = loadStoryDef(s.storyId);
    return {
      ...s,
      matrixIds: (def && def.matrixIds) || [],
      stepsTotal: active.length,
      failed: active.filter((x) => !x.ok).length,
      skipped: s.steps.filter((x) => x.skipped).length,
      ok: active.length > 0 && active.every((x) => x.ok),
    };
  });

  return {
    project,
    storyCount: stories.length,
    failedSteps: stories.reduce((n, s) => n + s.failed, 0),
    stories,
  };
}

function rollupByMatrix(projects) {
  const catalog = loadCatalog();
  const coverage = catalog.matrixCoverage || {};
  const rows = [];
  for (const [matrixId, storyIds] of Object.entries(coverage)) {
    const perStory = storyIds.map((sid) => {
      const hits = projects.flatMap((p) => {
        const st = p.stories.find((x) => x.storyId === sid);
        return st ? [{ project: p.project, ok: st.ok, failed: st.failed }] : [];
      });
      return { storyId: sid, hits, ok: hits.length > 0 && hits.every((h) => h.ok) };
    });
    rows.push({
      matrixId,
      storyIds,
      ok: perStory.length > 0 && perStory.every((s) => s.ok),
      stories: perStory,
    });
  }
  return rows;
}

function main() {
  const packDir = packDirFromArgs();
  const outPath = arg('--out')
    ? (path.isAbsolute(arg('--out')) ? arg('--out') : path.join(ROOT, arg('--out')))
    : path.join(packDir, 'story-reconcile.json');

  const projects = [];
  for (const project of ['desktop', 'mobile']) {
    const dir = path.join(packDir, project);
    const mf = path.join(dir, 'manifest.json');
    if (!fs.existsSync(mf)) continue;
    const manifest = JSON.parse(fs.readFileSync(mf, 'utf8'));
    projects.push(buildFromManifest(packDir, project, manifest));
  }

  if (!projects.length) {
    console.error('未找到 manifest.json（desktop/mobile）');
    process.exit(1);
  }

  const payload = {
    generatedAt: new Date().toISOString(),
    packDir,
    projects,
    matrixRollup: rollupByMatrix(projects),
    summary: {
      failedSteps: projects.reduce((n, p) => n + p.failedSteps, 0),
      storyCount: projects.reduce((n, p) => n + p.storyCount, 0),
    },
  };

  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log('已写入', outPath);
  console.log('  失败步:', payload.summary.failedSteps);
}

main();