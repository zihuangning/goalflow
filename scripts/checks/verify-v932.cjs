/* v9.32：mobile-journey-ux 套件增补 Story
   运行：node scripts/checks/verify-v932.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
const root = L.ROOT;

console.log('== v9.32 mobile-journey-ux 增补 ==');

const required = [
  'story-journey-mobile-go-plan.json',
  'story-journey-mobile-scope-dismiss.json',
];
const suites = JSON.parse(fs.readFileSync(path.join(root, 'scripts/qa/story-suites.json'), 'utf8'));
const mux = suites.suites['mobile-journey-ux'] || {};

for (const f of required) {
  fs.existsSync(path.join(root, 'scripts/qa/stories', f)) ? L.ok(f) : L.bad('缺少', f);
  mux.stories && mux.stories.includes(f) ? L.ok('套件 ' + f) : L.bad('套件未含', f);
}

const mustSuite = [
  'story-journey-today-skip-snooze.json',
  'story-journey-morning-evening-mit-line.json',
  'story-journey-ritual-cross-day-reject.json',
  'story-journey-capture-then-attention.json',
];
for (const f of mustSuite) {
  mux.stories && mux.stories.includes(f) ? L.ok('套件 ' + f) : L.bad('套件未含', f);
}

const scripts = fs.readFileSync(path.join(root, 'scripts/e2e/lib/story-scripts.cjs'), 'utf8');
scripts.includes('assertMobileScopeDismissed') ? L.ok('assertMobileScopeDismissed') : L.bad('缺少', 'script');

const cat = JSON.parse(fs.readFileSync(path.join(root, 'scripts/qa/stories/_catalog.json'), 'utf8'));
for (const f of required) {
  cat.runnableStoryFiles.includes(f) ? L.ok('catalog ' + f) : L.bad('catalog 缺', f);
}

process.exit(L.summary('verify-v932') ? 1 : 0);