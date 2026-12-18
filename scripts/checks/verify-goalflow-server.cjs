/* GoalFlow Go API 骨架在位
   运行：node scripts/checks/verify-goalflow-server.cjs */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const root = L.ROOT;
const s = (p) => (fs.existsSync(path.join(root, p)) ? fs.readFileSync(path.join(root, p), 'utf8') : '');

console.log('== GoalFlow server 骨架 ==');
const exists = (name, rel) => (fs.existsSync(path.join(root, rel)) ? L.ok(name) : L.bad(name, '缺失: ' + rel));
exists('cmd/api/main.go', 'server/cmd/api/main.go');
exists('goalflow store', 'server/internal/goalflow/store.go');
exists('go.mod', 'server/go.mod');
L.assertContains('同步路由', 'getState', s('server/internal/goalflow/handler.go'));
L.assertContains('goalflow 子路由', '/api/v1/goalflow', s('server/internal/goalflow/handler.go'));
L.assertContains('平台层拷贝', 'package config', s('server/internal/platform/config/config.go'));
L.assertContains('API 文档', 'goalflow/state', s('docs/dev/goalflow-api.md'));
L.assertContains('移植清单', 'goalflow-server-porting', s('docs/dev/goalflow-api.md'));

const absent = (name, rel) => (fs.existsSync(path.join(root, rel)) ? L.bad(name, '不应存在: ' + rel) : L.ok(name));
exists('identity auth', 'server/internal/identity/auth/auth.go');
exists('identity login', 'server/internal/identity/login/phone.go');
exists('identity redis adapter', 'server/internal/identity/infra/redis/adapter.go');
absent('仍无 apitest', 'server/cmd/apitest');
absent('仍无 worker', 'server/cmd/worker');

const serverTree = [
  'server/cmd/api/main.go',
  'server/internal/identity/httpapi/routes.go',
  'server/go.mod',
].map((p) => s(p)).join('\n');
L.assertContains('main 挂身份层', 'internal/identity', serverTree);
L.assertContains('手机验证码路由', '/phone/send-code', serverTree);
L.assertContains('微信小程序登录路由', '/wechat', serverTree);
L.assertContains('刷新路由', '/refresh', serverTree);

console.log('\n== GoalFlow API 脚本与 Compose ==');
const scripts = [
  'scripts/goalflow-api-common.ps1',
  'scripts/goalflow-api-build.ps1',
  'scripts/goalflow-api-run.ps1',
  'scripts/goalflow-api-docker-up.ps1',
  'scripts/goalflow-api-docker-down.ps1',
  'scripts/goalflow-api-stop.ps1',
  'scripts/goalflow-api-deploy.ps1',
];
scripts.forEach((p) => (fs.existsSync(path.join(root, p)) ? L.ok(p) : L.bad(p, '缺失')));
(fs.existsSync(path.join(root, 'server/Dockerfile.goalflow')) ? L.ok : L.bad)('Dockerfile.goalflow');
(fs.existsSync(path.join(root, 'server/deploy/docker-compose.local.yml')) ? L.ok : L.bad)('compose local');
(fs.existsSync(path.join(root, 'server/deploy/docker-compose.goalflow.prod.yml')) ? L.ok : L.bad)('compose goalflow prod');
L.assertContains('docker 本地配置', 'redis:6379', s('server/config/goalflow.docker.local.json'));
L.assertContains('legacy prod compose 用 GoalFlow Dockerfile', 'Dockerfile.goalflow', s('server/deploy/docker-compose.prod.yml'));
L.assertNotContains('prod compose 无 worker', '\n  worker:', s('server/deploy/docker-compose.prod.yml'));

process.exit(L.summary('verify-goalflow-server') ? 1 : 0);