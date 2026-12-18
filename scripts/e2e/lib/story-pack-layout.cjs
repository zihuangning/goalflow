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

function shotMode(value = process.env.GF_STORY_SHOT_MODE || 'key') {
  const mode = value.toLowerCase();
  if (!['key', 'compact', 'full', 'failures'].includes(mode)) throw new Error(`未知截图模式：${value}`);
  return mode;
}

function shotLabel(value, fallback) {
  // Windows 文件名和本地 HTML 链接共用；按码点截断，避免截断 emoji。
  const text = String(value || '').replace(/[<>:"/\\|?*#%\x00-\x1f\s·]+/g, '-');
  return Array.from(text).slice(0, 22).join('').replace(/^[-.]+|[-.]+$/g, '') || fallback;
}

const SHOT_NAMING = '{端}_{场景序号}_{场景标题}_第{步骤序号}步_{操作意图}_{图片序号}_{阶段}.png';

function buildShotFileName(opts) {
  const vp = (opts.viewport || opts.project) === 'mobile' ? '移动端' : '桌面端';
  const title = shotLabel(opts.storyTitle, '未命名场景');
  const intent = shotLabel(opts.intent, '检查页面');
  const step = padStep(opts.stepSeq ?? opts.stepId);
  const phase = opts.phase === 'before' ? '操作前' : opts.failed ? '操作后_失败现场' : '操作后';
  const ord = String(opts.shotOrdinal).padStart(6, '0');
  // 先排数字再排阶段，避免中文按拼音排序时「后」排在「前」之前。
  return `${vp}_${pad3(opts.storySeq)}_${title}_第${step}步_${intent}_${ord}_${phase}.png`;
}

module.exports = {
  pad3,
  padStep,
  storyFolderName,
  SHOT_NAMING,
  shotMode,
  buildShotFileName,
};