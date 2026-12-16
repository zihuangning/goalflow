# GoalFlow Go API

从 `wechat_fitness/server` 拷贝 **platform · deploy · config**，首期只编译 `cmd/api` + `internal/goalflow`（无 Worker / 知行业务路由）。

## 脚本一览（仓库根 `scripts/`）

| 脚本 | 作用 |
|------|------|
| [`goalflow-api-build.ps1`](../scripts/goalflow-api-build.ps1) | `go build` → `server/bin/goalflow-api.exe` |
| [`goalflow-api-run.ps1`](../scripts/goalflow-api-run.ps1) | 本机前台跑 API（`go run` 或 `-Binary` / 已有二进制） |
| [`goalflow-api-docker-up.ps1`](../scripts/goalflow-api-docker-up.ps1) | Docker **本地栈**：Redis + API `:8091` |
| [`goalflow-api-docker-down.ps1`](../scripts/goalflow-api-docker-down.ps1) | 停本地 Docker 栈 |
| [`goalflow-api-stop.ps1`](../scripts/goalflow-api-stop.ps1) | 停 Docker + 可选结束本机 `:8091` 进程 |
| [`goalflow-api-deploy.ps1`](../scripts/goalflow-api-deploy.ps1) | **prod-smoke** 栈（`-Down` / `-Logs`） |

公共路径：[`goalflow-api-common.ps1`](../scripts/goalflow-api-common.ps1)。

## 快速开始

**本机 Redis + 进程（开发）**

```powershell
docker run -d --name redis-gf -p 6379:6379 redis:7-alpine
.\scripts\goalflow-api-run.ps1
# Ctrl+C 停进程
```

**本机 Docker 一键（推荐联调 SPA）**

```powershell
.\scripts\goalflow-api-docker-up.ps1
curl.exe -sS http://127.0.0.1:8091/healthz
.\scripts\goalflow-api-docker-down.ps1
```

**编译后跑二进制**

```powershell
.\scripts\goalflow-api-build.ps1
.\scripts\goalflow-api-run.ps1 -Binary
```

**受控 prod 冒烟（勿对真实用户开放）**

```powershell
.\scripts\goalflow-api-deploy.ps1 -Mode prod-smoke
.\scripts\goalflow-api-deploy.ps1 -Mode prod-smoke -Down
```

## Compose / 镜像

| 文件 | 说明 |
|------|------|
| [`Dockerfile.goalflow`](Dockerfile.goalflow) | 仅 `cmd/api` 多阶段镜像 |
| [`deploy/docker-compose.local.yml`](deploy/docker-compose.local.yml) | 本地 `goalflow-local` 项目名 |
| [`deploy/docker-compose.goalflow.prod.yml`](deploy/docker-compose.goalflow.prod.yml) | 单机 prod 范例 |
| [`config/goalflow.local.json`](config/goalflow.local.json) | 宿主机 Redis `127.0.0.1:6379` |
| [`config/goalflow.docker.local.json`](config/goalflow.docker.local.json) | 容器内 `redis:6379` |

知行仓完整 prod（含 Worker / 8081）仍为历史模板：[`deploy/docker-compose.prod.yml`](deploy/docker-compose.prod.yml) — **勿**与 GoalFlow 默认同跑。

## 文档

- API 契约：[`docs/dev/goalflow-api.md`](../docs/dev/goalflow-api.md)
- 开发约束：[`docs/dev/goalflow-server-dev.md`](../docs/dev/goalflow-server-dev.md)
- Phase 2 端口：[`docs/dev/goalflow-server-porting.md`](../docs/dev/goalflow-server-porting.md)
- 部署细节：[`deploy/README-goalflow.md`](deploy/README-goalflow.md)