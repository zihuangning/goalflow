# GoalFlow 部署（精简栈）

## 本地 Docker

```powershell
# 仓库根
.\scripts\goalflow-api-docker-up.ps1 -Build
docker compose -f deploy/docker-compose.local.yml ps   # 在 server/ 下
.\scripts\goalflow-api-docker-down.ps1
```

- 对外：`127.0.0.1:8091`
- Redis 仅在 compose 网络内，卷 `gf_redis_data`

## prod-smoke

使用 [`config/goalflow.prod.smoke.json`](../config/goalflow.prod.smoke.json) + [`deploy/.env.goalflow.prod.smoke`](.env.goalflow.prod.smoke)（`SMS_ALLOW_NO_GATEWAY=true`）。

```powershell
.\scripts\goalflow-api-deploy.ps1 -Mode prod-smoke
curl.exe -sS http://127.0.0.1:8091/readyz
.\scripts\goalflow-api-deploy.ps1 -Mode prod-smoke -Down
```

上线前请自建 `goalflow.prod.json`（强 JWT、真实 SMS 或明确降级策略），并改 compose 中 `CONFIG_FILE` / 端口与宿主机 Nginx。

## 与知行仓 compose 的区别

| | GoalFlow | `docker-compose.prod.yml`（知行） |
|--|----------|-----------------------------------|
| API 端口 | 8091 | 8081 |
| Worker | 无 | 有 |
| 镜像 | `Dockerfile.goalflow` | 根 `Dockerfile`（api+worker） |
| 配置 | `goalflow.*.json` | `prod.json` + CSV 数据卷 |