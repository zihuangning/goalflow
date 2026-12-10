#!/usr/bin/env node
/**
 * 读取 full-explore manifest + 截图，生成 BUG-REPORT.md；可选视觉模型分析（--ai）
 *
 * node scripts/e2e/tools/analyze-explore.cjs --dir scripts/e2e/artifacts/full-explore/desktop
 * node scripts/e2e/tools/analyze-explore.cjs --dir scripts/e2e/artifacts/story-explore/desktop --ai-dom
 * node scripts/e2e/tools/analyze-explore.cjs --dir ... --ai   # 盲扫 crawl 可选截图视觉
 *
 * 环境变量（--ai）：
 *   DEEPSEEK_API_KEY + EXPLORE_AI_BASE=https://api.deepseek.com （默认）
 *   或 OPENAI_API_KEY + EXPLORE_AI_BASE=https://api.openai.com
 *   EXPLORE_AI_MODEL=deepseek-chat | gpt-4o-mini 等（需支持 vision 时选图像模型）
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..', '..');
const { formatSnapshotForAi } = require('../lib/dom-snapshot.cjs');

function argDir() {
  const i = process.argv.indexOf('--dir');
  if (i === -1 || !process.argv[i + 1]) {
    console.error('用法: node analyze-explore.cjs --dir <manifest 所在目录>');
    process.exit(1);
  }
  return path.isAbsolute(process.argv[i + 1])
    ? process.argv[i + 1]
    : path.join(ROOT, process.argv[i + 1]);
}

function structuralReport(manifest) {
  if (manifest.kind === 'story-explore') return storyStructuralReport(manifest);
  return crawlStructuralReport(manifest);
}

function storyStructuralReport(manifest) {
  const lines = [];
  lines.push('# GoalFlow Story 探索 · 结构化报告');
  lines.push('');
  lines.push(`- 决策依据: ${manifest.decisionBasis || 'dom-snapshot'}`);
  lines.push(`- 时间: ${manifest.capturedAt}`);
  lines.push(`- 基础 URL: ${manifest.base}`);
  lines.push(`- 视口: ${manifest.project}`);
  lines.push(`- Story 数: ${(manifest.stories || []).length}`);
  lines.push(`- 步骤记录: ${manifest.steps.length}`);
  lines.push('');

  const fails = manifest.steps.filter(
    (s) => !s.skipped && (!s.ok || s.actionError || (s.expectFailures && s.expectFailures.length)),
  );
  lines.push('## 自动疑义项（DOM 期望 / 动作失败）');
  lines.push('');
  if (!fails.length) lines.push('_Story 步骤均通过 DOM 期望。_');
  else {
    for (const s of fails) {
      lines.push(`### ${s.storyId} · 步 ${s.stepId} · ${s.intent || ''}`);
      if (s.actionError) lines.push(`- **失败**: ${s.actionError}`);
      if (s.expectFailures?.length) lines.push(`- **期望**: ${s.expectFailures.join('; ')}`);
      if (s.domAfter) lines.push(`- 快照: \`${s.domAfter}\``);
      lines.push('');
    }
  }
  lines.push('## Story 清单');
  lines.push('');
  for (const st of manifest.stories || []) {
    lines.push(`- **${st.id}** ${st.title}${st.matrixIds?.length ? ` (${st.matrixIds.join(', ')})` : ''}`);
  }
  return lines.join('\n');
}

function crawlStructuralReport(manifest) {
  const lines = [];
  lines.push('# GoalFlow 全量探索 · 结构化报告');
  lines.push('');
  lines.push(`- 时间: ${manifest.capturedAt}`);
  lines.push(`- 基础 URL: ${manifest.base}`);
  lines.push(`- 视口项目: ${manifest.project}`);
  lines.push(`- 总步骤: ${manifest.steps.length}（含 baseline）`);
  lines.push(`- 跳过（安全策略）: ${(manifest.skipped || []).length}`);
  lines.push('');

  const fails = manifest.steps.filter(s => s.error || (s.pageErrors && s.pageErrors.length) || (s.consoleErrors && s.consoleErrors.length));
  lines.push('## 自动疑义项（非 AI）');
  lines.push('');
  if (!fails.length) {
    lines.push('_未发现点击错误 / 控制台 error / pageerror。_');
  } else {
    for (const s of fails) {
      lines.push(`### ${s.route} #${s.index} · ${s.label || s.action || ''}`);
      if (s.error) lines.push(`- **点击/填表失败**: ${s.error}`);
      if (s.pageErrors?.length) lines.push(`- **pageerror**: ${s.pageErrors.join(' | ')}`);
      if (s.consoleErrors?.length) lines.push(`- **console.error**: ${s.consoleErrors.slice(0, 3).join(' | ')}`);
      if (s.screenshot) lines.push(`- 截图: \`${s.screenshot}\``);
      lines.push('');
    }
  }

  lines.push('## 视口汇总');
  lines.push('');
  for (const r of manifest.routes || []) {
    lines.push(`- **${r.name}** \`${r.hash}\`: 清单 ${r.inventoryCount} 项，执行 ${r.executed} 次交互`);
  }
  lines.push('');
  lines.push('## 跳过项样例（破坏性/不安全）');
  lines.push('');
  const skip = (manifest.skipped || []).slice(0, 30);
  if (!skip.length) lines.push('_无_');
  else skip.forEach(s => lines.push(`- ${s.route}: [${s.reason}] ${s.item?.label || s.item?.id || s.item?.kind}`));
  if ((manifest.skipped || []).length > 30) lines.push(`- …共 ${manifest.skipped.length} 条，见 manifest.json`);
  return lines.join('\n');
}

async function domSnapshotAi(manifest) {
  const key = process.env.DEEPSEEK_API_KEY || process.env.OPENAI_API_KEY;
  if (!key) {
    console.warn('未设置 DEEPSEEK_API_KEY / OPENAI_API_KEY，跳过 --ai-dom');
    return '';
  }
  const base = process.env.EXPLORE_AI_BASE
    || (process.env.DEEPSEEK_API_KEY ? 'https://api.deepseek.com' : 'https://api.openai.com');
  const model = process.env.EXPLORE_AI_MODEL || (process.env.DEEPSEEK_API_KEY ? 'deepseek-chat' : 'gpt-4o-mini');
  const steps = (manifest.steps || []).filter((s) => !s.skipped && (s.domAfter || s.domBefore)).slice(0, 8);
  const blocks = steps.map((s) => {
    const rel = s.domAfter || s.domBefore;
    const abs = path.join(ROOT, rel.replace(/\//g, path.sep));
    let snap = null;
    if (fs.existsSync(abs)) {
      try { snap = JSON.parse(fs.readFileSync(abs, 'utf8')); } catch (e) { snap = { error: e.message }; }
    }
    return `### ${s.storyId || ''} 步 ${s.stepId} · ${s.intent || ''}\n意图: ${s.intent}\n结果 ok=${s.ok}\n${formatSnapshotForAi(snap)}`;
  });
  const prompt = `你是 GoalFlow（本地目标管理 SPA）QA。以下每段是一次 Story 探索步骤结束后的 **DOM 无障碍树摘要 + 页面探针**（非截图）。请仅根据 JSON 判断：布局壳是否合理、关键 view/modal 可见性是否矛盾、导航状态是否异常。列出 bug 假设（P0-P3），不要编造树中未出现的控件。\n\n${blocks.join('\n\n---\n\n')}`;
  const res = await fetch(`${base}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 2500,
    }),
  });
  if (!res.ok) {
    const t = await res.text();
    return `## AI DOM 分析（失败）\n\nHTTP ${res.status}: ${t.slice(0, 500)}`;
  }
  const data = await res.json();
  const text = data.choices?.[0]?.message?.content || '';
  return `## AI DOM 结构分析（${model}，${steps.length} 步快照）\n\n${text}\n\n_主依据：scripts/e2e/artifacts/.../dom/*.json；截图为辅。_`;
}

async function visionBatch(files, manifest, reportPath) {
  const key = process.env.DEEPSEEK_API_KEY || process.env.OPENAI_API_KEY;
  if (!key) {
    console.warn('未设置 DEEPSEEK_API_KEY / OPENAI_API_KEY，跳过 --ai');
    return '';
  }
  const base = process.env.EXPLORE_AI_BASE
    || (process.env.DEEPSEEK_API_KEY ? 'https://api.deepseek.com' : 'https://api.openai.com');
  const model = process.env.EXPLORE_AI_MODEL || (process.env.DEEPSEEK_API_KEY ? 'deepseek-chat' : 'gpt-4o-mini');
  const pick = files.slice(0, 12);
  const content = [
    {
      type: 'text',
      text: `你是 QA。以下是 GoalFlow SPA 全量点击探索的截图（产品：本地目标管理）。请从 UI/UX 与明显功能性问题列出 bug 假设（含严重度 P0-P3），不要编造看不见的内容。manifest 摘要：${manifest.steps.length} 步，${manifest.skipped?.length || 0} 跳过。`,
    },
  ];
  for (const rel of pick) {
    const abs = path.join(ROOT, rel.replace(/\//g, path.sep));
    if (!fs.existsSync(abs)) continue;
    const b64 = fs.readFileSync(abs).toString('base64');
    content.push({
      type: 'image_url',
      image_url: { url: `data:image/png;base64,${b64}` },
    });
  }
  const res = await fetch(`${base}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content }],
      max_tokens: 2000,
    }),
  });
  if (!res.ok) {
    const t = await res.text();
    return `## AI 视觉分析（失败）\n\nHTTP ${res.status}: ${t.slice(0, 500)}`;
  }
  const data = await res.json();
  const text = data.choices?.[0]?.message?.content || '';
  return `## AI 视觉分析（${model}，${pick.length} 张样例图）\n\n${text}\n\n_完整图集见 manifest steps；可增大抽样或分批再次调用。_`;
}

async function main() {
  const dir = argDir();
  const manifestPath = path.join(dir, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    console.error('缺少 manifest.json:', manifestPath);
    process.exit(1);
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  let md = structuralReport(manifest);

  const useDomAi =
    process.argv.includes('--ai-dom')
    || (manifest.kind === 'story-explore' && (process.argv.includes('--ai') || process.argv.includes('--ai-dom')));
  const useVisionAi = process.argv.includes('--ai') && manifest.kind !== 'story-explore';

  if (useDomAi) {
    md += '\n\n---\n\n' + (await domSnapshotAi(manifest));
  } else if (useVisionAi) {
    const shots = manifest.steps.map(s => s.screenshot).filter(Boolean);
    md += '\n\n---\n\n' + (await visionBatch(shots, manifest, path.join(dir, 'BUG-REPORT.md')));
  } else {
    md += '\n\n---\n\n_Story 探索请用 `--ai-dom`（基于 DOM 快照）。盲扫 crawl 可用 `--ai`（截图，辅证）。_';
  }

  const out = path.join(dir, 'BUG-REPORT.md');
  fs.writeFileSync(out, md, 'utf8');
  console.log('已写入', out);
}

main().catch(e => { console.error(e); process.exit(1); });