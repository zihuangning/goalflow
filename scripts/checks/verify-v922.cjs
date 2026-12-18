/* v9.22：真实流程 Story 增补（晨计划保持/调整、晚收工、跨日拒交）
   运行：node scripts/checks/verify-v922.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
const { validateStories } = require('../qa/validate-stories.cjs');
const { storyScriptMap } = require('../e2e/lib/story-scripts.cjs');

const ROOT = L.ROOT;
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/qa/stories/_catalog.json'), 'utf8'));
const scripts = storyScriptMap();

const required = [
  'story-journey-morning-keep-plan.json',
  'story-journey-morning-go-adjust.json',
  'story-journey-evening-wrap-idle-mobile.json',
  'story-journey-ritual-cross-day-reject.json',
];

console.log('== v9.22 Story 真实流程增补 ==');

(catalog.targetStoryCount >= 82 ? L.ok : L.bad)('targetStoryCount ≥ 82', String(catalog.targetStoryCount));
for (const f of required) {
  const p = path.join(ROOT, 'scripts/qa/stories', f);
  (fs.existsSync(p) ? L.ok : L.bad)(`存在 ${f}`, p);
  (catalog.runnableStoryFiles.includes(f) ? L.ok : L.bad)(`catalog 登记 ${f}`, '');
}

(['markScheduleFixtureAllDone'].every((k) => Object.hasOwn(scripts, k)) ? L.ok : L.bad)(
  'story script markScheduleFixtureAllDone',
  ''
);

const v = validateStories();
(v.ok ? L.ok : L.bad)('validate-stories', v.errors.join('; ') || 'ok');

process.exitCode = L.summary('verify-v922') ? 1 : 0;