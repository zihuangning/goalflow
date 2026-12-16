# GoalFlow Go 后端 · 开发约束（自 wechat_fitness 拷贝）

> 用户 API 契约见 [`goalflow-api.md`](goalflow-api.md)。首期 **不编译** 知行仓业务域。

## 构建边界

| 纳入 `go build ./cmd/api` | 不纳入（见 [`server/legacy/README.md`](../../server/legacy/README.md)） |
|---------------------------|---------------------------------------------------------------------------|
| `cmd/api` | evidence / family / advice / worker 全量 HTTP |
| `internal/goalflow` | apitest 场景 HTTP |
| `internal/platform`、`internal/infra/redis` | 旧 csvdata / evidence_sources 等 |

- **Go module**：`github.com/zihuangning/goalflow/server`（勿混 `wechat_fitness` 的 module path）。
- **拷贝纪律**：从 `E:\selfwork\wechat_fitness\server` **按需**拷贝；编入后立即删掉未引用包与路由，保证 `go build` / `go test ./internal/goalflow/...` 绿。

## 配置与运行

```powershell
docker run -d --name redis-gf -p 6379:6379 redis:7-alpine
cd E:\selfwork\goalflow\server
$env:APP_ENV = 'local'
$env:CONFIG_FILE = 'config/goalflow.local.json'   # Redis DB=2
go run ./cmd/api    # :8091
```

### 脚本（编译 / 运行 / 停服 / 部署）

| 脚本 | 作用 |
|------|------|
| `goalflow-api-build.ps1` | 编译 → `server/bin/goalflow-api.exe` |
| `goalflow-api-run.ps1` | 本机前台（`-Binary` / `-BuildFirst`） |
| `goalflow-api-docker-up.ps1` | Docker 本地栈 Redis + API |
| `goalflow-api-docker-down.ps1` | 停本地栈 |
| `goalflow-api-stop.ps1` | Docker 停 + 可选杀 `:8091` 进程 |
| `goalflow-api-deploy.ps1` | prod-smoke compose（`-Down`） |

详见 [`server/README.md`](../../server/README.md)、[`server/deploy/README-goalflow.md`](../../server/deploy/README-goalflow.md)。

加载顺序见 [`server/config/README.md`](../../server/config/README.md)：`CONFIG_FILE` → `APP_ENV` → 环境变量覆盖。

**prod 门闩**（自知行仓平台层）：`APP_ENV=prod` 时强 JWT、关 `DEV_AUTH`、SMS 网关等。GoalFlow **当前未端口 identity**，生产若只暴露 `/api/v1/goalflow/state`，仍无 OTP；端口登录后再启用门闩文档中的 SMS/JWT 条目。

## CORS 与联调

- `APP_ENV=local` 时 [`LocalDevCORSMiddleware`](../../server/cmd/api/main.go) 放开浏览器跨域。
- SPA 用 **`file://` 打开时浏览器不发跨域到 localhost**；联调请用静态 HTTP（如 `npx serve`）打开 `index.html`，或在设置里仅离线使用。
- 默认 API：`http://127.0.0.1:8091`。

## 验证

```powershell
cd server
go build ./cmd/api
go test ./internal/goalflow/...
node ../scripts/checks/verify-goalflow-server.cjs
```

前端对接后：`node scripts/checks/verify-v907.cjs`、`node scripts/tests/unit/unit-v907-cloud-sync.cjs`。

## Phase 2（文档清单，本期不做）

从 `wechat_fitness/server` 按需端口：

1. `internal/identity/auth`、`login`、`POST /auth/dev`（`DevAuthEnabled`，仅 local）。
2. 中间件：JWT `memberId` 替代 `X-GoalFlow-Owner`。
3. **删除**易去的旧 HTTP：SMS/家庭/evidence 等（对照 wechat `cmd/api/main.go` 路由表，只保留 GoalFlow 所需）。
4. **仍延后**：worker 队列、全量 `scenarios/*.yaml` apitest 进 CI。

部署样板仍在 `server/deploy/`（Compose/Nginx），GoalFlow 上线前需改写域名与 compose 服务名，勿直接对真实用户开放知行仓 `prod-smoke` 配置。