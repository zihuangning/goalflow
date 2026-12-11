# UI 自动化工作流（Playwright + Story，无 Midscene）

对标「AI 测试平台 + Playwright + 视觉 Agent」思路，GoalFlow **不引入 Midscene.js**（无验证码/纯 DOM SPA），用 **声明式 Story + 探针 + Playwright 执行** 完成「探索 → 试跑 → 沉淀 → 套件回归」。

| 文章环节 | GoalFlow 做法 |
|----------|----------------|
| 配置 Base URL | `node scripts/e2e/serve-once.cjs` → `http://127.0.0.1:4173`；`GF_BASE_URL` |
| 注入登录态 / Token | `localStorage` 预设：`scripts/e2e/fixtures/storage-presets/`；Story `boot` 含 `llm-stub` 或 `storage-preset:<id>` |
| 有功能用例 → 自动化 | `TEST-CASES.md` 审过 → `scaffold-story.cjs` 从 **brief JSON** 生成 Story 骨架 → 人收紧 locator → 加入 `_catalog.json` |
| 无用例 → AI 探索 | Cursor **Playwright MCP**：`browser_snapshot` → 点填 → 截图；结论写入 `scripts/qa/explore-briefs/*.brief.json` + 会话记 `2026-12-11-explore-session.md` 模板，再走 `scaffold-story.cjs`（见 [`playwright-mcp-explore.md`](./playwright-mcp-explore.md)） |
| **外站**一句话流程（非 goalflow URL） | **Skyvern** Task/Workflow + UI 执行记录；本仓 `scripts/qa/skyvern/smoke-api.cjs`（见 [`skyvern-external-flows.md`](./skyvern-external-flows.md)） |
| 试跑 + 调试 | `goalflow-story-pack-run.ps1 -Suite smoke`；红步看 `artifacts/story-pack/<runId>/REPORT.md` 与 `EXPECT-ACTUAL.json` |
| 沉淀 + 批量回归 | `scripts/qa/story-suites.json`：`smoke` / `fill-enrich` / `ai` / `pomo`；全量省略套件或 `full` |
| AI 生成 Playwright 入库 | **不做默认路径**；易与 `wfId+nodeId`、版本 `?v=` 漂移；优先 Story JSON + unit/flow/verify |

## 快速命令

```powershell
# 套件回归（比全量 51 条快）
.\scripts\goalflow-story-pack-run.ps1 -DesktopOnly -Suite smoke

# 填入类旅程子集
node scripts/qa/story-pack-run.cjs --desktop-only --suite=fill-enrich

# 从 brief 生成 Story 文件
node scripts/qa/scaffold-story.cjs --brief scripts/qa/templates/story-brief.example.json --write

# 校验 catalog + 套件引用
node scripts/qa/validate-stories.cjs
```

## Story `boot` 与存储预设

| boot | 含义 |
|------|------|
| `e2e-quiet` | 关晨晚仪式弹窗 + onboarded |
| `schedule-fixture` / `rank-repack-fixture` | 专用排程/顺位夹具 |
| `llm-stub` | 注入 `gf_llm_key` / `gf_llm_model` 占位（不调用真实 API） |
| `storage-preset:<id>` | 读取 `fixtures/storage-presets/<id>.json` 写入 localStorage |

新增预设：复制 `llm-stub.json` 改 `localStorage` 键值（勿把真实 Key 写入仓库）。

## 与 QA 流水线

发版可选：`.\scripts\goalflow-qa-run.ps1 -StoryPackDesktopOnly -StoryPackSuite smoke`（见 [`qa-pipeline.md`](./qa-pipeline.md)）。

**明确不做**：Midscene 视觉点击、无审阅的 LLM 直写 `.spec.cjs` 入主门禁。