# QA 流水线（自 wechat_fitness 迁移）

> **日期**：2026-12-10  
> **来源**：[wechat_fitness](E:/selfwork/wechat_fitness) 的 `flutter-qa-run` / `generate-test-report` / `e2e-checklist-lib` / apitest「发版前一键」模式。  
> **栈差异**：知行仓 = Flutter integration_test + Go apitest + Patrol；本仓 = **Node 四层测试 + 可选 Playwright**，不引入第二套 npm 主构建链。

## 对照表

| 知行仓 | GoalFlow |
|--------|----------|
| `flutter-qa-run.ps1` | `scripts/goalflow-qa-run.ps1` |
| `integration_test/artifacts/<runId>/report.json` | `artifacts/goalflow-qa/<runId>/report.json` |
| `generate-e2e-checklist.mjs` + CSV 矩阵 | `scripts/qa/generate-checklist.mjs` + `docs/TEST-CASES.md` T-01–T-12 |
| `generate-test-report.mjs` | `scripts/qa/generate-report.mjs` → `qa-report.md` |
| `go-e2e-coverage-matrix.csv` | `docs/qa/coverage-checklist.generated.json` |
| `apitest -group flow` | `node scripts/tests/run.cjs --with-checks` |
| `apitest-scenario-run.ps1`（YAML 多步） | `scripts/tests/flow/*.cjs` 旅程 + 未来可增 `scripts/qa/scenarios/*.json` |
| Patrol / ARTEMIS / mobile-mcp | **不迁入**；本仓 E2E = `GF_E2E=1` + Playwright（见 `docs/TESTING.md`） |

## 流程规范（发版前推荐）

1. **用例门**（不变）：`@goalflow-test-case-generator` 出表 → 人审 → 再改 `TEST-CASES.md` / 自动化。  
2. **默认门禁**：`node scripts/tests/run.cjs --with-checks`（与 CI / Agent 默认一致）。  
3. **QA 一键 + 矩阵对账**（大版本 / 暖桃今日大改）：

```powershell
.\scripts\goalflow-qa-run.ps1
# 含 Playwright 双视口：
.\scripts\goalflow-qa-run.ps1 -E2e
```

4. **读报告**：`artifacts/goalflow-qa/<runId>/qa-report.md`（T-01–T-12 各层 U/S/V/E 是否覆盖）。  
5. **手测**：矩阵中 `H` 列与 `@goalflow-mobile-layout` 清单（360px / 1280px）。  
6. **不做的迁移**：Flutter QA loop、Fastbot、真机 AI 目录、Go apitest 二进制。

## 脚本索引

| 脚本 | 作用 |
|------|------|
| `scripts/qa/run-pipeline.cjs` | 语法检查 → tests `--with-checks` → 可选 E2E → 写 report.json |
| `scripts/qa/generate-checklist.mjs` | 解析 `TEST-CASES.md` 矩阵，生成 JSON 清单 |
| `scripts/qa/generate-report.mjs` | report + 清单 → `qa-report.md` |
| `scripts/goalflow-qa-run.ps1` | Windows 入口（UTF-8，对标 flutter-qa-run） |
| `scripts/goalflow-qa-report.ps1` | 仅重生成报告 |
| `scripts/ps-utf8.ps1` | PowerShell 读写 UTF-8 无 BOM |

## 与 Agent 场景工作流的关系

见 [`agent-scenario-workflows.md`](./agent-scenario-workflows.md) §3.4。关键词 **`测试检查`** 仍对照 `docs/TESTING.md`；发版前额外跑 QA 流水线并附 `qa-report.md` 路径。