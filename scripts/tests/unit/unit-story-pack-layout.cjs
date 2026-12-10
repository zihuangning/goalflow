/* Story Pack 扁平截图命名 */
const assert = require('assert');
const { buildShotFileName } = require('../../e2e/lib/story-pack-layout.cjs');

const name = buildShotFileName({
  viewport: 'desktop',
  storySeq: 7,
  storyId: 'story-journey-clear-all-undo',
  stepId: '2',
  phase: 'before',
  shotOrdinal: 19,
  capturedAt: new Date('2026-12-10T08:12:31.490Z'),
});

assert.match(name, /^desktop_007_story-journey-clear-all-undo_02_000019_before_\d{8}T\d{9}Z\.png$/);
assert.ok(!name.includes('step-01'));
console.log('OK unit-story-pack-layout', name);