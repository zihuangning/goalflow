const fs = require('fs');
const path = require('path');
const { captureDomSnapshot, checkExpectDom } = require('./dom-snapshot.cjs');
const { collectStoryProbes, checkProbeExpect, checkNodeTime, checkNodeField, probeDelta } = require('./story-probes.cjs');
const { padStep, buildShotFileName, shotMode } = require('./story-pack-layout.cjs');
const { takeStepScreenshot } = require('./explore-page-helpers.cjs');
const { resolveStoryLocator } = require('./story-locator.cjs');
const {
  suppressRitualModal,
  prepareView,
  dismissBlockingUi,
  dismissLightUi,
  attachProbe,
  withTimeout,
  waitBoot,
  STEP_MS,
} = require('./explore-page-helpers.cjs');
const { installScheduleOrderFixtureScript } = require('./schedule-order-fixture.cjs');
const { installRankRepackFixtureScript } = require('./rank-repack-fixture.cjs');
const { runStoryScript } = require('./story-scripts.cjs');
const { runStoryBackup } = require('./story-backup.cjs');
const {
  installStoragePresetScript,
  loadStoragePreset,
  parseStoragePresetBootToken,
} = require('./e2e-storage-presets.cjs');
const { applyFullstackBoot } = require('./fullstack-boot.cjs');
const { filterRunnableBySuite } = require('../../qa/lib/story-suites.cjs');

async function applyStoryBoot(page, boot = []) {
  await applyFullstackBoot(page);
  const list = Array.isArray(boot) ? boot : [boot].filter(Boolean);
  if (list.includes('fixed-noon') || list.includes('fixed-morning') || list.includes('fixed-evening')) {
    const clock = new Date();
    if (list.includes('fixed-morning')) clock.setHours(8, 0, 0, 0);
    else if (list.includes('fixed-evening')) clock.setHours(20, 0, 0, 0);
    else clock.setHours(12, 0, 0, 0);
    await page.clock.setFixedTime(clock);
  }
  for (const token of list) {
    const presetId = parseStoragePresetBootToken(token);
    if (!presetId) continue;
    if (presetId === 'llm-stub') {
      // 假配置必须配套本地响应，不能向模型服务发送测试请求。
      await page.route(/\/chat\/completions(?:\?|$)/, route => route.fulfill({
        json: { choices: [{ message: { content: JSON.stringify({ tasks: [{ text: 'Story 本地分解任务', minutes: 30 }] }) } }] },
      }));
    }
    await page.addInitScript(installStoragePresetScript, loadStoragePreset(presetId).pairs);
  }
  if (list.includes('ritual-off') || list.includes('e2e-quiet')) {
    await suppressRitualModal(page);
  }
  if (list.includes('e2e-quiet')) {
    await page.addInitScript(() => {
      const pad2 = (n) => (n < 10 ? '0' + n : '' + n);
      const now = new Date();
      const dk = now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate());
      const t = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const dow = (t.getDay() + 6) % 7;
      t.setDate(t.getDate() - dow);
      const wk = t.getFullYear() + '-' + pad2(t.getMonth() + 1) + '-' + pad2(t.getDate());
      let meta = {};
      try { meta = JSON.parse(localStorage.getItem('goalfocus.meta.v1') || '{}'); } catch (e) { meta = {}; }
      meta.ritual = Object.assign({}, meta.ritual, { on: false });
      meta.onboarded = true;
      meta.alarmFired = meta.alarmFired || {};
      meta.alarmFired['ritual|' + dk + '|morning'] = true;
      meta.alarmFired['ritual|' + dk + '|evening'] = true;
      meta.alarmFired['weekplan|' + wk] = true;
      localStorage.setItem('goalfocus.meta.v1', JSON.stringify(meta));
    });
  }
  if (list.includes('schedule-fixture')) {
    await page.addInitScript(installScheduleOrderFixtureScript());
  }
  if (list.includes('rank-repack-fixture')) {
    await page.addInitScript(installRankRepackFixtureScript());
  }
  if (list.includes('story-single-wf')) {
    await page.addInitScript(() => {
      localStorage.setItem('goalfocus.workflows.v2', JSON.stringify({
        activeWorkflowId: 'wf0',
        workflows: [{
          id: 'wf0',
          name: '默认目标',
          nodes: [{ id: 'root', text: '根', parentId: null, im: 5, ur: 3, done: false }],
        }],
      }));
    });
  }
}

async function ensureExecListVisible(page, projectName) {
  if (projectName !== 'mobile') return;
  await page.evaluate(() => {
    const d = document.querySelector('details.peach-exec-all');
    if (d) d.open = true;
  });
}

async function applySetTime(page, action, projectName) {
  const { nodeId, wfId, value } = action;
  await ensureExecListVisible(page, projectName);
  const row = page.locator(`#todaySlots .today-row[data-id="${nodeId}"][data-wf="${wfId}"]`);
  const input = row.locator(`input[data-time="${nodeId}"][data-wf="${wfId}"]`);
  if (!await input.isVisible()) await row.locator('[data-rowmore]').click({ timeout: 5000 });
  await input.fill(value, { timeout: 5000 });
  await page.waitForFunction(
    ({ wf, id, prefix }) => {
      try {
        const j = JSON.parse(localStorage.getItem('goalfocus.workflows.v2') || '{}');
        const w = (j.workflows || []).find((x) => x.id === wf);
        const n = (w && w.nodes || []).find((x) => x.id === id);
        return !!(n && String(n.time || '').startsWith(prefix));
      } catch (e) { return false; }
    },
    { wf: wfId, id: nodeId, prefix: value.slice(0, 5) },
    { timeout: 20000 },
  );
}

function stepApplies(step, projectName) {
  if (step.skipUnless === 'mobile' && projectName !== 'mobile') return false;
  if (step.skipUnless === 'desktop' && projectName === 'mobile') return false;
  if (step.only === 'mobile' && projectName !== 'mobile') return false;
  if (step.only === 'desktop' && projectName === 'mobile') return false;
  return true;
}

function writeDomFile(domDir, storyId, stepId, phase, snap) {
  const name = `${storyId}_${stepId}-${phase}.json`;
  const abs = path.join(domDir, name);
  fs.writeFileSync(abs, JSON.stringify(snap, null, 2), 'utf8');
  return name;
}

function storyCapture(page, ctx, story) {
  const mode = shotMode(ctx.shotMode);
  let previous;
  return async (rec, phase) => {
    if (!ctx.captureShots || !ctx.shotDir) return;
    if (mode === 'key' && (phase === 'before' || (rec.ok && !rec.outcome && !rec.keyframe))) return;
    if (mode === 'failures' && (phase === 'before' || rec.ok)) return;
    const suffix = phase === 'before' ? 'Before' : 'After';
    try {
      const target = mode === 'key' && rec.ok && rec.focus
        ? page.locator(rec.focus).filter({ visible: true }).first() : null;
      const png = target
        ? await target.screenshot({ timeout: 5000, animations: 'disabled' })
        : await takeStepScreenshot(page);
      // 仅复用同一旅程的上一帧；探针相同不代表输入框、弹窗或滚动位置相同。
      if (mode === 'full' || (mode === 'key' && !rec.ok) || !previous?.png.equals(png)) {
        ctx.shotOrdinal ||= { n: 0 };
        const ordinal = ++ctx.shotOrdinal.n;
        const name = buildShotFileName({
          viewport: ctx.projectName, storySeq: ctx.storySeq, storyTitle: story.title,
          stepSeq: rec.stepSeq, intent: mode === 'key' && rec.ok ? rec.outcome || rec.intent : rec.intent, phase, shotOrdinal: ordinal,
          failed: phase === 'after' && !rec.ok,
        });
        const abs = path.join(ctx.shotDir, name);
        fs.writeFileSync(abs, png);
        const rel = path.relative(ctx.packRoot || ctx.repoRoot, abs).replace(/\\/g, '/');
        previous = { png, rel, ordinal };
      }
      rec[`screenshot${suffix}`] = previous.rel;
      rec[`screenshot${suffix}At`] = new Date().toISOString();
      rec[`shotOrdinal${suffix}`] = previous.ordinal;
    } catch (error) {
      previous = null;
      const message = `${phase === 'before' ? '操作前' : '操作后'}截图失败：${error.message}`;
      (rec.screenshotErrors ||= []).push(message);
      console.warn(`${story.id} #${rec.stepId} ${message}`);
    }
  };
}

function writePackMetrics(ctx, rec, step) {
  const metaDir = ctx.metaDir || ctx.shotDir;
  if (!metaDir) return;
  const file = path.join(metaDir, `step-${padStep(rec.stepId)}-metrics.json`);
  const payload = {
    storyId: rec.storyId,
    stepId: rec.stepId,
    stepSeq: rec.stepSeq,
    intent: rec.intent,
    outcome: rec.outcome,
    visibleTextActual: rec.visibleTextActual,
    ok: rec.ok,
    skipped: !!rec.skipped,
    expectProbe: step && step.expect && step.expect.probe,
    nodeFieldActual: rec.nodeFieldActual,
    screenshotErrors: rec.screenshotErrors,
    probeBefore: rec.probeBefore || null,
    probeAfter: rec.probeAfter || null,
    probeDelta: rec.probeDelta || {},
    expectFailures: rec.expectFailures || [],
    actionError: rec.actionError,
    screenshotBefore: rec.screenshotBefore || null,
    screenshotAfter: rec.screenshotAfter || null,
    domBefore: rec.domBefore,
    domAfter: rec.domAfter,
  };
  fs.writeFileSync(file, JSON.stringify(payload, null, 2), 'utf8');
}

async function runStory(page, story, ctx) {
  const { base, projectName, domDir, repoRoot, probe } = ctx;
  const records = [];
  const storyId = story.id;
  const capture = storyCapture(page, ctx, story);

  for (const [index, step] of (story.steps || []).entries()) {
    if (!stepApplies(step, projectName)) {
      records.push({
        storyId,
        stepId: step.id,
        stepSeq: index + 1,
        intent: step.intent,
        skipped: true,
        reason: `skipUnless/only vs project=${projectName}`,
      });
      continue;
    }

    const rec = {
      storyId,
      stepId: step.id,
      stepSeq: index + 1,
      expected: step.expect || null,
      outcome: step.outcome,
      keyframe: step.keyframe,
      focus: step.focus,
      actionType: step.action?.type,
      waitSelector: step.waitFor?.selector,
      intent: step.intent,
      ok: false,
      domBefore: null,
      domAfter: null,
      expectFailures: [],
      actionError: null,
      pageErrors: [],
      consoleErrors: [],
    };

    const waitCap = step.waitFor && step.waitFor.timeout ? step.waitFor.timeout : 0;
    const stepBudgetMs = step.timeoutMs ?? Math.max(STEP_MS, waitCap + 8000);

    try {
      await withTimeout(async () => {
        const route = step.goto || step.route;
        if (route) {
          // 控件遍历需展开侧栏；旅程应从用户看到的首页开始，开抽屉由显式步骤负责。
          const hash = route.startsWith('#') ? route : `#/${route}`;
          await prepareView(page, base, hash, { openDrawer: false });
        }

        rec.probeBefore = await collectStoryProbes(page);
        await capture(rec, 'before');

        if (step.snapshot !== 'after-only') {
          const before = await captureDomSnapshot(page);
          rec.domBefore = writeDomFile(domDir, storyId, step.id, 'before', before);
        }

        const action = step.action;
        if (action) {
          if (action.type === 'wait') {
            await page.waitForTimeout(action.ms || 300);
          } else if (action.type === 'advanceClock') {
            // setFixedTime 钉死后 fastForward 往往只推计时器、Date.now 不动。
            // 先解开固定时钟，再快进，最后按目标时刻重新钉住（保留已装时钟，番茄 interval 仍在）。
            const ms = Math.max(0, Number(action.ms) || 0);
            const now = await page.evaluate(() => Date.now());
            await page.clock.setSystemTime(now);
            await page.clock.fastForward(action.ms);
            await page.clock.setFixedTime(now + ms);
          } else if (action.type === 'backup') {
            await runStoryBackup(page, action);
          } else if (action.type === 'press') {
            await page.keyboard.press(action.key || 'Escape');
          } else if (action.type === 'setTime') {
            await applySetTime(page, action, projectName);
          } else if (action.type === 'reload') {
            await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 });
            await waitBoot(page);
            await dismissBlockingUi(page);
          } else if (action.type === 'script') {
            await runStoryScript(page, action.name);
          } else {
            const loc = resolveStoryLocator(page, action.locator);
            if (!loc) throw new Error(`无效 Story 定位器：${JSON.stringify(action.locator)}`);
            await loc.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {});
            if (action.type === 'select') {
              await loc.selectOption(action.value, { timeout: 5000 });
            } else if (action.type === 'fill') {
              await loc.click({ timeout: 5000 });
              await loc.fill(action.value ?? ctx.sampleText ?? '探索测试', { timeout: 5000 });
            } else {
              await loc.click({ timeout: 8000 });
            }
          }
          await page.waitForTimeout(step.settleMs ?? 350);
          // 步间清理会点掉 toast。先读完再关，避免「日期已变化」在断言前被收掉。
          if (String(step.expect?.visibleText?.selector || '').includes('#toast')) {
            const target = page.locator(step.expect.visibleText.selector).filter({ visible: true }).first();
            rec.visibleTextActual = (await target.innerText({ timeout: 5000 })).trim();
            rec.visibleTextChecked = true;
          }
          if (step.fullDismissUi) await dismissBlockingUi(page);
          else await dismissLightUi(page);
        }

        if (step.waitFor) {
          if (step.waitFor.selector) {
            await page.waitForSelector(step.waitFor.selector, { timeout: step.waitFor.timeout || 30000 });
          }
          if (step.waitFor.ms) await page.waitForTimeout(step.waitFor.ms);
        }

        const after = await captureDomSnapshot(page);
        rec.domAfter = writeDomFile(domDir, storyId, step.id, 'after', after);

        const storage = await page.evaluate(() => {
          const keys = [
            'goalflow.todayWfFilter', 'goalfocus.meta.v1', 'goalfocus.workflows.v2',
            'gf_llm_model', 'gf_llm_key', 'gf_llm_base',
          ];
          const o = {};
          keys.forEach((k) => { o[k] = localStorage.getItem(k); });
          return o;
        });
        rec.expectFailures = step.expect
          ? checkExpectDom(after.probe, step.expect, storage)
          : [];
        const probes = await collectStoryProbes(page);
        rec.probeAfter = probes;
        rec.probe = probes;
        rec.probeDelta = probeDelta(rec.probeBefore, probes);
        if (step.expect && step.expect.probe) {
          rec.expectFailures.push(...checkProbeExpect(probes, step.expect.probe));
        }
        if (step.expect?.visibleText) {
          const { selector, contains } = step.expect.visibleText;
          if (!rec.visibleTextChecked) {
            const target = page.locator(selector).filter({ visible: true }).first();
            rec.visibleTextActual = (await target.innerText({ timeout: 5000 })).trim();
          }
          if (!String(rec.visibleTextActual || '').includes(contains)) {
            rec.expectFailures.push(`${selector} 应显示「${contains}」，实际「${String(rec.visibleTextActual || '').slice(0, 120)}」`);
          }
        }
        if (step.expect?.inputValue) {
          const { selector, equals } = step.expect.inputValue;
          const value = await page.locator(selector).filter({ visible: true }).first().inputValue({ timeout: 5000 });
          if (value !== equals) rec.expectFailures.push(`${selector} 应为「${equals}」，实际「${value}」`);
        }
        if (step.expect?.workflowOrder) {
          const actual = JSON.parse(storage['goalfocus.meta.v1'] || '{}').prefs?.todayWfOrder;
          if (JSON.stringify(actual) !== JSON.stringify(step.expect.workflowOrder)) {
            rec.expectFailures.push(`项目顺序期望 ${step.expect.workflowOrder}，实际 ${actual}`);
          }
        }
        if (step.expect?.pendingAction) {
          const { text, wfId } = step.expect.pendingAction;
          const pending = JSON.parse(storage['goalfocus.meta.v1'] || '{}').pendingActions || [];
          rec.pendingOwners = pending.filter(a => a.text === text).map(a => a.wfId);
          if (rec.pendingOwners.length !== 1 || rec.pendingOwners[0] !== wfId) {
            rec.expectFailures.push(`待确认行动「${text}」应该仅归属 ${wfId}，实际 ${JSON.stringify(rec.pendingOwners)}`);
          }
        }
        if (step.expect && step.expect.nodeTime) {
          const nt = step.expect.nodeTime;
          const ok = await checkNodeTime(page, nt.wfId, nt.nodeId, nt.prefix);
          if (!ok) rec.expectFailures.push(`节点 ${nt.wfId}|${nt.nodeId} 时刻应以 ${nt.prefix} 开头`);
        }
        if (step.expect && step.expect.nodeField) {
          const nf = step.expect.nodeField;
          const r = await checkNodeField(page, nf);
          rec.nodeFieldActual = r.value;
          if (!r.ok) {
            rec.expectFailures.push(`节点 ${nf.wfId}|${nf.nodeId}.${nf.field} 未满足（${r.reason}），实际「${r.value}」`);
          }
        }

        if (rec.expectFailures.length) {
          throw new Error(`期望未满足: ${rec.expectFailures.join('; ')}`);
        }
        rec.ok = true;
      }, stepBudgetMs, `${storyId}:${step.id}`);
    } catch (e) {
      rec.actionError = String(e.message || e);
      try {
        rec.probeAfter ||= await collectStoryProbes(page);
        rec.probeDelta = probeDelta(rec.probeBefore, rec.probeAfter);
        if (!rec.domAfter) {
          const after = await captureDomSnapshot(page);
          rec.domAfter = writeDomFile(domDir, storyId, step.id, 'after-fail', after);
        }
      } catch (e2) { /* ignore */ }
    }

    if (probe.pageErrors?.length) {
      rec.ok = false;
      rec.actionError ||= '页面异常：' + probe.pageErrors.join('；');
    }
    await capture(rec, 'after');
    if (step && step.expect && step.expect.probe) rec.expectProbe = step.expect.probe;
    writePackMetrics(ctx, rec, step);

    rec.pageErrors = [...(probe.pageErrors || [])];
    rec.consoleErrors = [...(probe.consoleErrors || [])];
    probe.pageErrors.length = 0;
    probe.consoleErrors.length = 0;

    if (rec.domBefore) {
      rec.domBefore = path.relative(repoRoot, path.join(domDir, rec.domBefore)).replace(/\\/g, '/');
    }
    if (rec.domAfter && !rec.domAfter.includes('/')) {
      rec.domAfter = path.relative(repoRoot, path.join(domDir, rec.domAfter)).replace(/\\/g, '/');
    }

    records.push(rec);
  }
  return records;
}

module.exports = {
  applyStoryBoot,
  runStory,
  loadStoriesFromCatalog,
  resolveRunnableStoryFiles,
};

function loadStoriesFromCatalog(repoRoot, opts = {}) {
  const catalogPath = path.join(repoRoot, 'scripts/qa/stories/_catalog.json');
  if (!fs.existsSync(catalogPath)) return [];
  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  const dir = path.join(repoRoot, 'scripts/qa/stories');
  let list = catalog.runnableStoryFiles || catalog.storyFiles || [];
  list = filterRunnableBySuite(repoRoot, list, opts);
  return list.map((f) => {
    const p = path.join(dir, f);
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  });
}

function resolveRunnableStoryFiles(repoRoot, opts = {}) {
  const catalogPath = path.join(repoRoot, 'scripts/qa/stories/_catalog.json');
  if (!fs.existsSync(catalogPath)) return [];
  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  const list = catalog.runnableStoryFiles || catalog.storyFiles || [];
  return filterRunnableBySuite(repoRoot, list, opts);
}