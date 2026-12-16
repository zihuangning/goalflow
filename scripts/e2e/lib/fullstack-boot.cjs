/**
 * 前后端联调：注入「已入门 + 可选云同步 + HTTP 日志」；Playwright 侧 API 抓包。
 */
const fs = require('fs');

const DEFAULT_API = 'http://127.0.0.1:8091';
const DEFAULT_OWNER = 'fullstack-e2e-owner-00000001';

function fullstackEnabled() {
  return process.env.GF_FULLSTACK === '1';
}

function resolveFullstackConfig() {
  return {
    apiBase: (process.env.GF_API_BASE || DEFAULT_API).replace(/\/+$/, ''),
    syncToken: String(process.env.GF_SYNC_TOKEN || '').trim(),
    owner: String(process.env.GF_SYNC_OWNER || DEFAULT_OWNER).trim(),
    logOn: process.env.GF_CLOUD_SYNC_LOG === '1' || fullstackEnabled(),
  };
}

/** 在页面脚本执行前：等价于「自动登录/入门」+ 开启云同步（非 OTP；见 goalflow-server-porting） */
async function applyFullstackBoot(page) {
  if (!fullstackEnabled()) return;
  const cfg = resolveFullstackConfig();
  await page.addInitScript((c) => {
    if (c.logOn) {
      try { localStorage.setItem('gf_cloud_sync_log', '1'); } catch (e) { /* */ }
    }
    try { localStorage.setItem('goalflow.syncOwner', c.owner); } catch (e) { /* */ }
    let meta = {};
    try { meta = JSON.parse(localStorage.getItem('goalfocus.meta.v1') || '{}'); } catch (e) { meta = {}; }
    meta.onboarded = true;
    meta.prefs = meta.prefs || {};
    meta.prefs.cloudSync = {
      enabled: true,
      apiBase: c.apiBase,
      syncToken: c.syncToken || '',
      pullOnStart: true,
    };
    try { localStorage.setItem('goalfocus.meta.v1', JSON.stringify(meta)); } catch (e) { /* */ }
  }, cfg);
}

function apiHostPattern(cfg) {
  const u = cfg.apiBase;
  try {
    const { host } = new URL(u);
    return host;
  } catch (e) {
    return '127.0.0.1:8091';
  }
}

/** Playwright 网络层：记录指向 API 的请求/响应体（截断） */
function attachCloudApiTrafficLog(page, bucket, cfg) {
  const host = apiHostPattern(cfg || resolveFullstackConfig());
  const max = 8000;
  const clip = (s) => {
    const t = s == null ? '' : String(s);
    return t.length > max ? t.slice(0, max) + '…[truncated]' : t;
  };

  page.on('request', (req) => {
    if (!req.url().includes(host)) return;
    bucket.push({
      layer: 'playwright',
      dir: 'request',
      url: req.url(),
      method: req.method(),
      postData: clip(req.postData()),
      at: new Date().toISOString(),
    });
  });

  page.on('response', async (res) => {
    if (!res.url().includes(host)) return;
    let body = '';
    try {
      body = clip(await res.text());
    } catch (e) {
      body = '[body unreadable]';
    }
    bucket.push({
      layer: 'playwright',
      dir: 'response',
      url: res.url(),
      status: res.status(),
      body,
      at: new Date().toISOString(),
    });
  });
}

async function flushFullstackHttpLogs(page, trafficBucket, logPath) {
  const lines = [];
  let spa = [];
  try {
    spa = await page.evaluate(() => (window.__GF_CLOUD_HTTP_LOG__ || []).slice());
  } catch (e) {
    spa = [];
  }
  for (const e of spa) lines.push(JSON.stringify({ layer: 'spa', ...e }));
  for (const e of trafficBucket) lines.push(JSON.stringify(e));
  if (lines.length && logPath) {
    fs.appendFileSync(logPath, `${lines.join('\n')}\n`, 'utf8');
  }
  trafficBucket.length = 0;
}

module.exports = {
  fullstackEnabled,
  resolveFullstackConfig,
  applyFullstackBoot,
  attachCloudApiTrafficLog,
  flushFullstackHttpLogs,
};