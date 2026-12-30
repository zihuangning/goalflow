# GoalFlow Agent Guide

**目标流（GoalFlow）** — 纯前端单页应用：年度目标树 → 桑基精力图 → 算法选出「当下最重要」→ 今日执行闭环。数据仅存浏览器 `localStorage`，无账号、无云端、无构建。

> **栈边界**：`index.html` + `assets/css/**` + `assets/js/{gf-tokens,gf-demos,gf-scheduler,gf-workflow,gf-model,gf-ui,app}.js`（顺序见 `scripts/app-scripts.cjs`）。禁止引入 React/Vue/打包器作为主路径。文档冲突时以 **本文件 + `docs/preflight/goalflow.md` + `.cursor/rules/00-project-core.mdc`** 为准。

本项目的 Baseline 目标是 **Baseline Widely available**（`.mwgrc`）。Modern Web Guidance 只在设计系统和现成 `gf-` 壳之后，用作无障碍、表单、性能、安全、隐私和 HTML/CSS 平台行为的参考。

## 快速入口

| 文档 | 用途 |
|------|------|
| [`docs/spec/README.md`](docs/spec/README.md) | **当前**需求 / 模块 / 用户流程 / 用例对照 |
| [`docs/preflight/goalflow.md`](docs/preflight/goalflow.md) | 产品边界、不做清单、发版门禁 |
| [`docs/preflight/six-stage-workflow.md`](docs/preflight/six-stage-workflow.md) | 从想法到发布的六阶段 |
| [`docs/dev/agent-scenario-workflows.md`](docs/dev/agent-scenario-workflows.md) | 新功能 / Bug / 测试 / UI 场景流程 |
| [`docs/dev/project-skills-guide.md`](docs/dev/project-skills-guide.md) | Skill 索引与闭环出口 |
| [`docs/dev/skills-catalog.md`](docs/dev/skills-catalog.md) | 本机全部 skill 的中文用途 + 家族嵌套关系（查表用） |
| [`docs/TESTING.md`](docs/TESTING.md) | 四层测试体系 |
| [`docs/dev/agent-test-guardrails.md`](docs/dev/agent-test-guardrails.md) | **Agent 测试三件套**（删测/门禁/CODEOWNERS/评审一问） |
| [`docs/dev/qa-pipeline.md`](docs/dev/qa-pipeline.md) | 发版 QA 一键 + 矩阵对账（自 wechat_fitness 迁移） |
| [`docs/dev/goalflow-api.md`](docs/dev/goalflow-api.md) | 可选 Go API（Redis 同步，自 wechat_fitness 平台层拷贝） |
| [`docs/dev/goalflow-server-porting.md`](docs/dev/goalflow-server-porting.md) | 登录/DevAuth/worker/apitest **未端口**；按需从 wechat 拷 identity + 裁剪路由 |
| [`docs/TEST-CASES.md`](docs/TEST-CASES.md) | 覆盖矩阵 |
| [`docs/PRODUCT-FLOW.md`](docs/PRODUCT-FLOW.md) | 行为科学依据与 v8.35 前版本史（功能清单以 `docs/spec/` 为准） |
| [`docs/DESIGN-SYSTEM.md`](docs/DESIGN-SYSTEM.md) | `gf-` 设计系统 |
| [`openmemory.md`](openmemory.md) | 项目活索引（改码必读/必更） |

## 推荐流程（大功能）

对齐知行仓「六阶段」，去掉上架商店，换成 **版本 bump + 备份提醒**：

1. **Preflight** — 读 `docs/preflight/goalflow.md`（边界、存储键、不做清单）
2. **Specify** — 写清 what/why（可落 `docs/superpowers/specs/` 或对话确认）
3. **Plan / Tasks** — 用 Codegraph 查技术切点、影响函数和调用链；要写哪层测试
4. **Implement** — 最小 diff；新节点走 `newNode()`；弹窗走 `buildModalHtml`/`openModalMask`
5. **用例评审** — `@goalflow-test-case-generator`（含 **需求依据 / 待确认**）
6. **Verify** — `node scripts/tests/run.cjs --with-checks`；改静态资源 bump `?v=`
7. **Retro** — 更新 `openmemory.md` / `TEST-CASES.md`；必要时补 verify/smoke

小改动可跳过 2–3，直接实现 + 对应层测试。

## gstack（本机全局，可选）

库路径 `E:\selfwork\skills-library\skills\gstack`。Cursor / Qoder 发现目录只挂顶层视图，嵌套命令仍从中央库按路径读取。SkillManager 重新 deploy 后跑 `scripts/dev/prune-skill-discovery.ps1 -Apply`。网页浏览优先 `/browse`。

| 阶段 | Skills |
|------|--------|
| Think | `/office-hours`, `/plan-ceo-review`, `/plan-eng-review`, `/plan-design-review` |
| Build | `/autoplan`, `/investigate` |
| Review | `/review`, `/cso`, `/design-review` |
| Test | `/qa`, `/qa-only` |
| Ship | `/ship`, `/retro` |

## 项目硬约束（摘要）

- **纯本地**：禁止默认要求账号/云同步/服务端权威状态
- **版本串**：改 `assets/**` 或 `index.html` 引用资源时，CSS 与 `APP_SCRIPT_PARTS` 全部 `?v=` 必须同步升级（v9.12 起原六处加排期、项目脚本，共八处）。
- **节点工厂**：所有新节点走 `newNode(partial)`，禁止散落字面量漏字段
- **期限唯一写入口**：`deadline/deadlineDate/daysLeft/overdue/deadlineText` 只经 `setNodeDeadline`
- **删除级联**：删节点/项目/整树替换必须走 `purgeNodeRefs` / `purgeWorkflowRefs` / `purgeCurrentTreeRefs`
- **确认框**：用户确认用 `confirmModal`，禁止依赖原生 `confirm()`（WebView 会吞）
- **弹窗脚栏**：`.modal-foot` 按钮强制靠右；主操作在组内最右（见 `docs/DESIGN-SYSTEM.md` / `10-frontend.mdc`）
- **组件**：优先现成 `gf-` 壳；服从页面壳 → 视图 → 分区/行 → 控件；用修饰符和工厂参数扩展，不平行复制一套
- **备份入口**：导出/恢复只放「基础设置」；顶栏/侧栏勿再挂第二份
- **测试**：逻辑变更至少落一层（unit / flow / smoke / verify）；改 bug 先复现测试再修
- **Skill 白名单**：本项目只用 `scripts/dev/trim-skills.ps1` 里 `$KEEP_PROJECT` 那些 skill；新增 skill 必须同步改脚本，否则下次瘦身会被移走。中央库在 `E:\selfwork\skills-library\skills`。本仓只保留 Cursor 与 Qoder：`.agents/skills`、`.cursor/skills`、`.qoder/skills` 指向该库的 junction，不入库；新克隆后跑 `scripts/dev/link-project-skills.ps1`。SkillManager 只部署到 `~/.cursor/skills` 与 `~/.qoder/skills`。`.claude/.qwen/.windsurf/.zcode/.grok/.codex` 下的 `skills/` 不再作为发现目录，不入库；禁用 `Remove-Item -Recurse` 删链接目录（会跟随进目标），删链接只用 `Move-Item`。详见 `docs/dev/project-skills-guide.md` §8.1
- **OpenMemory**：`project_id: zihuangning/goalflow`；改码遵循三阶段（读本地索引 → 做 → 写回 `openmemory.md`）。不要尝试 OpenMemory / mem0 云端
- **Codegraph**：查符号、调用链、影响面时，有 `.codegraph/` 用 `codegraph_explore`，没有索引再 Read / Grep。读本地 `openmemory.md` 不代替这一步。见 `.cursor/rules/05-memory-and-codegraph.mdc`

## 默认验证命令

```powershell
node --check assets/js/app.js
node scripts/checks/run.cjs
node scripts/tests/run.cjs
node scripts/tests/run.cjs --with-checks   # 发版/大改前
```

## 命令执行限制（Agent）

对话里 Agent 跑命令不能「卡死一样干等」：**默认 120 秒上限 + 随时看得见在干嘛、卡在哪**。

- **单条命令上限 120 秒**：IDE Bash 的 timeout 传 `120000` 以内；脚本内置同样的单步上限（`GF_STEP_TIMEOUT_MS`，默认 120000）。不要用默认 3 分钟的裸超时硬等。
- **已有进度/超时的入口**（直接用，自带进度输出）：
  - `node scripts/tests/run.cjs [--with-checks]`、`node scripts/checks/run.cjs`：每步 `▶ [i/N] 名称（上限 120s）` → `✓ 名称  (1.2s)`；超时打印 `⏱ 套件超时（120 秒）未结束：<文件>；最后输出：…`
  - `node scripts/qa/run-pipeline.cjs`（及 `goalflow-qa-run.ps1`）：每步 `▶ [QA] 名称（上限 Xs）…` → `✓/✗ [QA] 名称（耗时）`；e2e/story-pack 输出直通打屏，超时写进 `report.json` 对应 step。
- **其它可能慢的命令用观察包装**（实时输出 + 心跳 + 超时定位 + 日志 `.tmp/run-observed/*.log`）：
  ```powershell
  node scripts/dev/run-observed.cjs --timeout=120 -- <命令> [参数...]
  # 例：node scripts/dev/run-observed.cjs --timeout=120 -- node scripts/qa/reconcile-stories.cjs --dir <packDir>
  ```
  它每 10 秒打 `⏳ 已运行 30s / 120s · 最后输出：…`，到点杀进程树并 `exit 124`，打印最后几行输出与日志路径。
- **长任务（e2e / Story Pack / 全量 QA）**：后台运行（`is_background`），每 15–20 秒看一次输出，向用户报「在哪一步 / 已耗时 / 最后一行」；不要前台无输出干等。
- **超时后必须汇报**：卡在哪条命令、哪一步（要打印到 `▶` 的那行）、最后一行输出、日志路径（`.tmp/run-observed/` 或 `artifacts/goalflow-qa/<runId>/`）。不得只回「超时」，不得静默重试或放任无限等待。

## 文本编码

源文件与文档：**UTF-8 无 BOM**。Windows PowerShell 读写含中文的脚本/报告时注意控制台编码，勿用默认 ANSI 覆盖文件。

## Skill 桥接

GW 命令按 [GoalFlow GW 适配表](docs/qa/gw/README.md) 和 `docs/qa/gw/entries/<命令名>.md` 执行。优先于全局同名 Skill。

每轮只注入短规则 [`.cursor/rules/28-goalflow-skills-always.mdc`](.cursor/rules/28-goalflow-skills-always.mdc)（`alwaysApply`）。命中业务、移动布局、用例或 UI 时，再 Read 对应 `SKILL.md` / `docs/DESIGN-SYSTEM.md`，不要把全文塞进规则。

| 场景 | 用 |
|------|-----|
| 改业务逻辑 / 今日池 / 存储 | `@goalflow-engineering` |
| 移动排版 / 错位 / 孤行 / 溢出 | `@goalflow-mobile-layout` |
| 生成可评审用例 | `@goalflow-test-case-generator`；PRD/Excel/XMind 稿见本机 [qa-skills](https://github.com/zihuangning/qa-skills)（`link-qa-skills.ps1`，`project-skills-guide.md` §2.7） |
| Agent 测试防篡改 | `docs/dev/agent-test-guardrails.md` → `check-test-tampering.cjs`；qa-skills 写用例 ≠ 测试完成 |
| UI / demo 视觉 | `docs/DESIGN-SYSTEM.md`；对外物料 `@huashu-design`；开源 UI Skills **用法/范围**见 [`docs/dev/ui-open-skills.md`](docs/dev/ui-open-skills.md)（**勿**重写主 SPA `gf-`） |
| 无障碍 / 表单 / 性能 / 平台 API | `@modern-web-guidance`：`search` 再 `retrieve`；旧写法用 `legacy-scan`。不替换 `confirmModal` 与 `gf-` 壳；通行密钥、端侧 AI、WebMCP 不进默认流程 |
| 质量门禁设计 | 本机 `@ai-quality-governance`（若已装） |
| 前端自动填表 + 截图（可重复） | `docs/dev/ui-automation-workflow.md` → `goalflow-story-pack-run.ps1` |
| 前后端联调 + HTTP 日志 + 一键自动化 | `docs/dev/fullstack-test.md` → `goalflow-fullstack-test.ps1` |
| 对话内浏览器探索（点/填/截图） | `docs/dev/playwright-mcp-explore.md` + Playwright MCP |

完整用法（触发方式、示例话术、gstack、本机可选、勿用清单）见 [`docs/dev/project-skills-guide.md`](docs/dev/project-skills-guide.md)。
