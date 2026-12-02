const fs = require('fs');
const path = require('path');

function parse(file) {
  const t = fs.readFileSync(file, 'utf8');
  const m = t.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  const name = (m[1].match(/^name:\s*["']?([^\n"']+)/m) || [])[1];
  let desc = '';
  const block = m[1].match(/^description:\s*["']([\s\S]*?)["']\s*$/m);
  const folded = m[1].match(/^description:\s*>\s*\n([\s\S]*?)(?=\n[a-zA-Z_][\w-]*:|\n*$)/m);
  const plain = m[1].match(/^description:\s*(.+)$/m);
  if (block) desc = block[1];
  else if (folded) desc = folded[1];
  else if (plain) desc = plain[1];
  desc = String(desc || '').replace(/\s+/g, ' ').trim();
  return { name, desc };
}

const roots = ['.agents/skills', '.cursor/skills'];
const seen = new Set();
const rows = [];
for (const root of roots) {
  if (!fs.existsSync(root)) continue;
  for (const d of fs.readdirSync(root, { withFileTypes: true }).filter((x) => x.isDirectory())) {
    const f = path.join(root, d.name, 'SKILL.md');
    if (!fs.existsSync(f) || seen.has(d.name)) continue;
    seen.add(d.name);
    const p = parse(f) || { name: d.name, desc: '' };
    rows.push({ dir: d.name, name: p.name || d.name, desc: (p.desc || '').slice(0, 280), from: root });
  }
}
rows.sort((a, b) => a.dir.localeCompare(b.dir));
fs.writeFileSync('.tmp/skill-meta.json', JSON.stringify(rows, null, 2), 'utf8');
console.log('wrote', rows.length);
