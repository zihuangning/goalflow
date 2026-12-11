/* LLM 端点归一化 */
const L = require('../lib.cjs');
const { resolveLLMChatUrl, getLLMModel, persistLLMConfig } = L.requireApp();

L.eq('空 → DeepSeek 默认', resolveLLMChatUrl(''), 'https://api.deepseek.com/chat/completions');
L.eq('完整 completions', resolveLLMChatUrl('https://api.example.com/v1/chat/completions'), 'https://api.example.com/v1/chat/completions');
L.eq('/v1 后缀', resolveLLMChatUrl('https://api.openai.com/v1'), 'https://api.openai.com/v1/chat/completions');
L.eq('DeepSeek 根地址', resolveLLMChatUrl('https://api.deepseek.com/'), 'https://api.deepseek.com/chat/completions');
L.eq('通用根地址', resolveLLMChatUrl('https://my-proxy.example'), 'https://my-proxy.example/v1/chat/completions');

L.eq('未配置模型 → 默认', getLLMModel(), 'deepseek-flash');
persistLLMConfig({ model: 'qwen4-max' });
L.eq('持久化模型', getLLMModel(), 'qwen4-max');
persistLLMConfig({ model: 'deepseek-v4-flash' });
L.eq('旧模型名映射', getLLMModel(), 'deepseek-flash');
persistLLMConfig({ model: '' });

process.exitCode = L.summary('unit-llm-endpoint') ? 1 : 0;