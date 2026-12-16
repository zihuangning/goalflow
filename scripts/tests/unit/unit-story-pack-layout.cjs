/* Story Pack 扁平截图命名 */
const assert = require('assert');
const { buildShotFileName, shotMode } = require('../../e2e/lib/story-pack-layout.cjs');

const opts = {
  viewport: 'desktop',
  storySeq: 7,
  storyId: 'story-journey-clear-all-undo',
  storyTitle: '清空 / 撤销',
  stepSeq: 2,
  stepId: 'undo',
  intent: '点击“撤销”',
  phase: 'before',
  shotOrdinal: 19,
};

const name = buildShotFileName(opts);
assert.strictEqual(name, '桌面端_007_清空-撤销_第02步_点击“撤销”_000019_操作前.png');
const after = buildShotFileName({ ...opts, phase: 'after', shotOrdinal: 20 });
assert.ok(name.localeCompare(after, 'zh-CN') < 0);
assert.match(buildShotFileName({ ...opts, viewport: 'mobile', phase: 'after', failed: true }), /^移动端_007_.*_失败现场\.png$/);
const safe = buildShotFileName({ ...opts, intent: 'a<>:"/\\|?*#%\x01' + '图'.repeat(300) });
assert.doesNotMatch(safe, /[<>:"/\\|?*#%\x01]/);
assert.ok(Buffer.byteLength(safe) < 255);
assert.strictEqual(shotMode('compact'), 'compact');
assert.strictEqual(shotMode('FULL'), 'full');
assert.throws(() => shotMode('typo'), /截图模式/);
console.log('OK unit-story-pack-layout', name);