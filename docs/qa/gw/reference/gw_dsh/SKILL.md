---
name: gw_dsh
description: Maps DeepSeek Harness (DSH) + expert-team + dsh-automation to ProjectBreak gw_plan/gw_code/gw_test/gw_review pipeline. Use when starting DSH for this repo, creating scheduled daily code review, or aligning /team gates with doc/ workflows.
---

# GW × DSH 管线（ProjectBreak 后端）

有 .gw/manifest.json 的需求域先读 ../gw_pipeline/REPORT_RULES.md 的「当前报告的统一数据契约」。当前数据按 CURRENT.md 的 ID 定位，与五页 HTML 同源生成。下文旧模板的等长、同文、章节编号和样式要求仅用于核对信息覆盖，保留现有页面设计。

**工程验收**。涉及 Game 数据、协议、并发、批量或外存时，执行前读[共享约束](../gw_pipeline/GAME_HOTPATH_CONSTRAINTS.md)。启动前核对挂载版本含 gw_review 和共享约束，按 scripts/dsh/gw-skills-by-stage.list 传递。将用户追加条件、单写范围、分槽和实际验证环境传给各阶段。区分产物生成、评审结论与业务通过。


在 Cursor 里已有 `gw_plan` / `gw_code` / `gw_test` / `gw_review`；DSH 负责**常驻编排、九阶段门控、定时无人值守**。本 skill 定义如何对齐，不替代各 gw_* 的细则。

**Codegraph**：功能交付各阶段技术摸底见 `gw_pipeline/CODEGRAPH.md`（有 `.codegraph/` 时首条 `codegraph_explore`）。DSH 会话 prompt 应要求 Agent Read 该文件；Linux 无索引时允许 Grep 并注明。

**Game 热路径约束**：少打 DB/Redis、不越界改 User → `gw_pipeline/GAME_HOTPATH_CONSTRAINTS.md`；gw_plan / gw_code / gw_review 已引用。

**Skills（Git 真源）**：`.cursor/skills/` → `/skills`。挂载自检 `gw-skills-sync.list`；**管线运行时**只读 `scripts/dsh/gw-skills-by-stage.list` 当前阶段条目。

## 环境（本机已装）

| 组件 | 版本/位置 |
|------|-----------|
| CLI | `dsh --version` → **`0.3.0-rc.4`**（`@michengai/dsh-automation@1.2.x` 需 0.3 的 `webServer` 注入） |
| expert-team 豁免 | 已执行 `dsh plugin --profile web allow-version @yangdcm/dsh-expert-team@1.8.0 --dsh-version 0.3.0-rc.4 --accept-risk` |
| Profile | `C:\Users\qiangfeng\.dsh\profiles\web` |
| 插件 | `@yangdcm/dsh-expert-team`、`@michengai/dsh-automation`、`@michengai/dsh-skills-manager` |
| 启动 | `dsh web` → 浏览器 http://127.0.0.1:3080 |
| 仓库根 | `d:\work\ProjectBreak\projectbreak_all\server\projectbreak`（`go.mod`） |
| 本地配置根 | 仓库 `.dsh/`；本机索引 `%USERPROFILE%\.dsh\projects\projectbreak\project.json` |
| 推荐启动 | `dsh web --patch "d:\work\ProjectBreak\projectbreak_all\server\projectbreak\.dsh\cordis.patch.yml"` |

若改回 `0.2.2-rc.5`：须把 automation 降到 `1.0.29`，否则会出现 `webServer without inject` 启动失败。

## 管线目录

真源：`.dsh/pipeline/registry.yaml`；产出路径：`.dsh/outputs/artifacts.yaml`；HTML 规则：`.dsh/templates/html-report.txt`（壳：`doc/_report/template.html`）。

| 管线 | 文件 | 典型触发 | 主要产出 |
|------|------|----------|----------|
| 功能交付 | `build.yaml` | 需求 | `doc/<大模块>/<小模块>/README`（管线+追溯）、同目录 `plan\|test\|review\|run\|pipeline-*.html`、`doc/_review/daily/` |
| 预研 | `preresearch.yaml` | Spike | `doc/_dsh/spike/<slug>/` |
| 协议/配置 | `protocol.yaml` | 改 proto/config | `doc/_dsh/proto/<date>-<slug>/` |
| Debug | `debug.yaml` | 联调/线上 | `doc/_dsh/debug/<slug>/` |
| 热修 | `hotfix.yaml` | 止损 | `doc/_dsh/hotfix/`（参考 `doc/mail/01_线上止损.md`） |
| 运维 | `ops.yaml` | 周定时 | `doc/_dsh/ops/weekly/`、runbooks |
| 事故 | `incident.yaml` | P0 | `doc/_dsh/incident/<INC-id>/` |

DSH 起手 prompt 见 `.dsh/manifest.json` → `prompts.*`；复合流：`registry.yaml` → `compoundFlows`。

## 主链路（需求 → 用例 → TDD 实现 → 周期审查）

```text
[需求输入]
    ├─ DSH：/team <一句话目标>  → 九阶段门控 + 工件（SPEC/设计/实现…）
    └─ Cursor：gw_plan          → doc/<大模块>/<小模块>/（README + 同目录 HTML，不写测试节）

[用例]
    └─ Cursor：gw_test          → 分册「测试用例」+ test-*.html（**不写** *_test.go）

[实现]
    └─ Cursor：gw_code          → 按用例 TDD 红绿 + 实现后自检 + 回写自动化状态

[周期]
    └─ DSH：定时任务 → gw_review → `doc/_review/daily/YYYY-MM-DD.md` + **同路径 .html**（同日再跑覆盖这一对，复查旧 bug，已修复加删除线）
```

### 与 expert-team 九阶段的衔接

| expert-team 阶段 | ProjectBreak 约定 |
|------------------|---------------------|
| clarify / research / design | 若有策划稿，优先触发 **gw_plan** 写/补 `doc/<大模块>/<小模块>/`；团队工件勿与 `doc/` 各搞一套规格 |
| spec-review（硬门） | 检查 `doc/<大模块>/<小模块>/README.md` + `requirements-source.*` 与 SPEC 边界一致 |
| implement | 先 **gw_test** 用例 doc，再 **gw_code** TDD + 自检 |
| review / test | expert-team test 阶段对照 doc 用例门禁；合入前 **gw_review** |
| deliver | 交付清单指向 `doc/` 分册 + 已合并分支说明；可选 HTML 报告见 `doc/_report/example-*.html` |

### HTML 报告基座

- 目录：**`doc/_report/`**（`report-moduleboard.css`、`template.html`、`example-plan|test|review.html`）。
- gw_plan / gw_test / gw_review / DSH 审查产出 HTML 时 **必须** 链到 **report-moduleboard.css**，禁止另起一套样式。
- 视觉：**ModuleBoard**（侧栏目录、摘要下 KPI、色头模块板）；参考 `demo-plan-17-moduleboard.html` 与 `example-plan.html`。

在 DSH 对话中可显式写：**「规格真源 doc/<大模块>/<小模块>/；用例 gw_test（无代码）；TDD 与单测 gw_code；团队 test 阶段只做用例门禁。」**

## 工作区

DSH 新会话第一条：粘贴 **`.dsh/prompts/dsh-session-bootstrap.txt`**（`manifest.json` → `prompts.bootstrap`），改「本次任务」节后发送。

1. `dsh web` 打开后，把工作区指到 **仓库根**（上表路径）。
2. 定时任务绑定同一目录；`automation` 默认不按别的会话工作区跑。
3. Cursor skills 路径（定时任务「技能」多选时可搜目录）：
   - `C:\Users\qiangfeng\.cursor\skills\gw_plan|gw_code|gw_test|gw_review|gw_dsh`
   - 仓库内：`d:\work\ProjectBreak\projectbreak_all\server\projectbreak\.cursor\skills\code-review`

技能：DSH **设置 → 技能**（Skills Manager）可扫描/启用本机目录，建议纳入 `C:\Users\qiangfeng\.cursor\skills\gw_*` 与仓库 `.cursor/skills`。

## 定时任务

| 任务 | 声明 | Prompt |
|------|------|--------|
| 每日 GW Review | `automations/daily-gw-review.yaml` | `prompts/daily-gw-review.txt` |
| 每周运维快照 | `automations/weekly-ops-health.yaml` | `prompts/weekly-ops-health.txt` |

须带仓库 patch 启动；`runTimeoutMinutes: 90`。创建后先 **立即执行** 一次，再启用计划。

## 新需求走管线（人工触发）

阶段定义见 **`.dsh/pipeline/build.yaml`**。其他管线在 **registry.yaml**。`/team` 起手：**`prompts/feature-delivery-team.txt`**；预研/事故/协议等用 manifest 中同名 `prompts` 路径。

1. **规划**：Cursor `@gw_plan` + 需求文件 → `doc/<域>/`
2. **编排（可选）**：DSH 粘贴 feature-delivery-team 模板并填目标
3. **用例 / 实现 / 审查**：`@gw_test` → `@gw_code` → `@gw_review`（同 `build.yaml`）

## Linux 服务器（CentOS 7 / 旧 glibc）

本机 **无法** 直接跑 Node 24+（glibc 2.17）。在 **192.168.18.222** 等机器用 **Docker**（`node:24-bookworm` + `dsh@0.3.0-rc.4`）：

| 项 | 路径 |
|----|------|
| 一键 | `bash server/projectbreak/scripts/dsh/setup-linux.sh`（Git 根 `projectbreak_all`） |
| Compose | `server/projectbreak/.dsh/docker/compose.yml` |
| 工作区 | `/home/qiangfeng/projectbreak/server/projectbreak` |
| Daily 声明 | `.dsh/automations/daily-gw-review.linux.yaml` |
| Daily Prompt | `.dsh/prompts/daily-gw-review.linux.txt` |
| Skills | Git `server/projectbreak/.cursor/skills` → compose `SKILLS_DIR` 挂载 `/skills`（闭包 `scripts/dsh/gw-skills-sync.list`） |
| Profile 自动 seed | 容器 entrypoint 跑 `scripts/dsh/seed-linux-profile.mjs`（工作区、Daily 任务、`/skills` 扫描）；`DSH_SEED_LINUX_FORCE=1` 强制重写 |
| 密钥 | `.dsh/docker/.env` 内 `DEEPSEEK_API_KEY`（勿提交） |

远程访问 UI：`ssh -L 3080:127.0.0.1:3080 qiangfeng@192.168.18.222` → http://127.0.0.1:3080

## 运维注意

- DSH **需常驻**（或计划任务启动 `dsh web`）定时才会触发；宕机错过执行有 `misfireGraceMinutes`（默认 15 分钟）。
- 全局 npm 安装若拦截 postinstall：`npm config set allow-scripts=@deepseek-ai/dsh-subprocess-local,koffi,node-pty,protobufjs --location=user` 后重装 `dsh`。
- 插件升级：`dsh plugin --profile web add @<pkg>@latest`，重启 `dsh web` 并浏览器硬刷新。

## 故障

| 现象 | 处理 |
|------|------|
| expert-team 与 dsh 版本不兼容 | 固定 `dsh@0.2.2-rc.5` 或 `dsh plugin allow-version … --accept-risk` |
| automation 安装校验 ENOENT | 重装全局 `npm i -g @deepseek-ai/dsh@0.2.2-rc.5`，再 `dsh plugin add` |
| 点「立即执行」没新报告 | 打开定时任务 **执行记录/运行列表**（`run_*`）；看 `status`/`error.code`/`summary`，不是只看任务开关。`dsh web` 未常驻则计划与手动都不会跑。 |
| `ACCOUNT_QUOTA` / Insufficient Balance | 任务若用 **deepseek-account**（Web 里「DeepSeek 账号」）扣的是 **Harness 登录账号余额**，与你在 Models 里配的 **DEEPSEEK_API_KEY** 不是同一路。定时任务改 **提供方 = API 线路**（常见 `deepseek-official` + `deepseek-chat`/`deepseek-reasoner`），或给账号线路充值。 |
| **Forge 变更请求与工作树**（`dsh-experimental-forge-bundle`）认错仓库 / 盯 gitlab.com | ① 工作区必须是 **projectbreak**（`…\server\projectbreak`），勿用 `default-workspace`（否则 `git` 根错乱）。② `@deepseek-ai/dsh-forge-gitlab` 默认只服务 **gitlab.com**，须在 `.dsh/cordis.patch.yml` 的 `forge-gitlab.config.hosts` 加入 **pbreak-gitlab.sunborngame.com**（已配则检查是否用 `--patch` 启动）。③ 宿主安装 **glab** 并 `glab auth login --hostname pbreak-gitlab.sunborngame.com`；未登录时无法按 `origin`（`sharpstudio/projectbreak`）拉 MR。④ `origin` 真源见 `.dsh/manifest.json` 的 `gitRoot` / `gitRemote`。 |
| Git 起不来 `SetNamedSecurityInfoW Win32 5` | DSH 沙箱写 ACL 被拒。任务权限改 **danger-full-access**（非 workspace-write）。当前工作区已是 Windows 本机目录。 |
| succeeded 但只有 BLOCKED 报告 | Agent 没跑成 git，按 `gw_review` 红线 **不得** 派 Bugbot/Go/Standards；修权限后重跑「立即执行」。 |
| Cursor 替补审查未派 Bugbot | 救急人工汇总（如 `2026-12-24-2`）不等于 `gw_review` 全流程；要三线并行请在 Cursor 说 **全量 gw_review** 或在 DSH 修环境后重跑。 |
| headless `MISSING_CREDENTIAL` | Web → Models 配置 `DEEPSEEK_API_KEY`，或环境变量导出后再跑。 |