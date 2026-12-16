# GoalFlow Go API（首期 · Redis 存全量）

> 从 `wechat_fitness/server` 拷贝 **platform / deploy / config** 骨架；知行仓业务路由**未编入**本仓构建。数据主体从浏览器 `localStorage` 迁到 Redis，SPA 后续可接同步层。

## 运行

```powershell
# Redis（默认 6379；GoalFlow 建议用 DB=2，见 goalflow.local.json）
docker run -d --name redis-gf -p 6379:6379 redis:7-alpine

cd E:\selfwork\goalflow\server
$env:APP_ENV = 'local'
$env:CONFIG_FILE = 'config/goalflow.local.json'
go run ./cmd/api
# 监听 :8091
```

或仓库根脚本（完整表见 [`server/README.md`](../../server/README.md)）：

```powershell
.\scripts\goalflow-api-run.ps1              # 本机 go run
.\scripts\goalflow-api-build.ps1            # 编译
.\scripts\goalflow-api-docker-up.ps1        # Docker 本地 Redis+API
.\scripts\goalflow-api-stop.ps1             # 停 Docker / 本机 8091
.\scripts\goalflow-api-deploy.ps1 -Mode prod-smoke
.\scripts\goalflow-api-deploy.ps1 -Mode prod-smoke -UseChinaMirror   # docker.io 慢时用 DaoCloud + goproxy.cn
```

### Docker 构建 · 中国镜像

拉取 `golang:1.22-alpine` 极慢时（直连 docker.io）：

```powershell
.\scripts\goalflow-api-deploy.ps1 -Mode prod-smoke -UseChinaMirror
# 或持久：$env:GOALFLOW_CN_MIRROR = '1'
```

- 基础镜像：`docker.m.daocloud.io/library/*`（golang / alpine / redis）
- Go 模块：`GOPROXY=https://goproxy.cn,direct`
- Alpine apk：`mirrors.aliyun.com`

亦可本机配置 [Docker Desktop 镜像加速](https://docs.docker.com/desktop/settings/windows/)，不设 `-UseChinaMirror` 时行为与改前一致。

## 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/healthz` | 存活 |
| GET | `/readyz` | Redis ping |
| GET | `/api/v1/goalflow/state` | 拉取 workflows + meta |
| PUT | `/api/v1/goalflow/state` | 写入全量（乐观锁） |

**拥有者**（数据命名空间，须配合同步密钥）：

- 查询 `?owner=<uuid>`（推荐，减少 CORS 预检）
- 或请求头 `X-GoalFlow-Owner: <uuid>`

**prod 同步鉴权**（`app_env=prod` 必填，`config` 字段 `goalflow_sync_secret` / 环境变量 `GOALFLOW_SYNC_SECRET`，≥16 字符）：

- 请求头 `X-GoalFlow-Sync-Token: <与服务器一致>`
- `local` 联调可不配密钥（中间件放行）

**prod 跨域**（静态站与 API 不同端口/域名时）：

- 配置 `goalflow_cors_allowed_origins`（逗号分隔完整 Origin，如 `https://app.example.com`）
- 环境变量 `GOALFLOW_CORS_ALLOWED_ORIGINS`

**GET** 响应 `data`：

```json
{
  "workflows": [],
  "workflowsBak": null,
  "meta": {},
  "serverRevision": 3,
  "updatedAt": "..."
}
```

**PUT** 请求体：

```json
{
  "ifRevision": 2,
  "workflows": [],
  "meta": {}
}
```

- `ifRevision` 省略或 `-1` 表示首写强制；与服务器 `serverRevision` 不一致返回 **HTTP 409**。
- 单请求体上限 **8MiB**（与大体量目标树匹配）。

## 与前端 localStorage 对照

| 浏览器 | API 字段 |
|--------|----------|
| `goalfocus.workflows.v2` | `workflows` |
| `goalfocus.workflows.v2.bak` | `workflowsBak`（可选） |
| `goalfocus.meta.v1` | `meta` |
| `goalflow.syncOwner`（localStorage） | 请求头 `X-GoalFlow-Owner` |
| `goalflow.deviceId` | `meta.sync.deviceId`（本地编辑追踪） |

## SPA 同步（v9.07 · 默认关）

- **本地优先**：`save` / `saveMeta` 仍只写 `localStorage`；用户在 ⚙「可选后台同步」勾选后才 `debounce` PUT。
- **`meta.sync`**：`revision` = 本地编辑序（每次落盘 bump）；`serverRevision` = 上次与服务端一致的乐观锁版本（PUT `ifRevision`）；`pending` = 已落盘未确认上传。
- **409**：弹窗三选一 — 用云端覆盖本机 / 保留本机并 `ifRevision:-1` 强制覆盖云端 / 稍后。
- **联调**：`APP_ENV=local` 开 CORS；页面需 **http** 打开（`file://` 无法 fetch 本地 API）。开发约束见 [`goalflow-server-dev.md`](./goalflow-server-dev.md)。

**仍未端口**：登录 / DevAuth / worker / apitest — 见 [`goalflow-server-porting.md`](./goalflow-server-porting.md)。

## 已从知行仓去掉（本期不编译）

- **登录与会话**：`internal/identity/*`、`POST /api/v1/auth/*`（含 **DevAuth**）
- **异步与集成测试**：`cmd/worker`、`cmd/apitest`、`internal/apitest`、`scenarios/*.yaml`
- **知行业务 HTTP**：evidence / family / advice / action / catalog / retention / gm 等
- 源码真源：`E:\selfwork\wechat_fitness\server` · 移植清单 [`goalflow-server-porting.md`](./goalflow-server-porting.md) · 摘要 [`server/legacy/README.md`](../../server/legacy/README.md)