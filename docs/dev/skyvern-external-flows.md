# Skyvern：外站填表 / 下单 / 取数（可选第 6 层）

GoalFlow 主路径仍是 **本机静态服 + Playwright**（见 [`playwright-mcp-explore.md`](./playwright-mcp-explore.md)）。当你要对 **别人的网站** 用自然语言跑流程——登录、填表、下单、爬列表——且需要 **可视化管理、工作流编排、执行记录与录像** 时，优先 **Skyvern**（比纯 MCP 对话更适合长期运维的外站自动化）。

| 场景 | 推荐 |
|------|------|
| 本仓 `index.html` / 双视口 / Story Pack | Playwright + `scripts/qa/stories/` |
| 对话内临时点填截图 | Cursor Playwright MCP |
| **外站一次说完就跑**（「去某某站填表并下载发票」） | Skyvern **Task** |
| **外站多步可复跑**（登录 → 列表 → 导出） | Skyvern **Workflow** + UI |
| 要审计录像 / HAR / 逐步失败原因 | Skyvern 控制台（Compose / Cloud） |

官方文档：[Quickstart](https://www.skyvern.com/docs/developers/getting-started/quickstart) · [Self-host](https://www.skyvern.com/docs/developers/selfhosted/overview) · [CLI](https://www.skyvern.com/docs/reference/cli)

## 1. 安装（三选一）

### A. Skyvern Cloud（最快试跑）

1. 打开 [app.skyvern.com](https://app.skyvern.com)，Settings → API keys。
2. 本机 shell（**勿写入仓库**）：
   ```powershell
   $env:SKYVERN_API_KEY = '你的 key'
   $env:SKYVERN_BASE_URL = 'https://api.skyvern.com'
   ```

### B. Docker Compose（本机 UI + API + 录像，最全）

需 Docker Desktop。在 **任意目录**（不必放进 goalflow 仓库）：

```powershell
git clone https://github.com/Skyvern-AI/skyvern.git
cd skyvern
cp .env.example .env
cp skyvern-frontend/.env.example skyvern-frontend/.env
# .env：配置 LLM 提供商与 LLM_KEY（见仓库 .env.example）
# skyvern-frontend/.env：VITE_SKYVERN_API_KEY= 留空，由服务端生成
docker compose up -d
```

- UI：`http://localhost:8080`
- API：`http://localhost:8000`
- API Key：`skyvern/.skyvern/credentials.toml` 里的 `cred` 值

```powershell
$env:SKYVERN_BASE_URL = 'http://localhost:8000'
$env:SKYVERN_API_KEY = 'cred_xxx'
```

### C. pip 本地 API（无 Web UI，适合脚本 / MCP）

Python 3.11–3.14：

```powershell
pip install "skyvern[server]"
skyvern quickstart --install-type server
skyvern run server   # http://localhost:8000
```

要 **Web UI** 请用 B，不要用 C。

### 一键引导（本仓）

```powershell
.\scripts\goalflow-skyvern-setup.ps1 -Cloud    # 只打印 Cloud 步骤 + 验连
.\scripts\goalflow-skyvern-setup.ps1 -Docker   # 检查 docker，提示 clone 命令
.\scripts\goalflow-skyvern-setup.ps1 -Pip      # 检查 python + pip 提示
```

## 2. 本仓冒烟（验证 Key + API）

```powershell
# 已设置 SKYVERN_API_KEY、SKYVERN_BASE_URL
node scripts/qa/skyvern/smoke-api.cjs
```

用官方示例站 Hacker News：**一句话取数**（不碰 GoalFlow 页面）。成功应打印 `completed` 与 `title`/`points` 字段。

可选更慢的环境探测（连 UI 8080）：

```powershell
node scripts/qa/skyvern/smoke-api.cjs --probe-ui
```

失败时：查 `SKYVERN_BASE_URL` 是否显式设置（CLI 要求有 Key 时不能静默落到生产 URL）、防火墙、Docker `docker compose ps` 是否 `healthy`。

## 3. 对话里一句话丢给 Agent

**外站（Skyvern）**

> 用 Skyvern 打开 `https://example.com/checkout`，按提示填收货信息并点到确认页（不要真支付）；把每步截图链接和最终 URL 返回。

**本仓 SPA（Playwright）**

> 用 Playwright MCP 打开 `http://127.0.0.1:4173/index.html?v=8.98#/today`，snapshot 后跑 Story smoke。

Agent 应：**外站 →** `node scripts/qa/skyvern/smoke-api.cjs` 或 Skyvern SDK/CLI；**本仓 →** `serve-once` + MCP / Story Pack。

### Cursor MCP（可选）

Skyvern 支持 `skyvern quickstart` 写入 MCP 配置（见官方 self-host 文档）。与本仓 **Playwright MCP 并存**：Playwright 管 goalflow 静态页，Skyvern 管外站 agent 任务。

## 4. 工作流样例（导入 UI 或 CLI）

仓库内示例：`scripts/qa/skyvern/workflows/demo-hn-top-post.json`（与 smoke 同目标，便于在 UI 里改 prompt / schema）。

CLI（已装 `skyvern` 且配置 Key）：

```bash
skyvern workflow create --definition @scripts/qa/skyvern/workflows/demo-hn-top-post.json
skyvern workflow run --id wpid_xxx --wait --timeout 600
```

## 5. 与 QA 流水线关系

- **默认门禁不包含 Skyvern**（需 LLM Key、外网、Docker）。
- 发版前仍跑：`node scripts/tests/run.cjs --with-checks` · 可选 `goalflow-qa-run.ps1 -E2e`。
- 外站回归：人工或 CI 单独 job 设置 `SKYVERN_*` 后跑 `smoke-api.cjs`。
- 结构守卫：`node scripts/checks/verify-v900.cjs`（仅确认文档与脚本在仓内，不连网）。

## 6. 安全

- **禁止**把 `SKYVERN_API_KEY`、LLM Key 写入仓库、`openmemory`、Story JSON。
- 外站任务避开真支付、生产写操作；用测试账号 + 明确 `max_steps` / 超时。
- 自托管暴露公网必须反向代理 + 鉴权（官方 self-host 说明）。