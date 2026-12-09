/* 从 assets/icons/kubai-line/*.svg 生成 gf-model 用的 path 片段（stroke 2→1.8） */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const dir = path.join(ROOT, 'assets/icons/kubai-line');
const map = { today: 'sun', plan: 'target', insights: 'chart-bar', ai: 'sparkles', capture: 'zap', more: 'more-horizontal' };

const lines = ['const GF_KUBAI_LINE_INNER = {'];
for (const [key, file] of Object.entries(map)) {
  const raw = fs.readFileSync(path.join(dir, `${file}.svg`), 'utf8');
  const inner = raw
    .replace(/<svg[^>]*>/, '')
    .replace(/<\/svg>\s*/, '')
    .replace(/stroke-width="2"/g, 'stroke-width="1.8"')
    .trim();
  lines.push(`  ${key}: '${inner.replace(/'/g, "\\'")}',`);
}
lines.push('};');
console.log(lines.join('\n'));