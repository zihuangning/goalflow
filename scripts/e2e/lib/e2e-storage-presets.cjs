/**
 * Playwright initScript：按预设 id 注入 localStorage（对标「测试环境 Token 注入」）。
 * 预设文件：scripts/e2e/fixtures/storage-presets/<id>.json
 */
const fs = require('fs');
const path = require('path');

const PRESETS_DIR = path.join(__dirname, '..', 'fixtures', 'storage-presets');

function listStoragePresetIds() {
  if (!fs.existsSync(PRESETS_DIR)) return [];
  return fs
    .readdirSync(PRESETS_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.replace(/\.json$/, ''))
    .sort();
}

function loadStoragePreset(presetId) {
  const id = String(presetId || '').trim();
  if (!id) throw new Error('storage-preset id 为空');
  const p = path.join(PRESETS_DIR, `${id}.json`);
  if (!fs.existsSync(p)) {
    throw new Error(`未知 storage-preset: ${id}（见 ${PRESETS_DIR}）`);
  }
  const data = JSON.parse(fs.readFileSync(p, 'utf8'));
  const pairs = data.localStorage || {};
  return { id, pairs };
}

/** 返回可传给 page.addInitScript(fn) 的函数体（闭包内已固化 pairs） */
function installStoragePresetScript(presetId) {
  const { pairs } = loadStoragePreset(presetId);
  return () => {
    for (const [key, val] of Object.entries(pairs)) {
      try {
        localStorage.setItem(key, typeof val === 'string' ? val : JSON.stringify(val));
      } catch (e) { /* */ }
    }
  };
}

/** boot 项：storage-preset:llm-stub 或别名 llm-stub */
function parseStoragePresetBootToken(token) {
  const t = String(token || '');
  if (t === 'llm-stub') return 'llm-stub';
  const m = /^storage-preset:(.+)$/.exec(t);
  return m ? m[1].trim() : null;
}

module.exports = {
  PRESETS_DIR,
  listStoragePresetIds,
  loadStoragePreset,
  installStoragePresetScript,
  parseStoragePresetBootToken,
};