# 知行仓（wechat_fitness）后端 — 本仓未编译部分

完整 Go 后端仍在：

**`E:\selfwork\wechat_fitness\server`**

## GoalFlow 本仓已编入

- `cmd/api` → 仅 `internal/goalflow`（`GET/PUT /api/v1/goalflow/state`）
- `internal/platform`、`internal/infra/opsalert`、`config`、`deploy`（自 wechat 平台层拷贝）

## 刻意未端口（需要时再拷）

| 能力 | wechat 路径 | 何时需要 |
|------|-------------|----------|
| 登录 / JWT | `internal/identity/auth`、`login`、`app` | 多用户同步、替换 `X-GoalFlow-Owner` |
| DevAuth | `handler` + `config.DevAuthEnabled` | 本地/CI 用 token 测 API |
| HTTP 业务 | `internal/interfaces/http` 全家桶 | **不要整拷**；只摘 auth 段路由 |
| Worker | `cmd/worker` | 服务端推送/队列（GoalFlow 默认不需要） |
| apitest | `cmd/apitest`、`internal/apitest` | Go API YAML 场景（与 Node QA 互补） |

按步骤移植：[`docs/dev/goalflow-server-porting.md`](../../docs/dev/goalflow-server-porting.md)