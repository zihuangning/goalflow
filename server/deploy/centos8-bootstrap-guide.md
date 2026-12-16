# CentOS 8+ 后端从零到冒烟 · 完整流程

> **脚本入口**：[`bootstrap-centos8.sh`](./bootstrap-centos8.sh)  
> **生产范例（ECS + Nginx）**：[`README.md`](./README.md) · [国内上线手册](../../docs/deployment/cn-android-launch-playbook.md) §5–7  
> **Windows 本机**：[`scripts/server-prod-local-smoke.ps1`](../../scripts/server-prod-local-smoke.ps1)

本文档面向 **Rocky / Alma / CentOS Stream 8+、RHEL 系、阿里云 Alibaba Cloud Linux 3** 等使用 `dnf` 的主机，从**空机**到 **Go 后端 Docker 栈可访问 `/healthz`**，包含 **git 安装、私有仓库认证、密钥/密码配置**。

---

## 1. 你要走哪条路？

| 路径 | 何时用 | Compose | 密钥 |
|------|--------|---------|------|
| **A. local 联调** | App 指真机/模拟器连 Linux API；要 `/auth/dev`、种子数据 | 根目录 `docker-compose.yml` | 用镜像内 `config/local.json`，**一般不必改** |
| **B. prod-smoke** | 验证与线上一致的 Redis+API+Worker 编排；**无真实短信** | `deploy/docker-compose.prod.yml` + [`deploy/.env.prod.smoke`](./.env.prod.smoke) | 跳过 SMS 门闩；**禁止对真实用户开放** |
| **C. 真·生产** | 备案域名、HTTPS、短信 OTP | `deploy/docker-compose.prod.yml` + [`deploy/deploy.sh`](./deploy.sh) | 必须配置 `config/prod.json` 和/或 `deploy/.env.prod` |

下面 **§2–§7** 对三条路径共用；**§8** 分路径验收；**§9** 专讲密钥与密码。

---

## 2. 主机与网络（首次买机时）

1. **规格**：建议 ≥ 2C4G，系统盘 ≥ 40GB（首次 `docker compose build` 会拉 `golang` 镜像并编译）。
2. **系统**：推荐 **Alibaba Cloud Linux 3** 或 **Rocky Linux 9**；CentOS 7 已 EOL，**不支持**本 bootstrap。
3. **安全组 / 防火墙**（与上线手册一致）：
   - 入站 **22**：仅办公/家庭公网 IP。
   - 入站 **80、443**：若后续挂 Nginx 再开。
   - **不要**对公网开放 **6379、8081**（API 在 prod compose 里也只绑 `127.0.0.1:8081`）。
4. SSH 登录后创建运维用户（可选，推荐）：

```bash
sudo useradd -m deploy
sudo passwd deploy          # 为 deploy 设置登录密码（仅 SSH 密码登录时需要）
sudo usermod -aG wheel deploy   # CentOS/RHEL 常用 sudo 组
```

---

## 3. 安装 Git 与克隆仓库

bootstrap 脚本会在装 Docker 时 **顺带 `dnf install git curl`**。若你希望 **先单独装 git** 再手动 clone：

```bash
sudo dnf -y install git curl
git --version
```

### 3.1 公开仓库（HTTPS）

```bash
sudo mkdir -p /opt
cd /opt
sudo git clone --depth 1 --branch main 'https://gitee.com/YOUR_USER/wechat_fitness.git'
sudo chown -R "$USER:$USER" /opt/wechat_fitness   # 若用非 root 用户维护
cd /opt/wechat_fitness/server
```

### 3.2 私有仓库 · SSH（Gitee / GitHub 推荐）

在**你本机或该 Linux 服务器**上生成密钥（不要与生产 JWT 混用）：

```bash
ssh-keygen -t ed25519 -C "deploy@zhixing" -f ~/.ssh/id_ed25519_gitee -N ""
cat ~/.ssh/id_ed25519_gitee.pub
```

- **Gitee**：仓库 → 管理 → 部署公钥 或 个人 SSH 公钥 → 粘贴 `.pub` 内容。  
- **GitHub**：Settings → SSH and GPG keys → New SSH key。

配置 `~/.ssh/config`（示例）：

```sshconfig
Host gitee.com
  HostName gitee.com
  User git
  IdentityFile ~/.ssh/id_ed25519_gitee
  IdentitiesOnly yes
```

克隆：

```bash
git clone --depth 1 --branch main git@gitee.com:YOUR_USER/wechat_fitness.git /opt/wechat_fitness
```

### 3.3 私有仓库 · HTTPS + 令牌

Gitee：**设置 → 私人令牌** 生成 PAT。克隆时：

```bash
git clone --depth 1 --branch main \
  'https://oauth2:YOUR_GITEE_TOKEN@gitee.com/YOUR_USER/wechat_fitness.git' \
  /opt/wechat_fitness
```

勿把带令牌的 URL 写入 shell 历史长期保留；克隆完成后可改用 SSH。

---

## 4. 一键 bootstrap（装 Docker + 可选 clone + 起栈）

```bash
cd /opt/wechat_fitness/server    # 已 clone 时
chmod +x deploy/bootstrap-centos8.sh
```

### 4.1 已在仓库内（跳过 clone）

```bash
# A. local 联调
sudo ./deploy/bootstrap-centos8.sh --skip-clone --mode local

# B. prod 编排冒烟（无真实短信）
sudo ./deploy/bootstrap-centos8.sh --skip-clone --mode prod-smoke
```

### 4.2 空机由脚本 clone + 安装

```bash
sudo ./deploy/bootstrap-centos8.sh \
  --repo-url 'git@gitee.com:YOUR_USER/wechat_fitness.git' \
  --clone-dir /opt/wechat_fitness \
  --branch main \
  --mode local
```

环境变量可选：`ZHIXING_CLONE_DIR`、`ZHIXING_BRANCH`。

### 4.3 已装好 Docker 时

```bash
./deploy/bootstrap-centos8.sh --skip-clone --skip-docker-install --mode local
```

若报 `permission denied`，用 `sudo` 执行，或确保当前用户在 **docker** 组（脚本在带 `sudo` 运行时会尝试 `usermod -aG docker $SUDO_USER`，**需重新登录**后生效）。

### 4.4 脚本实际做了什么？

1. `dnf` 安装 **docker-ce**、**docker-compose-plugin**、**git**、**curl**（可用 `--skip-docker-install` 跳过 Docker 段）。  
2. `systemctl enable --now docker`。  
3. 可选 `git clone` / `pull` 到 `--clone-dir`。  
4. `docker compose up -d --build`（local 或 prod+smoke）。  
5. 最多 60s 轮询 `http://127.0.0.1:8081/healthz`。

---

## 5. 手动起栈（不用 bootstrap 时）

与脚本等价，便于排错：

**local**

```bash
cd /opt/wechat_fitness/server
docker compose up -d --build
curl -sS http://127.0.0.1:8081/healthz
```

**prod-smoke**

```bash
cd /opt/wechat_fitness/server
docker compose -f deploy/docker-compose.prod.yml \
  --env-file deploy/.env.prod.smoke \
  up -d --build
curl -sS http://127.0.0.1:8081/healthz
```

**真·生产**

```bash
cd /opt/wechat_fitness/server
# 先完成 §9 密钥配置
chmod +x deploy/deploy.sh
./deploy/deploy.sh
```

---

## 6. 常用运维命令

```bash
cd /opt/wechat_fitness/server

# 查看状态
docker compose ps
docker compose -f deploy/docker-compose.prod.yml ps

# 日志
docker compose logs -f api --tail=100

# 停止 local 栈
docker compose down

# 停止 prod 栈
docker compose -f deploy/docker-compose.prod.yml down
```

---

## 7. App 联调（local 路径）

1. 模拟器/真机需能访问服务器 IP（安全组可**临时**为调试开放 **8081**，仅限你的 IP；正式环境应走 Nginx 443）。  
2. Flutter 启动示例：

```bash
cd apps/zhixing_flutter
flutter run --dart-define=BACKEND_MODE=go \
  --dart-define=GO_API_BASE=http://YOUR_SERVER_IP:8081
```

3. local 栈启用 **`dev_auth_enabled`**，可使用开发登录；数据来自 `seed_on_start`（见 `config/local.json`）。

prod-smoke / 真生产：**无** `/auth/dev`；需真实短信或受控测试账号策略。

---

## 8. 验收清单

| 检查项 | 命令 / 期望 |
|--------|-------------|
| Docker | `docker compose version` |
| 健康检查 | `curl -sS http://127.0.0.1:8081/healthz` 含 `"status":"ok"` |
| prod-smoke SMS | 响应里 `checks.sms` 为 `degraded`（预期） |
| 真生产 SMS | `checks.sms` 为 `ready`（阿里云短信配齐后） |
| Worker | `docker compose … ps` 中 **worker** 为 running |
| 端口 | `ss -ltnp \| grep 8081` — prod compose 为 **127.0.0.1:8081** |

---

## 9. 密钥、密码与配置文件

配置真源：**`server/config/{local,prod}.json`** + 环境变量覆盖（见 `server/internal/platform/config/config.go`）。  
优先级：**环境变量 > JSON 文件**。

### 9.1 生成强随机密钥（真·生产必做）

在服务器或本机执行，**不要**使用仓库默认值上公网：

```bash
# JWT（≥32 字符；prod 拒绝 dev-change-me 等弱值）
openssl rand -base64 48

# Admin（开启 evidence_sync 时 prod 要求 ≥32 字符）
openssl rand -base64 48
```

将输出写入 `config/prod.json` 的 `jwt_secret`、`admin_secret`，或通过 `deploy/.env.prod` 注入（推荐敏感项只放 env 文件、JSON 留空字符串）。

### 9.2 `deploy/.env.prod`（可选覆盖）

```bash
cd /opt/wechat_fitness/server
cp deploy/.env.prod.example deploy/.env.prod
chmod 600 deploy/.env.prod
```

示例（按行取消注释并填写）：

```bash
APP_ENV=prod
JWT_SECRET='粘贴 openssl 输出'
ADMIN_SECRET='粘贴 openssl 输出'
ALIYUN_ACCESS_KEY_ID=''
ALIYUN_ACCESS_KEY_SECRET=''
SMS_SIGN_NAME='你的短信签名'
SMS_TEMPLATE_CODE='SMS_xxxxxx'
# REDIS_PASSWORD=           # 使用云 Redis 时
```

`deploy.sh` 与 `docker compose` 在存在 `deploy/.env.prod` 时会自动 `--env-file`。

### 9.3 `config/prod.json` 关键字段

| 字段 | 说明 |
|------|------|
| `dev_auth_enabled` | 生产 **必须为 `false`** |
| `jwt_secret` / `jwt_issuer` / `jwt_audience` | 会话签发；`jwt_access_ttl_minutes` ≤ 1440 |
| `admin_secret` | 证据同步等管理接口；`evidence_sync_enabled: true` 时必填且够长 |
| `sms_provider` | 生产常用 `aliyun` |
| `sms_sign_name` / `sms_template_code` | 阿里云控制台短信签名与模板 CODE |
| `aliyun_access_key_id` / `aliyun_access_key_secret` | 短信用 RAM 密钥（**勿提交到公开仓库**） |
| `redis_password` | 默认 compose 内 Redis 无密码；迁云 Redis 时填写 |

### 9.4 生产 SMS 门闩（三种合法组合）

1. **真实短信（上线）**  
   - `sms_provider=aliyun`（或 tencent）且签名、模板、AK 全填。  
   - **不要**设置 `SMS_ALLOW_NO_GATEWAY=true`。

2. **受控冒烟（仅内网/本机）**  
   - 使用 [`deploy/.env.prod.smoke`](./.env.prod.smoke)：`SMS_PROVIDER=noop`、`SMS_ALLOW_NO_GATEWAY=true`。  
   - `/healthz` 中 `sms: degraded`；**不得**对真实用户引流。

3. **通过 env 临时覆盖**（不改 JSON）  
   - 在 `deploy/.env.prod` 中写 `SMS_ALLOW_NO_GATEWAY=true`（同样仅 smoke）。

### 9.5 Redis 密码（可选）

默认 **compose 内 Redis 无密码**，`redis_addr` 为 `redis:6379`。若改为阿里云 Redis：

1. 在安全组/白名单中放行 ECS → Redis。  
2. 设置 `redis_addr`、`redis_password`（JSON 或 `REDIS_PASSWORD` env）。  
3. 修改 compose：去掉内置 `redis` 服务，仅 API/Worker 连外网 Redis。

### 9.6 安全习惯

- `chmod 600 deploy/.env.prod`；私人仓库若提交 `prod.json`，确认无公开 remote。  
- 轮换 JWT 会使旧 App token 全部失效，需重新登录。  
- **个人登录密码**（§2 `passwd`）与 **JWT/admin/SMS/Redis** 是不同凭据，勿混用。

---

## 10. 真·生产后续步骤（bootstrap 之后）

bootstrap **不包含** HTTPS 与域名，上线需继续：

1. 按 §9 配齐密钥与短信，执行 `./deploy/deploy.sh`。  
2. 安装 Nginx、证书：见 [playbook §7](../../docs/deployment/cn-android-launch-playbook.md)。  
3. 复制 [`nginx/zhixing.conf.example`](./nginx/zhixing.conf.example)，反代 `127.0.0.1:8081`。  
4. 合规静态页 `docs/web/minimal-compliance/` → `/var/www/zhixing/`。  
5. Redis 备份 cron：[`redis-backup.sh`](./redis-backup.sh)。

远程 Windows 推送 env 并部署：[`scripts/deploy-zhixing-prod.ps1`](../../scripts/deploy-zhixing-prod.ps1)。

---

## 11. 故障排查

| 现象 | 可能原因 | 处理 |
|------|----------|------|
| `docker compose` 找不到 | 未装 compose 插件 | 重跑 bootstrap 或 `dnf install docker-compose-plugin` |
| build 超时 / 拉镜像失败 | 网络或镜像源 | 配置 Docker 镜像加速；检查磁盘 |
| API 容器反复退出 | prod SMS 门闩 | smoke 用 `.env.prod.smoke`；真生产补全短信或显式允许 smoke |
| `weak JWT_SECRET` | prod.json 仍为 dev 默认 | §9.1 生成并写入 |
| `permission denied` docker | 用户不在 docker 组 | `sudo` 执行或重新登录 |
| healthz 连不上 | 仅绑定 127.0.0.1 | 在**服务器本机** curl；外网需 Nginx 或临时改端口映射（不推荐生产） |
| git clone 失败 | SSH 密钥 / 令牌 | §3.2 / §3.3 |

查看 API 日志：

```bash
docker compose logs api --tail=80
# prod
docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env.prod.smoke logs api --tail=80
```

---

## 12. 流程总览（复制对照）

```text
[空机 CentOS 8+]
    → SSH / 安全组
    → （可选）创建 deploy 用户 + passwd
    → 安装 git & 配置 Gitee SSH（§3）
    → chmod +x server/deploy/bootstrap-centos8.sh
    → --mode local 或 prod-smoke（§4）
    → curl /healthz（§8）
    → （local）App BACKEND_MODE=go + GO_API_BASE
    → （真生产）§9 密钥 + deploy.sh + Nginx（§10）
```

---

## 相关文件索引

| 文件 | 作用 |
|------|------|
| [`bootstrap-centos8.sh`](./bootstrap-centos8.sh) | 装 Docker + clone + compose |
| [`deploy.sh`](./deploy.sh) | 生产 build/up + healthz |
| [`.env.prod.smoke`](./.env.prod.smoke) | prod 冒烟 SMS 降级 |
| [`.env.prod.example`](./.env.prod.example) | 生产 env 模板 |
| [`docker-compose.yml`](../docker-compose.yml) | local 三件套 |
| [`docker-compose.prod.yml`](./docker-compose.prod.yml) | 生产三件套 |
| [`config/local.json`](../config/local.json) | local 默认配置 |
| [`config/prod.json`](../config/prod.json) | prod 默认配置 |