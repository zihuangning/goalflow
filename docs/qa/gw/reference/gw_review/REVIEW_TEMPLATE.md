# GW Review 报告体例

域报告 Markdown 摘要单独一行写 `<!-- gw:review APPROVE -->`，实际值只能是 APPROVE、REQUEST_CHANGES 或 BLOCKED。§02 列未关问题、需求行、触发步骤与证据。§Standards 对照 §4c 实际调用和反例。结论与 HTML、README 一致。


与落盘 `review-*.md` / `doc/_review/daily/*.md` 及配对 HTML **逐节一致**。

## 审查源（默认策略）

| 源 | 类型 | 默认 | 说明 |
|----|------|------|------|
| **OCR** | diff·LLM | 开 | `ocr review` + `.opencodereview/rule.go-only.json`；与 CI/推送钩子同规则 |
| **Standards** | diff·规范 | 开 | `code-review` skill 仅 **Standards** 轴（projectrule / projectbreak.md） |
| **Go 审查** | diff·Go | 条件 | OCR 已成功 → **跳过**；无 `ocr` CLI → **开** `go-reviewer` |
| **Bugbot** | diff | 关 | 用户 `gw_review 含 bugbot` 或 OCR 失败且需第二 LLM 视角时开 |
| **Spec（code-review）** | doc | 关 | 由 **§gw_plan / §gw_test** 覆盖代替；无域时写一行「无域 spec」 |
| **gw_plan 覆盖** | 编排 | 域内必做 | F01–F09、任务票、策划出处、plan html vs README |
| **gw_test 覆盖** | 编排 | 域内必做 | 用例 ID、覆盖度、test html 同文、自动化事实 |

并行：**OCR（Shell）** 与 **Standards 子代理** 同轮启动；**go-reviewer / bugbot** 按上表条件派发。

**DSH Daily**（`.dsh/prompts/daily-gw-review.txt`）：有 since 或 uncommitted 变更时 **强制跑 OCR**（since 用 `--from 父提交 --to HEAD`；uncommitted 无 from/to）；详情见 prompt「Daily 强制 · OCR」。

## Markdown 章节

```markdown
# GW Review 综合报告

## 元信息
- 仓库 / Git 根 / 域 / 范围 / Diff / Commits
- 产出人：`git config user.name`（禁止 `Cursor gw_review`）
- 审查源：OCR ✓/跳过；Standards ✓；Go ✓/跳过；Bugbot ✓/跳过；gw_plan ✓；gw_test ✓
- 子代理 Task `model`：必须 `inherit`，禁止 Other Models

## 摘要
- 各源计数 + **管线结论**（APPROVE / REQUEST_CHANGES / BLOCKED）
- **优先处理**（≤3 条）
- **管线覆盖一句话**：plan F x/y · test 自动化率 · 票 z/w

## OCR（OpenCodeReview）
| 严重度 | 位置 | 类别 | 说明 |
（无 CLI/无 Key：未完成 + 原因；无问题：一句）

## Go 审查（go-reviewer）
（跳过则写「本轮由 OCR 覆盖，未派发」）

## Bugbot
（默认跳过说明或全文）

## Standards（code-review）
（仅规范轴）

## gw_plan 覆盖
### 功能点 F01–F09
| Fxx | plan/README 摘要 | 实现/改动线索 | 策划出处 | 结论 |
### 任务票
| 票 | 目标 | 本轮 diff/文件 | 状态 |
### plan HTML
- README vs plan-*.html 漂移（无则「一致」）

## gw_test 覆盖
### 覆盖度摘要核对
| 指标 | 文档值 | 核查值 | 一致 |
### 用例对照
| 用例 ID | 预期摘要 | 测试/实现 | 结论 |
### C01–C14 / F 矩阵
- 自动化列与事实；test html 与 README 同文

## 跨源重复
## 当场修补
| 编号 | 文件 | 改动 | 关联 F/用例 | 类型 |
```

## HTML 章节

HTML 使用 `doc/_report/checkup.html` 与 `report-checkup.css`，按 `doc/_report/CHECKUP.md` 填充仪表、结论、四张数字卡、优先事项和正文。

§00 相关文件 → §01 摘要+KPI → §02 优先处理 → §03 OCR → §04 Go → §05 Bugbot → §06 Standards → §07 **gw_plan** → §08 **gw_test** → §09 跨源重复 → §10 当场修补

KPI 示例：CRIT/HIGH、**plan F 覆盖**、**test 自动化率**、当场修补数、结论。

## OCR 本地命令（Git 根 `projectbreak_all`）

```powershell
ocr config set language Chinese
ocr review --repo <GIT_ROOT> --from origin/dev --to HEAD --rule .opencodereview/rule.go-only.json --format json > server/projectbreak/.ocr/ocr-result.json
```

或 `ci/ocr/run-local-review.ps1`（text）。JSON 解析 `findings`/`comments` 入表；失败读 `.ocr/ocr-stderr.log` 摘要。

语气：`chinese-code-review` skill（[必须修复]/[建议修改]）。

## 复审与日审增量

按稳定 R-ID 展示上次状态、本次状态、变更原因、定位及验证证据。首屏分列当日 NEW、FIXED、VERIFIED、REOPENED、仍 OPEN 和较昨日变化。无基线标首次，切勿把未核实的旧问题计入已验证。FIXED 仍需回归。修复代码可用删除线保留原问题，旁边单独标明是否验证。按严重度、状态及模块筛选，长调用链、测试日志和复现步骤用 details 折叠。域内保留当前验收视图，日审无域时按 CHECKUP.md 生成独立报告。
