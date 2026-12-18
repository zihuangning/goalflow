#!/usr/bin/env node
/**
 * Story Pack 报告：REPORT.md + index.html（按序号浏览前后截图与探针对比）
 *   node scripts/qa/generate-story-pack-report.cjs --dir artifacts/story-pack/<runId>
 */
const fs = require('fs');
const path = require('path');
const { summarize, hasCheck } = require('./lib/story-coverage.cjs');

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
  if (hasCheck(rec)) return rec.outcome ? `已验证：${esc(rec.outcome)}` : '断言通过';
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
        const stepCls = rec.ok && !rec.screenshotErrors?.length && !rec.pageErrors?.length ? 'ok' : 'fail';
        if (stepCls === 'fail') failures.push(`<li><a href="#${stepAnchor}">${title} · ${heading}</a></li>`);
        body += `<div id="${stepAnchor}" class="step ${stepCls}"><h3>${heading} · ${verification(rec)}</h3>`;
        if (rec.actionError) body += `<p class="fail">${esc(rec.actionError)}</p>`;
        for (const err of rec.screenshotErrors || []) body += `<p class="fail">${esc(err)}</p>`;
        if (rec.expected?.nodeField && rec.nodeFieldActual != null) {
          const field = rec.expected.nodeField;
          const expected = field.relativeDate === 'nextSunday' ? '为下周日' :
            field.equals != null ? `等于「${field.equals}」` : `包含「${field.contains}」`;
          body += `<p>节点 ${esc(field.wfId)} / ${esc(field.nodeId)} 的 ${esc(field.field)}：期望${esc(expected)}，实际「${esc(rec.nodeFieldActual)}」</p>`;
        }
        if (relBefore || relAfter) {
          body += `<div class="shots">${frame(relBefore, '操作前', seq)}${frame(relAfter, rec.ok ? '操作后' : '失败现场', seq)}</div>`;
        }
        const n = Object.keys(rec.probeDelta || {}).length;
        body += `<details${rec.ok ? '' : ' open'}><summary>验证详情 · ${n} 项探针变化</summary>`;
        if (rec.waitSelector) body += `<p>等待可见：<code>${esc(rec.waitSelector)}</code></p>`;
        if (rec.expected) body += `<pre>预期：${esc(JSON.stringify(rec.expected))}</pre>`;
        if (rec.visibleTextActual) body += `<pre>实际可见：${esc(rec.visibleTextActual)}</pre>`;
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
<h1><a href="index.html">返回用户流程</a> · ${toc.length} 次分端执行 · ${stats.screenshotCount} 张截图 · 复用 ${stats.reusedCount} 次</h1>
<div class="wrap"><nav><ol>${toc.join('\n')}</ol></nav><main>
${failures.length ? `<h2>失败步骤与截图异常（${failures.length}）</h2><ul>${failures.join('')}</ul>` : ''}
${manifests.some(m => m.manifest.shotMode === 'failures') ? '<p>仅失败留图：成功步骤请查看验证详情。</p>' : ''}
${sections.join('\n')}</main></div>
</body></html>`;
}

function overview(packDir, coverage, stats) {
  const c = coverage;
  const side = p => p === 'mobile' ? '移动端' : '桌面端';
  const title = `GoalFlow · 用户流程验收 · ${c.projects.map(side).join(' / ')}`;
  const counts = `${c.total} 个不同场景 · ${c.verified} 个验证业务结果 · ${c.auxiliary} 个辅助检查 · ${c.failed} 个失败 · ${c.incomplete} 个未跑完`;
  const note = `${c.steps} 步中 ${c.assertions} 步有明确断言，${c.persisted} 个场景在刷新步骤复验结果。共 ${stats.screenshotCount} 张截图。`;
  const rule = '同一场景跨端只计一次。各适用端都完成且通过标注的结果断言才计入业务验证；辅助检查不代表功能已闭环。仅统计本次所选范围。';
  const md = [`# ${title}`, '', counts, '', note, '', rule, '', '[关键画面](index.html) · [逐步明细](steps.html) · [覆盖数据](COVERAGE.json)'];
  const html = [`<h1>${title}</h1><strong>${counts}</strong><p>${note}</p><p>${rule} <a href="steps.html">逐步明细</a> · <a href="COVERAGE.json">覆盖数据</a></p>`];
  const link = (r, seq) => r.folder ? `steps.html#${r.project}-${r.folder}${seq ? '-step-' + seq : ''}` : 'steps.html';
  const problems = [];
  const gaps = [];
  for (const project of c.missingProjects) problems.push([`${side(project)}没有生成运行记录`, 'steps.html']);
  for (const s of c.groups.flatMap(g => g.stories)) {
    if (s.gap) gaps.push(s.gap);
    for (const r of s.runs) {
      if (r.status === '未跑完' && !c.missingProjects.includes(r.project)) problems.push([`${side(r.project)} · ${s.title}：未跑完`, link(r)]);
      for (const e of r.errors) problems.push([`${side(r.project)} · ${s.title} · ${e.intent}：${e.reason.split('\n')[0]}`, link(r, e.seq)]);
    }
  }
  if (problems.length) {
    md.push('', '## 需要处理', '', ...problems.map(([text, href]) => `- ${text} [定位](${href})`));
    html.push(`<section class="bad"><h2>需要处理</h2>${problems.map(([text, href]) => `<p><a href="${esc(href)}">${esc(text)}</a></p>`).join('')}</section>`);
  }
  if (gaps.length) {
    md.push('', '## 待补的用户路径', '', ...gaps.map(gap => `- ${gap}`));
    html.push(`<section><h2>待补的用户路径</h2><ul>${gaps.map(gap => `<li>${esc(gap)}</li>`).join('')}</ul></section>`);
  }
  for (const { title: group, stories } of c.groups) {
    const aux = stories.filter(s => s.status === '辅助检查');
    const main = stories.filter(s => s.status !== '辅助检查');
    const heading = `${group} · ${stories.filter(s => s.status === '结果已验证').length} 个结果已验证，${aux.length} 个辅助检查`;
    md.push('', `## ${heading}`, '');
    html.push(`<section><h2>${heading}</h2>`);
    for (const story of main) {
      const devices = story.runs.map(r => `[${side(r.project)}](${link(r)})`).join(' / ');
      const results = [...new Set(story.runs.flatMap(r => r.results))];
      const outcome = story.status === '结果已验证' ? results.join(' → ') :
        `${story.status}${results.length ? '（预期：' + results.join(' → ') + '）' : ''}`;
      md.push(`- **${story.title}**：${outcome} · ${devices}`);
      html.push(`<article><h3>${esc(story.title)} <small>${story.status}</small></h3>`);
      if (results.length) html.push(`${story.status === '结果已验证' ? '' : '预期结果（未全部验证）'}<ol>${results.map(t => `<li>${esc(t)}</li>`).join('')}</ol>`);
      for (const run of story.runs) {
        const refs = new Map(run.frames.map(f => [f.path, f.label]));
        const label = `${side(run.project)} · ${run.status} · ${run.assertions}/${run.steps} 步有断言`;
        const frames = [...refs].map(([file, text]) => {
          const href = esc(shotHref(packDir, run.project, file));
          return `<figure><a href="${href}" target="_blank"><img loading="lazy" src="${href}" alt="${esc(text)}"></a><figcaption>${esc(text)}</figcaption></figure>`;
        });
        html.push(`<div class="run"><a href="${esc(link(run))}">${label} ›</a>${frames.length ? `<details${run.status === '失败' ? ' open' : ''}><summary>关键画面 (${frames.length})</summary><div class="frames">${frames.join('')}</div></details>` : ''}</div>`);
      }
      html.push('</article>');
    }
    if (aux.length) {
      html.push(`<details><summary>辅助检查 (${aux.length})</summary><ul>${aux.map(s =>
        `<li>${esc(s.title)} · ${s.runs.map(r => `<a href="${esc(link(r))}">${side(r.project)} ${r.assertions}/${r.steps} 步有断言</a>`).join(' / ')}</li>`
      ).join('')}</ul></details>`);
    }
    html.push('</section>');
  }
  return {
    markdown: md.join('\n') + '\n',
    html: `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title><style>
body{max-width:1050px;margin:auto;padding:24px 4vw 80px;font:16px/1.65 system-ui,sans-serif;background:#f4f6fa;color:#203048;overflow-wrap:anywhere}
h1{font-size:1.6rem}h2{font-size:1.15rem}h3{font-size:1rem}small{color:#365e54}a,summary{color:#15598a;cursor:pointer}
section{background:white;padding:10px 20px 18px;border-radius:12px;margin:18px 0}article{border-top:1px solid #e6ebf0;padding-bottom:12px}
li,figcaption{font-size:.93rem}.run{margin:8px 0}summary{padding:4px 0}.frames{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr));gap:12px}
figure{margin:0;padding:10px;background:#f4f6fa}img{width:100%;max-height:430px;object-fit:contain}.bad{border-left:4px solid #b82d13}.bad a{color:#94210b}
</style><body>${html.join('\n')}</body></html>`,
  };
}

function writeExpectActual(packDir, manifests) {
  const rows = [];
  for (const { project, manifest } of manifests) {
    for (const rec of manifest.steps || []) {
      if (rec.skippedStory || rec.skipped) continue;
      const expected = rec.expected;
      const actual = {
        nodeField: rec.nodeFieldActual,
        visibleText: rec.visibleTextActual,
        pendingOwners: rec.pendingOwners,
        screenshotErrors: rec.screenshotErrors || [],
        pageErrors: rec.pageErrors || [],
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
        ok: !!rec.ok && !rec.pageErrors?.length && !rec.screenshotErrors?.length,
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
  const runFile = path.join(packDir, 'run.json');
  const run = fs.existsSync(runFile) ? JSON.parse(fs.readFileSync(runFile, 'utf8')) : {};
  const manifests = [];
  for (const project of ['desktop', 'mobile']) {
    if (run.projects && !run.projects.includes(project)) continue;
    const dir = path.join(packDir, project);
    if (!fs.existsSync(dir)) continue;
    const m = loadManifest(dir);
    if (m) {
      for (const step of m.steps || []) {
        if (!step.skipped && !step.skippedStory && step.expected === undefined) {
          step.expected = step.expectProbe ? { probe: step.expectProbe } : null;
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
  const coverage = summarize(manifests, run.projects);
  const report = overview(packDir, coverage, summary);
  fs.writeFileSync(path.join(packDir, 'COVERAGE.json'), JSON.stringify(coverage, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(packDir, 'REPORT.md'), report.markdown, 'utf8');
  fs.writeFileSync(path.join(packDir, 'index.html'), report.html, 'utf8');
  fs.writeFileSync(path.join(packDir, 'steps.html'), buildHtml(packDir, manifests, summary), 'utf8');
  fs.writeFileSync(path.join(packDir, 'LATEST.txt'), packDir, 'utf8');
  console.log('已写入', path.join(packDir, 'index.html'));
  console.log('已写入', path.join(packDir, 'REPORT.md'));
  console.log(`截图 ${summary.screenshotCount} 张，复用 ${summary.reusedCount} 次`);
  console.log(`业务结果已验证 ${coverage.verified}，辅助检查 ${coverage.auxiliary}，失败 ${coverage.failed}，未跑完 ${coverage.incomplete}`);
  // 2 表示报告已生成，但跑测失败；1 留给生成器本身的错误。
  if (!coverage.total || coverage.failed || coverage.incomplete || coverage.missingProjects.length) process.exitCode = 2;
}

main();