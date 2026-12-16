# QA 流水线（自 wechat_fitness 迁移）

> **日期**：2026-12-10（文档整理 2026-12-16）  
> **来源**：[wechat_fitness](E:/selfwork/wechat_fitness) 的 `flutter-qa-run` / `generate-test-report` / `e2e-checklist-lib` / apitest「发版前一键」模式。  
> **栈差异**：知行仓 = Flutter integration_test + Go apitest + Patrol；本仓 = **Node 四层测试 + 可选 Playwright + Story Pack**，不引入第二套 npm 主构建链。

**前端「自动填表 + 截图」选型与命令（Story Pack / MCP / explore 配置）**：真源 [`ui-automation-workflow.md`](./ui-automation-workflow.md)。

## 已迁入 GoalFlow 的内容

### 工具与脚本

| 新文件 | 对标（wechat_fitness） |
| --- | --- |
| `scripts/goalflow-qa-run.ps1` | `flutter-qa-run.ps1` |
| `scripts/goalflow-qa-report.ps1` | `flutter-qa-report.ps1` |
| `scripts/goalflow-story-pack-run.ps1` | （无直接对标；UI 旅程 + 截图报告） |
| `scripts/qa/run-pipeline.cjs` | 语法 + `tests --with-checks` + 可选 E2E / Story Pack |
| `scripts/qa/story-pack-run.cjs` | 同上 Story Pack 内核 |
| `scripts/qa/generate-checklist.mjs` | `generate-e2e-checklist.mjs` |
| `scripts/qa/generate-report.mjs` | `generate-test-report.mjs` |
| `scripts/qa/lib.mjs` | `e2e-checklist-lib.mjs` |
| `scripts/ps-utf8.ps1` | 中文日志 UTF-8 |

### 流程与文档

- 本文件 + [`ui-automation-workflow.md`](./ui-automation-workflow.md) + [`playwright-mcp-explore.md`](./playwright-mcp-explore.md)
- 已挂钩：`docs/TESTING.md`、`agent-scenario-workflows.md` §3.4、`project-skills-guide.md`、`AGENTS.md`
- 清单产物：`docs/qa/coverage-checklist.generated.json`（T-01–T-12）；运行产物 `artifacts/goalflow-qa/`、`artifacts/story-pack/` **已 gitignore**

### 明确不迁入

Patrol / ARTEMIS / 真机 AI 目录、Flutter QA loop、Fastbot、Go **`cmd/apitest`** YAML 进 CI（本仓 API 见 `server/` + [`goalflow-api.md`](./goalflow-api.md)）。

## 对照表

| 知行仓 | GoalFlow |
|--------|----------|
| `flutter-qa-run.ps1` | `scripts/goalflow-qa-run.ps1` |
| `integration_test/artifacts/<runId>/report.json` | `artifacts/goalflow-qa/<runId>/report.json` |
| `generate-e2e-checklist.mjs` + CSV 矩阵 | `scripts/qa/generate-checklist.mjs` + `docs/TEST-CASES.md` T-01–T-12 |
| `generate-test-report.mjs` | `scripts/qa/generate-report.mjs` → `qa-report.md` |
| `go-e2e-coverage-matrix.csv` | `docs/qa/coverage-checklist.generated.json` |
| `apitest -group flow` | `node scripts/tests/run.cjs --with-checks` |
| `apitest-scenario-run.ps1`（YAML 多步） | `scripts/tests/flow/*.cjs` + `scripts/qa/scenarios/*.json`（步骤 JSON，见该目录 README） |
| Patrol / ARTEMIS / mobile-mcp | **不迁入**；本仓 E2E = `GF_E2E=1` + Playwright（见 `docs/TESTING.md`） |
| 外站 agent 填表/下单 | 可选 **Skyvern**（Docker/Cloud）；`scripts/qa/skyvern/` · `verify-v900` 仅核查文档脚本在位 |

## 流程规范（发版前推荐）

1. **用例门**（不变）：`@goalflow-test-case-generator` 出表 → 人审 → 再改 `TEST-CASES.md` / 自动化。  
2. **默认门禁**：`node scripts/tests/run.cjs --with-checks`（与 CI / Agent 默认一致）。  
3. **QA 一键 + 矩阵对账**（大版本 / 暖桃今日大改）：

```powershell
.\scripts\goalflow-qa-run.ps1
# 含 Playwright 双视口：
.\scripts\goalflow-qa-run.ps1 -E2e
# 同一 runId 内嵌 Story Pack（默认软门禁：红步不拉垮 exit）：
.\scripts\goalflow-qa-run.ps1 -StoryPackDesktopOnly
.\scripts\goalflow-qa-run.ps1 -StoryPack -StoryPackStrict   # 硬门禁
```

4. **读报告**：`artifacts/goalflow-qa/<runId>/qa-report.md`（T-01–T-12：**Story / D / M** + U/S/V/E；Flow 场景表）。同目录还有 `coverage-reconcile.json`、`story-reconcile.json`（若跑了 Story Pack）、`flow-scenario-reconcile.json`。  
5. **手测**：矩阵中 `H` 列与 `@goalflow-mobile-layout` 清单（360px / 1280px）。  
6. **不做的迁移**：Flutter QA loop、Fastbot、真机 AI 目录、Go apitest 二进制。

### Story Pack（产品旅程 · click/fill + 截图）

适合「全量或套件 UI 旅程 + 每步前后截图 + 探针」；默认 **软门禁**（红步不单独拉垮 `goalflow-qa-run` exit，除非 `-StoryPackStrict`）。命令速查见 [`ui-automation-workflow.md`](./ui-automation-workflow.md)。

```powershell
.\scripts\goalflow-story-pack-run.ps1 -DesktopOnly -Suite smoke
node scripts/qa/story-pack-run.cjs --desktop-only --suite=fill-enrich
.\scripts\goalflow-qa-run.ps1 -StoryPackDesktopOnly -StoryPackSuite smoke
```

全 catalog（desktop + mobile，较慢）：

```powershell
.\scripts\goalflow-story-pack-run.ps1           # desktop + mobile 各跑一遍 catalog
.\scripts\goalflow-story-pack-run.ps1 -DesktopOnly   # 仅桌面（更快）
```

产物目录 `artifacts/story-pack/<runId>/`（另写 `LATEST_RUN_ID.txt` 指向最近一次）：

| 文件/目录 | 含义 |
|-----------|------|
| `index.html` | 中文旅程导航、失败步骤直达、按执行顺序展示操作与验证结果 |
| `REPORT.md` | 文本摘要（指标 `before → after`、失败原因） |
| `METRICS-SUMMARY.json` | 各视口 story 数 / 失败步数 |
| `story-reconcile.json` | Story 期望 vs 实际 + `matrixRollup`（`reconcile-stories.cjs`） |
| `EXPECT-ACTUAL.json` | 逐步扁平期望/实际 + `shotPath` |
| `shots/*.png` | **全 pack 同一文件夹**；端、场景序号、中文标题、步骤、意图、图片序号和阶段；默认 `compact` 合并旅程内连续相同帧 |
| `desktop\|mobile/001-…/step-*-metrics.json` | 每 story 探针 JSON |
| `SHOTS-INDEX.json` | 按拍摄顺序列出图片和复用关系 `references` |

嵌入 QA 流水线时 Story Pack 根目录为 `artifacts/goalflow-qa/<runId>/story-pack/`（`GF_STORY_PACK_ROOT`），对账拷贝到上级 `story-reconcile.json`。

Story JSON：`scripts/qa/stories/`（`validate-stories.cjs` / `verify-v891`）。部分旅程为骨架，Playwright 红时需收紧 locator 与 `expect.probe`（见 `scripts/qa/stories/README.md`）。**套件子集**与「用例→Story」脚手架见 [`ui-automation-workflow.md`](./ui-automation-workflow.md)（`story-suites.json` / `scaffold-story.cjs`）。

## 脚本索引

| 脚本 | 作用 |
|------|------|
| `scripts/qa/run-pipeline.cjs` | 语法检查 → tests `--with-checks` → 可选 E2E / `--story-pack*` → 写 report.json |
| `scripts/qa/reconcile-stories.cjs` | manifest → `story-reconcile.json` |
| `scripts/qa/generate-checklist.mjs` | 解析 `TEST-CASES.md` 矩阵 + 挂载 flow 场景摘要，生成 JSON 清单 |
| `scripts/qa/validate-scenarios.cjs` | flow 套件 ↔ 场景 JSON 双射校验（`verify-v890` / run-pipeline） |
| `scripts/qa/stories/*.json` | UI Story：固化点击/填入 + DOM 期望（`validate-stories` / `verify-v891`） |
| `scripts/e2e/story-explore-run.manual.cjs` | 按 Story 跑 Playwright，产出 a11y 快照 manifest |
| `scripts/qa/story-pack-run.cjs` / `scripts/goalflow-story-pack-run.ps1` | **Story 一键**：截图 + 探针前后对比 → `artifacts/story-pack/<runId>/`；`-ShotMode compact / failures / full` |
| `scripts/qa/generate-story-pack-report.cjs` | 生成 `index.html`、`REPORT.md`、`METRICS-SUMMARY.json` |
| `scripts/qa/generate-report.mjs` | report + 清单 → `qa-report.md` |
| `scripts/goalflow-qa-run.ps1` | Windows 入口（UTF-8，对标 flutter-qa-run） |
| `scripts/goalflow-qa-report.ps1` | 仅重生成报告 |
| `scripts/ps-utf8.ps1` | PowerShell 读写 UTF-8 无 BOM |

## 与 Agent 场景工作流的关系

见 [`agent-scenario-workflows.md`](./agent-scenario-workflows.md) §3.4。关键词 **`测试检查`** 仍对照 `docs/TESTING.md`；发版前额外跑 QA 流水线并附 `qa-report.md` 路径。