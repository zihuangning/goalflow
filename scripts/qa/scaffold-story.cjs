#!/usr/bin/env node
/**
 * 功能用例 / 探索 brief → UI Story JSON 骨架（不自动改 catalog）。
 *   node scripts/qa/scaffold-story.cjs --brief scripts/qa/templates/story-brief.example.json
 *   node scripts/qa/scaffold-story.cjs --brief brief.json --write
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const storiesDir = path.join(ROOT, 'scripts/qa/stories');

function usage() {
  console.log(`用法:
  node scripts/qa/scaffold-story.cjs --brief <file|-> [--write] [--force]

  --brief   JSON：id, title, domain?, matrixIds?, viewports?, boot?, steps[]
            steps[] 项可含 intent, goto, action, waitFor, expect, settleMs, note（note 不写入产物）
  --write   写入 scripts/qa/stories/<id>.json（默认仅 stdout）
  --force   覆盖已存在文件`);
  process.exit(1);
}

function parseArgs() {
  const args = process.argv.slice(2);
  let briefPath = null;
  let write = false;
  let force = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--write') write = true;
    else if (a === '--force') force = true;
    else if (a === '--brief') briefPath = args[++i];
    else if (a === '-h' || a === '--help') usage();
  }
  if (!briefPath) usage();
  return { briefPath, write, force };
}

function loadBrief(briefPath) {
  const raw = briefPath === '-'
    ? fs.readFileSync(0, 'utf8')
    : fs.readFileSync(path.isAbsolute(briefPath) ? briefPath : path.join(process.cwd(), briefPath), 'utf8');
  return JSON.parse(raw);
}

function slugStepId(n) {
  return String(n);
}

function buildStory(brief) {
  if (!brief.id || !brief.title) throw new Error('brief 缺少 id 或 title');
  if (!Array.isArray(brief.steps) || !brief.steps.length) throw new Error('brief.steps 为空');

  const steps = brief.steps.map((s, idx) => {
    const step = { id: s.id || slugStepId(idx + 1) };
    if (s.intent) step.intent = s.intent;
    if (s.goto) step.goto = s.goto;
    if (s.only) step.only = s.only;
    if (s.skipUnless) step.skipUnless = s.skipUnless;
    if (s.settleMs != null) step.settleMs = s.settleMs;
    if (s.action) step.action = s.action;
    if (s.waitFor) step.waitFor = s.waitFor;
    if (s.expect) step.expect = s.expect;
    return step;
  });

  return {
    schemaVersion: 1,
    id: brief.id,
    title: brief.title,
    domain: brief.domain || 'journey',
    matrixIds: brief.matrixIds || [],
    viewports: brief.viewports || ['desktop', 'mobile'],
    boot: brief.boot || ['e2e-quiet'],
    steps,
  };
}

function main() {
  const { briefPath, write, force } = parseArgs();
  const brief = loadBrief(briefPath);
  const story = buildStory(brief);
  const json = JSON.stringify(story, null, 2) + '\n';
  const outFile = path.join(storiesDir, `${story.id}.json`);

  if (write) {
    if (fs.existsSync(outFile) && !force) {
      console.error('已存在:', outFile, '（加 --force）');
      process.exit(1);
    }
    fs.writeFileSync(outFile, json, 'utf8');
    console.error('已写入:', outFile);
    console.error('下一步: 加入 scripts/qa/stories/_catalog.json runnableStoryFiles，并运行 node scripts/qa/validate-stories.cjs');
  } else {
    process.stdout.write(json);
  }
}

main();