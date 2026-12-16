# 前后端联调一键测试（测试阶段）

> **范围**：本仓 SPA + Go API（`:8091`）+ Redis。  
> **「自动登录」**：当前 **无 OTP/JWT 登录**（见 [`goalflow-server-porting.md`](./goalflow-server-porting.md)）；脚本会 **跳过晨晚仪式/onboard**、写入固定 `goalflow.syncOwner`、**自动开启云同步** 并带上 `pullOnStart`，等价于测试账号态。

## 一条命令

```powershell
# 默认：Docker 本地 API（APP_ENV=local，可不带 Sync Token）+ smoke Story Pack + 日志
.\scripts\goalflow-fullstack-test.ps1

# 与 prod-smoke 一致的门闩（须 Sync Token）
.\scripts\goalflow-fullstack-test.ps1 -Api prod-smoke

# 更多填入类 UI 旅程
.\scripts\goalflow-fullstack-test.ps1 -Suite fill-enrich

# API 已手动起好，只跑前端自动化
.\scripts\goalflow-fullstack-test.ps1 -SkipApiUp -KeepApi
```

等价 Node：

```powershell
node scripts/qa/fullstack-test-run.cjs --api=local --suite=smoke
```

## 流水线做了什么

1. **后端**：若 `8091` 未就绪 → `goalflow-api-docker-up.ps1`（local）或 `goalflow-api-deploy.ps1 -Mode prod-smoke`  
2. **前端**：`story-pack-run.cjs` 起静态服 `:4173`，Playwright 执行 Story（**click / fill / 截图 / 探针**）  
3. **注入**：`GF_FULLSTACK=1` 时每个 Story 上下文自动云同步 + `gf_cloud_sync_log`  
4. **结束**：默认停掉**本次脚本启动**的 API（`-KeepApi` 保留）

## 日志在哪

目录：`artifacts/fullstack-test/<runId>/`（`LATEST_RUN_ID.txt`）

| 文件 | 内容 |
|------|------|
| `summary.json` | 本次参数、退出码、产物路径 |
| `story-pack/index.html` | UI 截图报告 |
| `story-pack/cloud-http-traffic.jsonl` | **前端**每条云同步：`spa`（`fetchGoalflowState` 请求/响应，Token 脱敏）+ `playwright`（网络层复验） |
| `api-docker.log` | **后端** `docker compose logs -f api`（JSON 访问日志，含 `goalflow/state`） |

浏览器里手动联调时也可开日志：

- 控制台 / `localStorage.setItem('gf_cloud_sync_log','1')` 后刷新  
- 或 URL 加 `?gf_cloud_log=1`

## 与纯 UI / 纯 API 测试的关系

| 场景 | 命令 |
|------|------|
| 仅 Node 逻辑门禁 | `node scripts/tests/run.cjs --with-checks` |
| 仅 UI（不启 API） | `.\scripts\goalflow-story-pack-run.ps1 -DesktopOnly -Suite smoke` |
| 仅 API 健康 | `curl.exe -sS http://127.0.0.1:8091/readyz` |
| UI 选型总表 | [`ui-automation-workflow.md`](./ui-automation-workflow.md) |