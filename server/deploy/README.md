# 知行 Go 后端 · 生产部署（阿里云 ECS 范例）

> **上线手册**：[docs/deployment/cn-android-launch-playbook.md](../../docs/deployment/cn-android-launch-playbook.md) §5–7  
> **缺口清单**：[docs/deployment/cn-android-launch-gap.md](../../docs/deployment/cn-android-launch-gap.md)

单机 **Docker Compose**：Redis + API + Worker。HTTPS 由宿主机 **Nginx** 终结，API 只监听 `127.0.0.1:8081`。

## CentOS 8+ / Rocky / Alma 一键冒烟（bootstrap）

**完整步骤（git、私有仓库、密钥/密码、三条路径）**：[centos8-bootstrap-guide.md](./centos8-bootstrap-guide.md)

在**空机或仅有 git 的 RHEL 系**主机上安装 Docker、可选 clone、再起栈：

```bash
# 已在仓库 server/ 目录（推荐联调）
chmod +x deploy/bootstrap-centos8.sh
sudo ./deploy/bootstrap-centos8.sh --skip-clone --mode local          # Redis+API+Worker，APP_ENV=local
sudo ./deploy/bootstrap-centos8.sh --skip-clone --mode prod-smoke     # prod compose + deploy/.env.prod.smoke

# 新机器：clone 后 local
sudo ./deploy/bootstrap-centos8.sh \
  --repo-url 'https://YOUR_GIT_HOST/YOU/wechat_fitness.git' \
  --clone-dir /opt/wechat_fitness \
  --mode local
```

`prod-smoke` 会设置 `SMS_PROVIDER=noop` 与 `SMS_ALLOW_NO_GATEWAY=true`（见 `deploy/.env.prod.smoke`），**勿对真实用户开放**。验收：`curl -sS http://127.0.0.1:8081/healthz`。

可选：`--skip-docker-install`（已装好 Docker 时）、`--branch`、`ZHIXING_CLONE_DIR` 环境变量。

## 前置

- ECS 已安装 Docker Engine + Compose plugin（见 playbook §5.3）
- ICP 备案完成（若需大陆 HTTPS 与商店 URL）
- 已在 **`config/prod.json`** 填写正式密钥（个人仓库可提交），或可选 `deploy/.env.prod` 覆盖

## 首次部署

```bash
cd /path/to/wechat_fitness/server
# 编辑 config/prod.json — jwt_secret、admin_secret、SMS、阿里云 AK 等

chmod +x deploy/deploy.sh
./deploy/deploy.sh
```

## 手动命令

```bash
cd server
docker compose -f deploy/docker-compose.prod.yml up -d --build
curl -sS http://127.0.0.1:8081/healthz
```

**Windows 本机 prod 栈**（跳过容器内 golang 镜像，交叉编译后 Docker 跑 API+Worker+Redis）：

```powershell
.\scripts\server-prod-docker-up.ps1
curl.exe -sS http://127.0.0.1:8081/healthz
```

拉取 `golang` 镜像失败时的 fallback：`.\scripts\server-prod-local-smoke.ps1`（脚本已自动注入 `SMS_PROVIDER=noop` + `SMS_ALLOW_NO_GATEWAY=true` 过 SMS 门闩，healthz 会报 `sms: degraded`）。

## prod SMS 硬门闩

`APP_ENV=prod` 时后端**拒绝启动**，除非满足其一：

1. `sms_provider=aliyun`（或 tencent）且 `sms_sign_name` / `sms_template_code` / `aliyun_access_key_id` / `aliyun_access_key_secret` 全部非空；
2. 显式降级：`SMS_ALLOW_NO_GATEWAY=true`（仅限受控 smoke；compose 可通过 `deploy/.env.prod` 覆盖，无需改 `prod.json`）。

`/healthz` 的 `checks.sms` 报告 `ready` / `degraded`。降级栈**禁止**对外引流真实用户（OTP 无法送达）。

## Nginx + TLS

1. 复制 [nginx/zhixing.conf.example](./nginx/zhixing.conf.example) 到 `/etc/nginx/sites-available/zhixing`  
2. 替换 `YOUR_DOMAIN`  
3. 合规静态页：`rsync` 仓库 `docs/web/minimal-compliance/` → `/var/www/zhixing/`  
4. `certbot --nginx` 或阿里云证书  

## 升级 / 回滚

**升级**（同目录 git pull 后）：

```bash
./deploy/deploy.sh
```

**回滚**：检出上一 git tag/commit 后重新 `./deploy/deploy.sh`；Redis 卷 `ea_redis` 保留用户数据。

## 数据持久化与备份

- **相册照片**：命名卷 `ea_data` 挂载到 `/app/data/uploads`（只挂 uploads 子目录——整挂 `/app/data` 会遮蔽镜像内 CSV）。重建镜像不丢照片。
- **Redis**：`ea_redis` 卷 + AOF（`appendonly yes`）保证容器级存活；**每日快照备份**用 [`redis-backup.sh`](./redis-backup.sh)（BGSAVE → `docker cp` 导出 → 校验 RDB 头 → 保留 14 天）：

  ```bash
  chmod +x deploy/redis-backup.sh
  # crontab -e（宿主机，需 docker 权限）：每天 03:20
  20 3 * * * cd /path/to/wechat_fitness/server && ./deploy/redis-backup.sh >> /var/log/zhixing-redis-backup.log 2>&1
  ```

  备份目录默认 `server/backups/redis/`（已 gitignore）；可用 `REDIS_BACKUP_DIR` / `REDIS_BACKUP_RETENTION_DAYS` 调整。
- **容器日志**：compose 已配 json-file 轮转（单文件 10 MB × 5）。注意：轮转只防磁盘打满；PIPL 要求的**日志留存 ≥6 个月**需另行采集到持久存储（journald / Loki / SLS）。
- **Nginx 上传体积**：相册上传路由 `client_max_body_size 10m`（与 Go 端 8 MiB 单照片限制对齐），见 [nginx/zhixing.conf.example](./nginx/zhixing.conf.example)。

## 安全说明

- 密钥可在 `config/prod.json` 或 `deploy/.env.prod` 中维护（个人项目可一并提交）  
- 安全组勿开放 6379、8081 到公网  
- prod 必须 `DEV_AUTH_ENABLED=false`  

## Windows 开发机推送

```powershell
.\scripts\deploy-zhixing-prod.ps1 -SshHost <ECS_IP> -SshUser ubuntu
```

## 后续扩容（非首版）

- Redis → 阿里云 Redis 版：改 `.env.prod` 中 `REDIS_ADDR` / 密码，compose 去掉 `redis` 服务  
- 多 API 实例 → SLB + 无状态 API（当前已无本地 session）  
