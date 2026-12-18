# GoalFlow 后端：未端口清单 · 按需从 wechat_fitness 移植

> **真源仓库**：`E:\selfwork\wechat_fitness\server`（知行仓）  
> **本仓首期**：只编译 `cmd/api` + `internal/goalflow` + 已拷贝的 **platform / infra / deploy / config**。  
> **产品边界不变**：主路径仍以浏览器 `localStorage` 为准；Go API = **可选**多设备/备份同步，不要求登录才能用 SPA。

## 1. 本期刻意未端口（不编入 `goalflow/server` 构建）

| 类别 | wechat_fitness 位置 | 说明 |
|------|---------------------|------|
| **登录 / 会话** | 已接入 `server/internal/identity/{auth,login,app,ports,infra/redis,httpapi}` | JWT、刷新、大陆手机号验证码、微信小程序 `jscode2session`。`app` 只保留 `GetMember`。状态同步仍用 owner 头，不强制登录 |
| **DevAuth** | `config` 的 `DevAuthEnabled` + `handler` 内 `POST /api/v1/auth/dev` 等 | 仅 `APP_ENV=local`；生产 config 会拒绝开启 |
| **HTTP 业务域** | `interfaces/http` 中 evidence / family / advice / action / … | 知行仓产品 API，与目标流无关 |
| **Worker** | `cmd/worker`、异步投递/队列消费 | GoalFlow 首期无推送/提醒服务端 |
| **apitest** | `cmd/apitest`、`internal/apitest`、`scenarios/*.yaml` | 本仓 API 契约用 **Go test** + `store_test.go`；发版门禁仍是 **Node** `scripts/tests` |
| **compose 门面** | `internal/compose` | 装配多域 Service；GoalFlow 仅需 `goalflow.API` |

当前拥有者占位：`X-GoalFlow-Owner`（或 `?owner=`），见 [`goalflow-api.md`](./goalflow-api.md)。

## 2. 已从 wechat 拷贝（可继续共用）

| 本仓路径 | 来源 |
|----------|------|
| `server/internal/platform/*` | 配置、httpx、validation、security、logx |
| `server/internal/infra/opsalert` | 运维告警 webhook（可选） |
| `server/internal/infra/redis` | Redis 客户端（GoalFlow 简化版） |
| `server/deploy/*`、`server/config/*` | 部署模板（按需改镜像名/端口，勿照搬 zhixing 域名） |

## 3. 需要登录 / 多租户时再移植（推荐顺序）

### 3.1 最小身份层（替换 `X-GoalFlow-Owner`）

1. 从 wechat **复制**（改 `go.mod` import 为 `github.com/zihuangning/goalflow/server/...`）：
   - `internal/identity/auth`
   - `internal/identity/login`（若只要 dev 登录，可先只 port `login` 里 dev 分支 + redis adapter）
   - `internal/identity/infra/redis`
   - `internal/identity/ports`、`internal/identity/app`（按依赖裁剪）
2. 在 `config` 增加字段：`DevAuthEnabled`、`JWTSecret`、`AdminSecret`（对齐 wechat `config.go` 校验逻辑）。
3. 新建 `server/internal/interfaces/http`（或扩 `goalflow/handler.go`）只挂：
   - `POST /api/v1/auth/dev`（local）
   - `POST /api/v1/auth/refresh`、`GET /api/v1/auth/me`
   - **不要**整文件复制 wechat 的 `handler.go`（上千行业务路由）。
4. `goalflow` 路由组加 `r.Use(auth.Middleware)`，`ownerFrom` 改为 `memberId`（与 JWT sub 一致）。
5. 单测：`auth` 包自带 `*_test.go` 一并拷；本仓 `verify-goalflow-server.cjs` 可增「已启用 auth 时必有 `/auth/dev`」类断言。

参考路由入口：`wechat_fitness/server/internal/interfaces/http/handler.go` 的 `Routes` 中 **仅 auth 段**（约 L55–80），其余删除。

### 3.2 DevAuth 与 apitest（可选，本地/CI）

- **DevAuth**：仅当需要「脚本带 token 打同步 API」时启用；与 Node Story/Playwright **无关**。
- **apitest**：若要为 Go API 写 YAML 多步场景，再拷 `cmd/apitest` + `internal/apitest`，场景文件新建 `server/scenarios/goalflow_sync.yaml`（登录 dev → GET/PUT state → 409 冲突），**勿**复用知行仓 `scenario_group_family.yaml` 等。
- 发版主门禁仍用：`node scripts/tests/run.cjs --with-checks`（见 [`qa-pipeline.md`](./qa-pipeline.md)）。

### 3.3 Worker（一般 GoalFlow 不需要）

仅当要做「服务端定时提醒 / 推送」时再考虑 `cmd/worker`；与纯前端 MIT/闹钟逻辑重复，默认 **不端口**。

## 4. 前端接同步时的注意点（未做）

- `assets/js` 读写仍以 localStorage 为默认真源；接 API 时需：`deviceId`、乐观锁 `ifRevision`、409 冲突 UI、离线队列。
- 登录后 `owner` = JWT `memberId`，禁止把 token 写入仓库或 OpenMemory。

## 5. 自检命令

```powershell
node scripts/checks/verify-goalflow-server.cjs
cd server && go test ./...
.\scripts\goalflow-api-run.ps1
```

## 6. 相关文档

- [`goalflow-api.md`](./goalflow-api.md) — 首期 Redis 同步接口
- [`server/legacy/README.md`](../../server/legacy/README.md) — 遗产说明
- [`qa-pipeline.md`](./qa-pipeline.md) — Node 四层测试 vs 知行 apitest 对照