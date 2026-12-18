/**
 * Story 全量探索：catalog 内全部 story；pack 模式逐步截图 + 探针前后对比。
 * 环境：GF_STORY_PACK_ROOT=artifacts/story-pack/<runId>  GF_STORY_CAPTURE=1
 */
const fs = require('fs');
const path = require('path');
const { test } = require('@playwright/test');
const {
  applyStoryBoot,
  runStory,
  loadStoriesFromCatalog,
} = require('./lib/story-runner.cjs');
const {
  fullstackEnabled,
  attachCloudApiTrafficLog,
  flushFullstackHttpLogs,
  resolveFullstackConfig,
} = require('./lib/fullstack-boot.cjs');
const { attachProbe } = require('./lib/explore-page-helpers.cjs');
const { storyFolderName, SHOT_NAMING, shotMode } = require('./lib/story-pack-layout.cjs');

const BASE = process.env.GF_BASE_URL || 'http://127.0.0.1:4173';
const REPO_ROOT = path.join(__dirname, '..', '..');
const PACK_ROOT = path.resolve(
  process.env.GF_STORY_PACK_ROOT
    ? (path.isAbsolute(process.env.GF_STORY_PACK_ROOT)
      ? process.env.GF_STORY_PACK_ROOT
      : path.join(REPO_ROOT, process.env.GF_STORY_PACK_ROOT))
    : path.join(__dirname, 'artifacts', 'story-explore'),
);
const CAPTURE = process.env.GF_STORY_CAPTURE === '1' || !!process.env.GF_STORY_PACK_ROOT;
const SAMPLE_TEXT = '探索测试_' + Date.now();
const SHOTS_DIR = 'shots';
const SHOT_ORDINAL_FILE = '.shot-ordinal.json';

function loadShotOrdinal(packRoot) {
  try {
    const p = path.join(packRoot, SHOT_ORDINAL_FILE);
    if (!fs.existsSync(p)) return 0;
    return JSON.parse(fs.readFileSync(p, 'utf8')).n || 0;
  } catch (e) {
    return 0;
  }
}

function saveShotOrdinal(packRoot, n) {
  fs.writeFileSync(
    path.join(packRoot, SHOT_ORDINAL_FILE),
    JSON.stringify({ n }, null, 2) + '\n',
    'utf8',
  );
}

function saveManifest(outDir, manifest) {
  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
}

test.describe('Story 探索（DOM 快照驱动）', () => {
  test('执行 catalog 内全部 story', async ({ browser }, testInfo) => {
    test.setTimeout(90 * 60 * 1000);
    const proj = testInfo.project.name;
    const outDir = path.join(PACK_ROOT, proj);
    const domDir = path.join(outDir, '_dom');
    fs.mkdirSync(domDir, { recursive: true });
    fs.mkdirSync(outDir, { recursive: true });
    const flatShotsDir = path.join(PACK_ROOT, SHOTS_DIR);
    fs.mkdirSync(flatShotsDir, { recursive: true });
    const shotOrdinal = { n: loadShotOrdinal(PACK_ROOT) };
    const httpLogPath = path.join(PACK_ROOT, 'cloud-http-traffic.jsonl');
    if (fullstackEnabled() && fs.existsSync(httpLogPath)) fs.unlinkSync(httpLogPath);
    const trafficBucket = [];
    const fsConfig = resolveFullstackConfig();

    const suite = process.env.GF_STORY_SUITE || '';
    const stories = loadStoriesFromCatalog(REPO_ROOT);
    const manifest = {
      kind: 'story-pack',
      decisionBasis: 'dom-snapshot+probe',
      project: proj,
      base: BASE,
      packRoot: path.relative(REPO_ROOT, PACK_ROOT).replace(/\\/g, '/'),
      capturedAt: new Date().toISOString(),
      storySuite: suite || 'full',
      sampleText: SAMPLE_TEXT,
      captureShots: CAPTURE,
      shotsDir: SHOTS_DIR,
      shotMode: shotMode(),
      shotNaming: SHOT_NAMING,
      stories: stories.map((s) => ({
        id: s.id, title: s.title, matrixIds: s.matrixIds || [], viewports: s.viewports,
        stepCount: s.steps.length, outcomes: s.steps.filter(step => step.outcome).map(step => step.id),
      })),
      steps: [],
    };

    let storySeq = 0;
    for (const story of stories) {
      if (story.viewports && !story.viewports.includes(proj)) {
        manifest.steps.push({
          storyId: story.id,
          storySeq: null,
          skippedStory: true,
          reason: `viewports ${(story.viewports || []).join(',')} 不含 ${proj}`,
        });
        saveManifest(outDir, manifest);
        continue;
      }

      storySeq += 1;
      const folder = storyFolderName(storySeq, story.id);
      const metaDir = path.join(outDir, folder);
      fs.mkdirSync(metaDir, { recursive: true });
      fs.writeFileSync(
        path.join(metaDir, 'story.meta.json'),
        JSON.stringify({ seq: storySeq, folder, ...story }, null, 2),
        'utf8',
      );

      const pUse = testInfo.project.use || {};
      const ctx = await browser.newContext({
        viewport: pUse.viewport,
        isMobile: pUse.isMobile,
        hasTouch: pUse.hasTouch,
      });
      const page = await ctx.newPage();
      await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
      if (fullstackEnabled()) attachCloudApiTrafficLog(page, trafficBucket, fsConfig);
      const probe = attachProbe(page);

      if (story.steps.some(s => s.action?.type === 'advanceClock')) {
        const noon = new Date();
        noon.setHours(12, 0, 0, 0);
        await page.clock.install({ time: noon });
      }
      await applyStoryBoot(page, story.boot || ['e2e-quiet']);
      await page.goto(`${BASE}/index.html`, { waitUntil: 'domcontentloaded', timeout: 60000 });

      const recs = await runStory(page, story, {
        base: BASE,
        projectName: proj,
        domDir,
        repoRoot: REPO_ROOT,
        packRoot: PACK_ROOT,
        shotDir: flatShotsDir,
        metaDir,
        storySeq,
        storyId: story.id,
        shotOrdinal,
        shotMode: manifest.shotMode,
        captureShots: CAPTURE,
        probe,
        sampleText: SAMPLE_TEXT,
      });

      for (const rec of recs) {
        rec.storySeq = storySeq;
        rec.storyFolder = folder;
        rec.storyTitle = story.title;
        manifest.steps.push(rec);
        if (!rec.skipped && !rec.ok) {
          const reason = rec.expectFailures?.join('; ') || rec.actionError?.split('\n')[0] || '未知错误';
          console.error(`[${proj}] ${story.id} #${rec.stepId} ${rec.intent}：${reason}`);
        }
      }
      saveManifest(outDir, manifest);
      if (fullstackEnabled()) {
        await flushFullstackHttpLogs(page, trafficBucket, httpLogPath);
      }
      await ctx.close();
    }

    manifest.summary = {
      storyCount: storySeq,
      stepRecords: manifest.steps.filter((s) => !s.skippedStory).length,
      failed: manifest.steps.filter((s) => !s.skipped && !s.skippedStory && !s.ok).length,
      screenshotErrors: manifest.steps.reduce((n, s) => n + (s.screenshotErrors?.length || 0), 0),
      skippedSteps: manifest.steps.filter((s) => s.skipped).length,
    };
    saveManifest(outDir, manifest);
    if (CAPTURE) saveShotOrdinal(PACK_ROOT, shotOrdinal.n);

    await test.info().attach('manifest.json', {
      path: path.join(outDir, 'manifest.json'),
      contentType: 'application/json',
    });

    if (manifest.summary.failed || manifest.summary.screenshotErrors) {
      throw new Error(
        `Story Pack 有 ${manifest.summary.failed} 个失败步骤，${manifest.summary.screenshotErrors} 次截图失败：${path.join(outDir, 'manifest.json')}`,
      );
    }
  });
});