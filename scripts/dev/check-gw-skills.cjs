const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const repo = path.resolve(__dirname, '../..');
const base = path.join(repo, 'docs/qa/gw');
const read = name => fs.readFileSync(path.join(base, name), 'utf8');
const stages = ['pipeline', 'plan', 'test', 'test_scenario', 'code', 'review', 'run', 'dsh'];
const refs = new Set(read('reference/gw-skills-sync.list').split(/\r?\n/)
  .map(s => s.trim()).filter(s => s && !s.startsWith('#')));
for (const extra of ['gw_test_scenario', 'golang-refactoring', 'golang-troubleshooting']) refs.add(extra);
for (const name of refs) assert.ok(read('reference/' + name + '/SKILL.md').trim(), name);
for (const [, target] of read('README.md').matchAll(/\]\(([^)]+)\)/g)) {
  assert.ok(fs.statSync(path.resolve(base, target)).isFile(), target);
}
for (const file of ['checkup.html', 'report-moduleboard.css', 'report-checkup.css', 'gw-user-note-snippet.html']) {
  assert.ok(read('_report/' + file).trim(), file);
}
const installed = process.argv.includes('--installed');
for (const stage of stages) {
  const name = 'gw_' + stage;
  const entry = read('entries/' + name + '.md');
  assert.ok(entry.split(/\r?\n/).includes('name: ' + name), name);
  for (const file of ['trim-skills', 'link-project-skills']) {
    assert.ok(read('../../../scripts/dev/' + file + '.ps1').includes("'" + name + "'"), name);
  }
  if (!installed) continue;
  for (const view of ['.agents', '.cursor', '.qoder']) {
    const file = path.join(repo, view, 'skills', name, 'SKILL.md');
    assert.equal(fs.readFileSync(file, 'utf8'), entry, file);
    assert.ok(fs.realpathSync(file).endsWith(path.join('goalflow-gw', name, 'SKILL.md')), file);
  }
}
console.log('GW OK', { stages: stages.length, references: refs.size, installed });
