/* v8.95：AI 接口地址 + Key 本地配置 */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const html = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8');
const model = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-model.js'), 'utf8');
const ui = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-ui.js'), 'utf8');
const tokens = fs.readFileSync(path.join(L.ROOT, 'assets/js/gf-tokens.js'), 'utf8');

L.assertContains('STORAGE.llmBase', 'llmBase:', tokens);
L.assertContains('resolveLLMChatUrl 定义', 'function resolveLLMChatUrl', model);
L.assertFnContains('callLLM 用动态 URL', 'callLLM', 'resolveLLMChatUrl(getLLMBaseUrl())', model);
L.assertContains('设置 API 地址独立栏', 'id="setApiBaseSection"', ui);
L.assertContains('设置 API Key 独立栏', 'id="setApiKeySection"', ui);
L.assertContains('AI 页 API 地址', 'id="aiApiBase"', html);

const curV = (html.match(/\?v=([\d.]+)/) || [])[1];
(parseFloat(curV) >= 8.95 ? L.ok : L.bad)('版本 ≥ 8.95', '当前 ' + curV);

process.exit(L.summary('verify-v895') ? 1 : 0);