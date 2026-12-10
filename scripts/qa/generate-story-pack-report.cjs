#!/usr/bin/env node
/**
 * Story Pack 报告：REPORT.md + index.html（按序号浏览前后截图与探针对比）
 *   node scripts/qa/generate-story-pack-report.cjs --dir artifacts/story-pack/<runId>
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');

function argDir() {
  const i = process.argv.indexOf('--dir');
  if (i === -1 || !process.argv[i + 1]) {
    console.error('用法: node generate-story-pack-report.cjs --dir <pack 根目录>');
    process.exit(1);
  }
  const d = process.argv[i + 1];
  return path.isAbsolute(d) ? d : path.join(ROOT, d);
}

function loadManifest(projDir) {
  const p = path.join(projDir, 'manifest.json');
  if (!fs.existsSync(p)) return null;
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/"/g, '&quot;');
}

/** manifest 内截图路径 → pack 根相对 href（兼容旧 per-story / per-view口 shots） */
function shotHref(packDir, project, rel) {
  if (!rel) return null;
  const n = String(rel).replace(/\\/g, '/');
  const tries = [
    n,
    n.startsWith('shots/') ? n : `shots/${n.replace(/^.*\//, '')}`,
    `${project}/${n}`,
    `${project}/shots/${path.basename(n)}`,
  ];
  for (const c of tries) {
    if (fs.existsSync(path.join(packDir, c))) return c.replace(/\\/g, '/');
  }
  return n.startsWith('shots/') ? n : `${project}/${n}`;
}

function formatProbeTable(delta, expectFailures, expectProbe) {
  const rows = [];
  if (expectProbe) {
    rows.push(`<tr><td colspan="3"><strong>期望 probe</strong> <code>${esc(JSON.stringify(expectProbe))}</code></td></tr>`);
  }
  const keys = Object.keys(delta || {});
  if (!keys.length) rows.push('<tr><td colspan="3"><em>本步探针无变化</em></td></tr>');
  else {
    for (const k of keys) {
      const d = delta[k];
      rows.push(`<tr><td>${esc(k)}</td><td><pre>${esc(JSON.stringify(d.before, null, 0))}</pre></td><td><pre>${esc(JSON.stringify(d.after, null, 0))}</pre></td></tr>`);
    }
  }
  if (expectFailures && expectFailures.length) {
    rows.push(`<tr><td colspan="3" class="fail">${esc(expectFailures.join(' · '))}</td></tr>`);
  }
  return rows.join('\n');
}

function buildHtml(packDir, manifests) {
  const sections = [];
  const toc = [];

  for (const { project, manifest } of manifests) {
    const steps = (manifest.steps || []).filter((s) => s.storyFolder && !s.skippedStory);
    const byFolder = new Map();
    for (const s of steps) {
      if (!byFolder.has(s.storyFolder)) byFolder.set(s.storyFolder, []);
      byFolder.get(s.storyFolder).push(s);
    }
    const folders = [...byFolder.keys()].sort();

    for (const folder of folders) {
      const list = byFolder.get(folder).sort((a, b) => String(a.stepId).localeCompare(String(b.stepId)));
      const head = list[0];
      const anchor = `${project}-${folder}`;
      const status = list.some((x) => !x.skipped && !x.ok) ? 'fail' : 'ok';
      toc.push(`<li class="${status}"><a href="#${anchor}">[${project}] ${esc(folder)} · ${esc(head.storyTitle || head.storyId)}</a></li>`);

      let body = `<section id="${anchor}" class="story ${status}"><h2>${esc(folder)} <span class="proj">${esc(project)}</span></h2>`;
      body += `<p>${esc(head.storyTitle || '')}</p>`;

      for (const rec of list) {
        if (rec.skipped) {
          body += `<div class="step skip"><h3>步 ${esc(rec.stepId)} · ${esc(rec.intent)}</h3><p>跳过：${esc(rec.reason)}</p></div>`;
          continue;
        }
        const relBefore = shotHref(packDir, project, rec.screenshotBefore);
        const relAfter = shotHref(packDir, project, rec.screenshotAfter);
        const stepCls = rec.ok ? 'ok' : 'fail';
        body += `<div class="step ${stepCls}"><h3>步 ${esc(rec.stepId)} · ${esc(rec.intent)} ${rec.ok ? '✓' : '✗'}</h3>`;
        if (rec.actionError) body += `<p class="fail">${esc(rec.actionError)}</p>`;
        body += `<h4>截图对比</h4><div class="shots">`;
        if (relBefore && fs.existsSync(path.join(packDir, relBefore))) {
          body += `<figure><figcaption>前</figcaption><img src="${esc(relBefore)}" alt="before" loading="lazy"/></figure>`;
        }
        if (relAfter && fs.existsSync(path.join(packDir, relAfter))) {
          body += `<figure><figcaption>后</figcaption><img src="${esc(relAfter)}" alt="after" loading="lazy"/></figure>`;
        }
        if (!relBefore && !relAfter) body += '<p><em>无截图</em></p>';
        body += `</div><h4>关键指标（前 → 后）</h4><table><thead><tr><th>字段</th><th>前</th><th>后</th></tr></thead><tbody>`;
        body += formatProbeTable(rec.probeDelta, rec.expectFailures, rec.expectProbe);
        body += `</tbody></table></div>`;
      }
      body += '</section>';
      sections.push(body);
    }
  }

  return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"/><title>GoalFlow Story Pack</title>
<style>
body{font-family:system-ui,sans-serif;margin:0;background:#0f0f12;color:#e8e8ec}
.wrap{display:grid;grid-template-columns:280px 1fr;min-height:100vh}
nav{position:sticky;top:0;height:100vh;overflow:auto;padding:12px;background:#1a1a22;border-right:1px solid #333}
nav a{color:#9cf;text-decoration:none;font-size:13px}
nav li{margin:4px 0;list-style:none}
nav li.fail a{color:#f88}
main{padding:16px 24px 80px}
.story{border:1px solid #333;border-radius:8px;padding:12px;margin-bottom:24px;background:#16161c}
.story.fail{border-color:#a44}
.step{margin:16px 0;padding:12px;border-left:3px solid #444}
.step.ok{border-color:#3a8}
.step.fail{border-color:#c44}
.shots{display:flex;gap:12px;flex-wrap:wrap}
.shots img{max-width:min(560px,48vw);border:1px solid #444;border-radius:4px}
pre{margin:0;white-space:pre-wrap;font-size:12px}
table{width:100%;border-collapse:collapse;font-size:13px}
td,th{border:1px solid #333;padding:6px;vertical-align:top}
.fail{color:#f99}
.proj{font-size:12px;color:#888;font-weight:normal}
h1{padding:12px 16px;margin:0;background:#1a1a22}
</style></head><body>
<h1>GoalFlow · 48 Story Pack 浏览</h1>
<div class="wrap"><nav><ol>${toc.join('\n')}</ol></nav><main>${sections.join('\n')}</main></div>
</body></html>`;
}

function buildMarkdown(packDir, manifests) {
  const lines = ['# Story Pack 报告', '', `生成时间: ${new Date().toISOString()}`, `目录: \`${packDir}\``, ''];
  for (const { project, manifest } of manifests) {
    lines.push(`## 视口: ${project}`, '');
    lines.push(`- Stories: ${manifest.summary?.storyCount ?? '?'}`);
    lines.push(`- 失败步骤: ${manifest.summary?.failed ?? '?'}`);
    lines.push('');
    for (const s of manifest.steps || []) {
      if (s.skippedStory) continue;
      if (s.skipped) {
        lines.push(`- ⏭ ${s.storyFolder || s.storyId} #${s.stepId} ${s.intent}`);
        continue;
      }
      const icon = s.ok ? '✓' : '✗';
      lines.push(`- ${icon} **${s.storyFolder || s.storyId}** #${s.stepId} ${s.intent}`);
      if (s.probeDelta && Object.keys(s.probeDelta).length) {
        for (const [k, v] of Object.entries(s.probeDelta)) {
          lines.push(`  - ${k}: \`${JSON.stringify(v.before)}\` → \`${JSON.stringify(v.after)}\``);
        }
      }
      if (s.expectFailures?.length) lines.push(`  - **期望失败**: ${s.expectFailures.join('; ')}`);
      if (s.screenshotBefore) lines.push(`  - 前: \`${s.screenshotBefore}\``);
      if (s.screenshotAfter) lines.push(`  - 后: \`${s.screenshotAfter}\``);
    }
    lines.push('');
  }
  lines.push('打开 `index.html` 可并排查看截图。');
  return lines.join('\n');
}

function loadStoryExpect(storyId, stepId) {
  const file = path.join(ROOT, 'scripts/qa/stories', `${storyId}.json`);
  if (!fs.existsSync(file)) return null;
  const def = JSON.parse(fs.readFileSync(file, 'utf8'));
  const step = (def.steps || []).find((s) => String(s.id) === String(stepId));
  return step && step.expect ? step.expect : null;
}

function writeExpectActual(packDir, manifests) {
  const rows = [];
  for (const { project, manifest } of manifests) {
    for (const rec of manifest.steps || []) {
      if (rec.skippedStory || rec.skipped) continue;
      const expected = loadStoryExpect(rec.storyId, rec.stepId)
        || (rec.expectProbe ? { probe: rec.expectProbe } : null);
      const actual = {
        probeAfter: rec.probeAfter || null,
        probeDelta: rec.probeDelta || {},
        expectFailures: rec.expectFailures || [],
        actionError: rec.actionError || null,
      };
      const base = {
        storySeq: rec.storySeq ?? null,
        storyId: rec.storyId,
        stepId: rec.stepId,
        viewport: project,
        intent: rec.intent || null,
        expected,
        actual,
        ok: !!rec.ok,
      };
      if (rec.screenshotBefore) {
        rows.push({
          ...base,
          phase: 'before',
          shotPath: shotHref(packDir, project, rec.screenshotBefore),
        });
      }
      rows.push({
        ...base,
        phase: 'after',
        shotPath: rec.screenshotAfter ? shotHref(packDir, project, rec.screenshotAfter) : null,
      });
    }
  }
  rows.sort((a, b) => {
    const sa = a.storySeq != null ? a.storySeq : 0;
    const sb = b.storySeq != null ? b.storySeq : 0;
    if (sa !== sb) return sa - sb;
    return String(a.stepId).localeCompare(String(b.stepId));
  });
  const out = { generatedAt: new Date().toISOString(), count: rows.length, steps: rows };
  fs.writeFileSync(path.join(packDir, 'EXPECT-ACTUAL.json'), JSON.stringify(out, null, 2) + '\n', 'utf8');
  return rows;
}

function writeShotsIndex(packDir, manifests) {
  const stepMeta = new Map();
  for (const { project, manifest } of manifests) {
    for (const s of manifest.steps || []) {
      const base = { project, storyFolder: s.storyFolder, storyId: s.storyId, stepId: s.stepId, intent: s.intent };
      if (s.screenshotBefore) {
        const href = shotHref(packDir, project, s.screenshotBefore);
        if (href) {
          stepMeta.set(href, {
            ...base, kind: 'before', at: s.screenshotBeforeAt || null, ordinal: s.shotOrdinalBefore ?? null,
          });
        }
      }
      if (s.screenshotAfter) {
        const href = shotHref(packDir, project, s.screenshotAfter);
        if (href) {
          stepMeta.set(href, {
            ...base, kind: 'after', at: s.screenshotAfterAt || null, ordinal: s.shotOrdinalAfter ?? null,
          });
        }
      }
    }
  }
  const entries = [];
  const seen = new Set();
  const packShots = path.join(packDir, 'shots');
  const addDir = (shotsAbs, toRel) => {
    if (!fs.existsSync(shotsAbs)) return;
    const files = fs.readdirSync(shotsAbs).filter((f) => f.endsWith('.png')).sort();
    for (const f of files) {
      const rel = toRel(f).replace(/\\/g, '/');
      if (seen.has(rel)) continue;
      seen.add(rel);
      entries.push({ path: rel, file: f, ...(stepMeta.get(rel) || {}) });
    }
  };
  addDir(packShots, (f) => `shots/${f}`);
  for (const { project } of manifests) {
    const legacy = path.join(packDir, project, 'shots');
    if (path.resolve(legacy) === path.resolve(packShots)) continue;
    addDir(legacy, (f) => `${project}/shots/${f}`);
  }
  entries.sort((a, b) => {
    const oa = a.ordinal != null ? a.ordinal : 0;
    const ob = b.ordinal != null ? b.ordinal : 0;
    if (oa && ob && oa !== ob) return oa - ob;
    return String(a.file || a.path).localeCompare(String(b.file || b.path));
  });
  const out = {
    generatedAt: new Date().toISOString(),
    note: '按 shotOrdinal / 文件名排序；同一步 before 的 ordinal 小于 after。',
    count: entries.length,
    entries,
  };
  fs.writeFileSync(path.join(packDir, 'SHOTS-INDEX.json'), JSON.stringify(out, null, 2) + '\n', 'utf8');
  return entries;
}

function main() {
  const packDir = argDir();
  const manifests = [];
  for (const project of ['desktop', 'mobile']) {
    const dir = path.join(packDir, project);
    if (!fs.existsSync(dir)) continue;
    const m = loadManifest(dir);
    if (m) manifests.push({ project, manifest: m });
  }
  if (!manifests.length) {
    console.error('未找到 desktop/mobile manifest.json');
    process.exit(1);
  }

  const shotEntries = writeShotsIndex(packDir, manifests);
  writeExpectActual(packDir, manifests);

  const summary = {
    packDir,
    generatedAt: new Date().toISOString(),
    projects: manifests.map(({ project, manifest }) => ({
      project,
      storyCount: manifest.summary?.storyCount,
      failed: manifest.summary?.failed,
      shotsDir: manifest.shotsDir || 'shots',
    })),
    screenshotCount: shotEntries.length,
  };
  fs.writeFileSync(path.join(packDir, 'METRICS-SUMMARY.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(packDir, 'REPORT.md'), buildMarkdown(packDir, manifests), 'utf8');
  fs.writeFileSync(path.join(packDir, 'index.html'), buildHtml(packDir, manifests), 'utf8');
  fs.writeFileSync(path.join(packDir, 'LATEST.txt'), packDir, 'utf8');
  console.log('已写入', path.join(packDir, 'index.html'));
  console.log('已写入', path.join(packDir, 'REPORT.md'));
}

main();