/* Skyvern API 冒烟：外站一句话取数（Hacker News #1）
   需环境变量 SKYVERN_API_KEY、SKYVERN_BASE_URL（勿提交仓库）
   运行：node scripts/qa/skyvern/smoke-api.cjs [--probe-ui]
   无 Key 时 exit 0 并 skip（不进默认门禁） */
const http = require('http');
const https = require('https');

const ROOT = require('path').join(__dirname, '..', '..', '..');
const probeUi = process.argv.includes('--probe-ui');
const apiKey = process.env.SKYVERN_API_KEY || '';
let baseUrl = (process.env.SKYVERN_BASE_URL || '').replace(/\/$/, '');

function loadDotEnv() {
  if (apiKey && baseUrl) return;
  const fs = require('fs');
  const p = require('path').join(__dirname, '.env');
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const m = t.match(/^([A-Z_]+)=(.*)$/);
    if (!m) continue;
    if (m[1] === 'SKYVERN_API_KEY' && !process.env.SKYVERN_API_KEY) {
      process.env.SKYVERN_API_KEY = m[2].replace(/^["']|["']$/g, '');
    }
    if (m[1] === 'SKYVERN_BASE_URL' && !process.env.SKYVERN_BASE_URL) {
      process.env.SKYVERN_BASE_URL = m[2].replace(/^["']|["']$/g, '');
    }
  }
}
loadDotEnv();
const key = process.env.SKYVERN_API_KEY || '';
baseUrl = (process.env.SKYVERN_BASE_URL || '').replace(/\/$/, '');

if (!key) {
  console.log('⊘ skip skyvern smoke：未设置 SKYVERN_API_KEY（见 docs/dev/skyvern-external-flows.md）');
  process.exit(0);
}
if (!baseUrl) {
  console.error('✗ 须显式设置 SKYVERN_BASE_URL（Cloud 或本机 8000）');
  process.exit(1);
}

function request(method, path, body) {
  const u = new URL(path, baseUrl + '/');
  const lib = u.protocol === 'https:' ? https : http;
  const payload = body ? JSON.stringify(body) : null;
  return new Promise((resolve, reject) => {
    const req = lib.request({
      hostname: u.hostname,
      port: u.port || (u.protocol === 'https:' ? 443 : 80),
      path: u.pathname + u.search,
      method,
      headers: {
        'x-api-key': key,
        'Content-Type': 'application/json',
        ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
      },
      timeout: 60000,
    }, (res) => {
      let raw = '';
      res.on('data', (c) => { raw += c; });
      res.on('end', () => {
        let json = null;
        try { json = raw ? JSON.parse(raw) : null; } catch (e) { /* */ }
        resolve({ status: res.statusCode, json, raw });
      });
    });
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error('timeout')));
    if (payload) req.write(payload);
    req.end();
  });
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function probeLocalUi() {
  if (!baseUrl.includes('localhost') && !baseUrl.includes('127.0.0.1')) return;
  return new Promise((resolve) => {
    const req = http.get('http://localhost:8080/', { timeout: 4000 }, (res) => {
      resolve(res.statusCode >= 200 && res.statusCode < 500);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
  });
}

(async () => {
  console.log('== Skyvern smoke ==');
  console.log('  base:', baseUrl);

  if (probeUi) {
    const ok = await probeLocalUi();
    console.log(ok ? '  ✓ UI :8080 可达' : '  · UI :8080 未起（Compose 可选）');
  }

  const body = {
    prompt: 'Get the title and points of the #1 post',
    url: 'https://news.ycombinator.com',
    data_extraction_schema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Title of the top post' },
        points: { type: 'integer', description: 'Points of the top post' },
      },
      required: ['title', 'points'],
    },
  };

  const start = await request('POST', '/v1/run/tasks', body);
  if (start.status < 200 || start.status >= 300) {
    console.error('✗ POST /v1/run/tasks', start.status, start.raw?.slice(0, 400));
    process.exit(1);
  }
  const runId = start.json?.run_id || start.json?.runId || start.json?.id;
  if (!runId) {
    console.error('✗ 无 run_id', JSON.stringify(start.json)?.slice(0, 400));
    process.exit(1);
  }
  console.log('  run_id:', runId);

  const final = new Set(['completed', 'failed', 'terminated', 'timed_out', 'canceled']);
  const deadline = Date.now() + 8 * 60 * 1000;
  let last = null;
  while (Date.now() < deadline) {
    const poll = await request('GET', `/v1/runs/${runId}`);
    if (poll.status < 200 || poll.status >= 300) {
      console.error('✗ GET run', poll.status, poll.raw?.slice(0, 300));
      process.exit(1);
    }
    last = poll.json;
    const st = last?.status || last?.run_status;
    process.stdout.write(`  status: ${st}\n`);
    if (final.has(st)) break;
    await sleep(5000);
  }

  const st = last?.status || last?.run_status;
  if (!final.has(st)) {
    console.error('✗ 超时未完成');
    process.exit(1);
  }
  if (st !== 'completed') {
    console.error('✗', st, last?.failure_reason || last?.errors || '');
    process.exit(1);
  }
  const out = last?.output ?? last?.extracted_information ?? last?.task_outputs;
  console.log('✓ completed');
  console.log('  output:', JSON.stringify(out)?.slice(0, 500));
  process.exit(0);
})().catch((e) => {
  console.error('✗', e.message || e);
  process.exit(1);
});