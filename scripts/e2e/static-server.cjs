/* 零依赖静态服：为 Playwright 提供 index.html（仓库根）
   用法：const { startStaticServer } = require('./static-server.cjs'); */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
};

function safePath(urlPath) {
  const raw = decodeURIComponent(urlPath.split('?')[0]);
  const rel = raw === '/' ? '/index.html' : raw;
  const norm = path.normalize(rel.replace(/^\//, ''));
  if (norm.includes('..')) return null;
  const abs = path.join(ROOT, norm);
  if (!abs.startsWith(ROOT)) return null;
  return abs;
}

function startStaticServer(port) {
  port = port || 4173;
  const server = http.createServer((req, res) => {
    const file = safePath(req.url || '/');
    if (!file || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve, reject) => {
    server.listen(port, '127.0.0.1', () => resolve({ server, port, baseURL: `http://127.0.0.1:${port}` }));
    server.on('error', reject);
  });
}

module.exports = { ROOT, startStaticServer };