/* v8.99：确认「重新 AI 分解」后立刻关掉项目设置弹窗；API Key 引导改用 smartModal */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
const modelJs = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');
const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');

console.log('== v8.99 重新 AI 分解关弹窗 ==');
L.assertFnContains('确认后 dismiss', 'openWorkflowMetaModal', 'dismissModalMask(\'workflowMetaModal\')');
L.assertFnContains('API Key 不占用项目弹窗', 'showApiKeyPrompt', "openModalMask('smartModal'");
const redoBlock = modelJs.slice(modelJs.indexOf('startAiDecomposeFromForm'));
const closeBeforeMeta = redoBlock.indexOf('close();') < redoBlock.indexOf('updateWorkflowMeta(id, meta)');
(closeBeforeMeta ? L.ok : L.bad)('close 在 updateWorkflowMeta 之前', closeBeforeMeta ? '' : '顺序错误');

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 8.99 ? L.ok : L.bad)('版本 ≥ 8.99', '当前 ' + curV);

process.exit(L.summary('verify-v899') ? 1 : 0);