/* v8.97：AI 模型 id 可配置，默认 deepseek-flash */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const model = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');
const ui = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const tokens = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-tokens.js'), 'utf8');

L.assertContains('STORAGE.llmModel', 'llmModel:', tokens);
L.assertContains('getLLMModel 定义', 'function getLLMModel', model);
L.assertFnContains('callLLM 用可配置模型', 'callLLM', 'getLLMModel()', model);
L.assertContains('默认 deepseek-flash', "LLM_MODEL_DEFAULT = 'deepseek-flash'", model);
L.assertNotContains('硬编码 deepseek-v4-flash 请求', 'deepseek-v4-flash', model.split('callLLM')[1] || '');
L.assertContains('设置模型独立栏', 'id="setApiModelSection"', ui);
L.assertContains('AI 页模型输入', 'id="aiApiModel"', html);
L.assertContains('模型候选项', 'id="llmModelSuggestions"', html);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 8.97 ? L.ok : L.bad)('版本 ≥ 8.97', '当前 ' + curV);

process.exit(L.summary('verify-v897') ? 1 : 0);