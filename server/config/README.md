# Go 服务配置（local / prod）

| 文件 | 用途 |
|------|------|
| `local.json` | 本地联调（`dev_auth`、较长 JWT、`household_seed_mode=demo`） |
| `prod.json` | 生产非敏感默认 + **可在此直接填写正式密钥并提交**（个人仓库） |

## 加载顺序

1. `CONFIG_FILE` 显式指定路径  
2. 否则按 **`APP_ENV`**：`prod` → `config/prod.json`，其它 → `config/local.json`  
3. **环境变量**覆盖 JSON 同名字段（便于 CI/容器临时注入，可选）

## 密钥放哪（个人项目）

本仓库为**个人实现、无第三方协作**，正式 `jwt_secret`、`admin_secret`、阿里云 AK/SK、短信签名等可以：

- **直接写入** `config/prod.json`（或 `local.json`）并 **git 提交**，或  
- 仍用 `server/.env` / `server/deploy/.env.prod`（与 JSON 二选一或混用，env 优先）

`.env.prod` 不再强制 gitignore；若将来开源或加协作者，再改回「仅 env、不提交密钥」。

## prod 校验提醒

`APP_ENV=prod` 时进程仍校验：强 `JWT_SECRET`、关闭 `DEV_AUTH`、`jwt_access_ttl_minutes` ≤ 1440 等（见 `config.ValidateRuntime`）。填完 `prod.json` 后本地可：

```bash
APP_ENV=prod JWT_SECRET=... go run ./cmd/api
# 或仅在 prod.json 里写好 jwt_secret 后 APP_ENV=prod go run ./cmd/api
```
