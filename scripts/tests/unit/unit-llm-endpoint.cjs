/* LLM 端点归一化 */
const L = require('../lib.cjs');
const { resolveLLMChatUrl } = L.requireApp();

L.eq('空 → DeepSeek 默认', resolveLLMChatUrl(''), 'https://api.deepseek.com/chat/completions');
L.eq('完整 completions', resolveLLMChatUrl('https://api.example.com/v1/chat/completions'), 'https://api.example.com/v1/chat/completions');
L.eq('/v1 后缀', resolveLLMChatUrl('https://api.openai.com/v1'), 'https://api.openai.com/v1/chat/completions');
L.eq('DeepSeek 根地址', resolveLLMChatUrl('https://api.deepseek.com/'), 'https://api.deepseek.com/chat/completions');
L.eq('通用根地址', resolveLLMChatUrl('https://my-proxy.example'), 'https://my-proxy.example/v1/chat/completions');

process.exitCode = L.summary('unit-llm-endpoint') ? 1 : 0;