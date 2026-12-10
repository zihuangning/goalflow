const path = require('path');

function pad3(n) {
  return String(n).padStart(3, '0');
}

function padStep(stepId) {
  const s = String(stepId == null ? '0' : stepId);
  if (/^\d+$/.test(s)) return s.padStart(2, '0');
  return s.replace(/[^\w-]+/g, '-').slice(0, 24);
}

function storyFolderName(seq, storyId) {
  return `${pad3(seq)}-${storyId}`;
}

function slugStoryId(storyId) {
  return String(storyId || 'story').replace(/[^\w-]+/g, '_').slice(0, 56);
}

/** 文件名友好 UTC 时间戳（毫秒） */
function shotTimestampSlug(d = new Date()) {
  const p = (n, w = 2) => String(n).padStart(w, '0');
  const x = d instanceof Date ? d : new Date(d);
  return `${x.getUTCFullYear()}${p(x.getUTCMonth() + 1)}${p(x.getUTCDate())}T`
    + `${p(x.getUTCHours())}${p(x.getUTCMinutes())}${p(x.getUTCSeconds())}${p(x.getUTCMilliseconds(), 3)}Z`;
}

/**
 * 扁平 shots 命名（全 pack 共用一个 shots/ 目录）：
 *   {viewport}_{seq3}_{storyId}_{step}_{ordinal6}_{before|after}_{utcMs}.png
 * 全局 ordinal + 时间戳保证按拍摄顺序排序；同一步 before 的 ordinal 小于 after。
 */
function buildShotFileName(opts) {
  const {
    viewport,
    project,
    storySeq,
    storyId,
    stepId,
    phase,
    shotOrdinal,
    capturedAt,
  } = opts;
  const vp = slugStoryId(viewport || project || 'desktop');
  const seq = pad3(storySeq);
  const sid = slugStoryId(storyId);
  const step = padStep(stepId);
  const ph = phase === 'after' ? 'after' : 'before';
  const ord = String(shotOrdinal).padStart(6, '0');
  const ts = shotTimestampSlug(capturedAt);
  return `${vp}_${seq}_${sid}_${step}_${ord}_${ph}_${ts}.png`;
}

module.exports = {
  pad3,
  padStep,
  storyFolderName,
  slugStoryId,
  shotTimestampSlug,
  buildShotFileName,
};