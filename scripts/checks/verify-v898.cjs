/* v8.98：编辑项目时保留「重新 AI 分解」入口 */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
const modelJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');
const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');

console.log('== v8.98 项目设置 AI 重分解 ==');
L.assertFnContains('编辑态脚栏', 'openWorkflowMetaModal', 'wfmAiRedo');
L.assertFnContains('确认后 autoDecompose', 'openWorkflowMetaModal', "title: '重新 AI 分解'");
L.assertFnContains('历史 via edit-redo', 'openWorkflowMetaModal', "via: 'edit-redo'");

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 8.98 ? L.ok : L.bad)('版本 ≥ 8.98', '当前 ' + curV);

process.exit(L.summary('verify-v898') ? 1 : 0);