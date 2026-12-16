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

function verification(rec) {
  if (!rec.ok) return '失败';
  if (rec.expected && Object.keys(rec.expected).length || rec.expectProbe) return '断言通过';
  return rec.waitSelector ? '已等到目标元素' : '已执行（无结果断言）';
}

function buildHtml(packDir, manifests, stats) {
  const sections = [];
  const toc = [];
  const failures = [];

  for (const { project, manifest } of manifests) {
    const device = project === 'mobile' ? '移动端' : '桌面端';
    const steps = (manifest.steps || []).filter((s) => s.storyFolder && !s.skippedStory);
    const byFolder = new Map();
    for (const s of steps) {
      if (!byFolder.has(s.storyFolder)) byFolder.set(s.storyFolder, []);
      byFolder.get(s.storyFolder).push(s);
    }
    const folders = [...byFolder.keys()].sort();

    for (const folder of folders) {
      // manifest 的执行顺序是旅程顺序；stepId 可以是 today / plan 等非数字标识。
      const list = byFolder.get(folder);
      const head = list[0];
      const anchor = esc(`${project}-${folder}`);
      const status = list.some(x => !x.skipped && (!x.ok || x.screenshotErrors?.length)) ? 'fail' : 'ok';
      const title = `${device} ${esc(folder.split('-')[0])} · ${esc(head.storyTitle || head.storyId)}`;
      toc.push(`<li class="${status}"><a href="#${anchor}">${title}</a></li>`);
      let body = `<section id="${anchor}" class="story ${status}"><h2>${title}</h2>`;
      body += `<p class="journey">${list.filter(x => !x.skipped).map(x => esc(x.intent)).join(' → ')}</p>`;
      const shown = new Map();
      function frame(href, label, seq) {
        if (!href) return '';
        if (!fs.existsSync(path.join(packDir, href))) return `<p class="fail">缺少${label}截图：${esc(href)}</p>`;
        const source = shown.get(href);
        if (source) {
          const note = label === '操作前' ? '承接上一步' : '画面未变';
          return `<p class="reuse">${label}：${note} · <a href="${esc(href)}" target="_blank">${source}</a></p>`;
        }
        const caption = `第${seq}步 · ${label}`;
        shown.set(href, caption);
        return `<figure><figcaption>${caption}</figcaption><a href="${esc(href)}" target="_blank"><img src="${esc(href)}" alt="${caption}" loading="lazy"/></a></figure>`;
      }

      for (const [index, rec] of list.entries()) {
        const seq = rec.stepSeq ?? index + 1;
        const stepAnchor = `${anchor}-step-${seq}`;
        const heading = `第${seq}步 · ${esc(rec.intent)}`;
        if (rec.skipped) {
          body += `<div class="step skip"><h3>${heading}</h3><p>跳过：${esc(rec.reason)}</p></div>`;
          continue;
        }
        const relBefore = shotHref(packDir, project, rec.screenshotBefore);
        const relAfter = shotHref(packDir, project, rec.screenshotAfter);
        const stepCls = rec.ok && !rec.screenshotErrors?.length ? 'ok' : 'fail';
        if (stepCls === 'fail') failures.push(`<li><a href="#${stepAnchor}">${title} · ${heading}</a></li>`);
        body += `<div id="${stepAnchor}" class="step ${stepCls}"><h3>${heading} · ${verification(rec)}</h3>`;
        if (rec.actionError) body += `<p class="fail">${esc(rec.actionError)}</p>`;
        for (const err of rec.screenshotErrors || []) body += `<p class="fail">${esc(err)}</p>`;
        if (rec.expected?.nodeField && rec.nodeFieldActual != null) {
          const field = rec.expected.nodeField;
          const expected = field.equals != null ? `等于「${field.equals}」` : `包含「${field.contains}」`;
          body += `<p>节点 ${esc(field.wfId)} / ${esc(field.nodeId)} 的 ${esc(field.field)}：期望${esc(expected)}，实际「${esc(rec.nodeFieldActual)}」</p>`;
        }
        if (relBefore || relAfter) {
          body += `<div class="shots">${frame(relBefore, '操作前', seq)}${frame(relAfter, rec.ok ? '操作后' : '失败现场', seq)}</div>`;
        }
        const n = Object.keys(rec.probeDelta || {}).length;
        body += `<details${rec.ok ? '' : ' open'}><summary>验证详情 · ${n} 项探针变化</summary>`;
        if (rec.waitSelector) body += `<p>等待可见：<code>${esc(rec.waitSelector)}</code></p>`;
        if (rec.expected) body += `<pre>预期：${esc(JSON.stringify(rec.expected))}</pre>`;
        body += '<table><thead><tr><th>字段</th><th>操作前</th><th>操作后</th></tr></thead><tbody>';
        body += formatProbeTable(rec.probeDelta, rec.expectFailures, rec.expectProbe);
        body += `</tbody></table></details></div>`;
      }
      body += '</section>';
      sections.push(body);
    }
  }

  return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><title>GoalFlow Story Pack</title>
<style>
body{font-family:system-ui,sans-serif;margin:0;background:#0f0f12;color:#e8e8ec}
.wrap{display:grid;grid-template-columns:280px minmax(0,1fr);min-height:100vh}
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
.shots{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.shots figure{margin:0;flex:1 1 300px;min-width:0}
.shots img{max-width:100%;max-height:640px;border:1px solid #444;border-radius:4px}
.reuse{flex-basis:100%;margin:0}
a{color:#9cf}
summary{cursor:pointer}
summary,.journey,figcaption,.reuse,.skip{color:#b9c5da;line-height:1.8}
.step{overflow-wrap:anywhere}
details{overflow:auto}
pre{margin:0;white-space:pre-wrap;font-size:12px}
table{width:100%;border-collapse:collapse;font-size:13px}
td,th{border:1px solid #333;padding:6px;vertical-align:top}
.fail{color:#f99}
.proj{font-size:12px;color:#888;font-weight:normal}
h1{padding:12px 16px;margin:0;background:#1a1a22;font-size:21px}
@media(max-width:760px){.wrap{display:block}nav{position:static;height:auto;max-height:180px}main,.step{padding:8px}}
</style></head><body>
<h1>GoalFlow · ${toc.length} 条旅程 · ${stats.screenshotCount} 张截图 · 复用 ${stats.reusedCount} 次</h1>
<div class="wrap"><nav><ol>${toc.join('\n')}</ol></nav><main>
${failures.length ? `<h2>失败步骤与截图异常（${failures.length}）</h2><ul>${failures.join('')}</ul>` : ''}
${manifests.some(m => m.manifest.shotMode === 'failures') ? '<p>仅失败留图：成功步骤请查看验证详情。</p>' : ''}
${sections.join('\n')}</main></div>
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
      lines.push(`- **${s.storyTitle || s.storyFolder || s.storyId}** #${s.stepId} ${s.intent} · ${verification(s)}`);
      if (s.actionError) lines.push(`  - 操作失败：${s.actionError}`);
      for (const error of s.screenshotErrors || []) lines.push(`  - ${error}`);
      if (s.nodeFieldActual != null) lines.push(`  - 节点字段实际值：${s.nodeFieldActual}`);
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
  lines.push('打开 `index.html` 可按旅程查看连续画面和验证详情。');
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
      const expected = rec.expected;
      const actual = {
        nodeField: rec.nodeFieldActual,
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
  const out = { generatedAt: new Date().toISOString(), count: rows.length, steps: rows };
  fs.writeFileSync(path.join(packDir, 'EXPECT-ACTUAL.json'), JSON.stringify(out, null, 2) + '\n', 'utf8');
  return rows;
}

function writeShotsIndex(packDir, manifests) {
  const stepMeta = new Map();
  for (const { project, manifest } of manifests) {
    for (const s of manifest.steps || []) {
      for (const suffix of ['Before', 'After']) {
        const href = shotHref(packDir, project, s[`screenshot${suffix}`]);
        if (!href) continue;
        const ref = {
          project, storyFolder: s.storyFolder, storyId: s.storyId, storyTitle: s.storyTitle,
          stepId: s.stepId, stepSeq: s.stepSeq, intent: s.intent, kind: suffix.toLowerCase(),
          at: s[`screenshot${suffix}At`] || null, ordinal: s[`shotOrdinal${suffix}`] ?? null,
        };
        if (!stepMeta.has(href)) stepMeta.set(href, { ...ref, references: [] });
        stepMeta.get(href).references.push(ref);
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
    note: '按图片序号排序；references 按实际执行顺序列出引用同一张图的步骤与阶段。',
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
    if (m) {
      for (const step of m.steps || []) {
        if (!step.skipped && !step.skippedStory && step.expected === undefined) {
          step.expected = loadStoryExpect(step.storyId, step.stepId) || (step.expectProbe ? { probe: step.expectProbe } : null);
        }
      }
      manifests.push({ project, manifest: m });
    }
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
      shotMode: manifest.shotMode || 'full',
      screenshotErrors: manifest.summary?.screenshotErrors || 0,
      shotsDir: manifest.shotsDir || 'shots',
    })),
    screenshotCount: shotEntries.length,
    reusedCount: shotEntries.reduce((n, e) => n + Math.max(0, (e.references?.length || 0) - 1), 0),
  };
  fs.writeFileSync(path.join(packDir, 'METRICS-SUMMARY.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(packDir, 'REPORT.md'), buildMarkdown(packDir, manifests), 'utf8');
  fs.writeFileSync(path.join(packDir, 'index.html'), buildHtml(packDir, manifests, summary), 'utf8');
  fs.writeFileSync(path.join(packDir, 'LATEST.txt'), packDir, 'utf8');
  console.log('已写入', path.join(packDir, 'index.html'));
  console.log('已写入', path.join(packDir, 'REPORT.md'));
  console.log(`截图 ${summary.screenshotCount} 张，复用 ${summary.reusedCount} 次`);
}

main();