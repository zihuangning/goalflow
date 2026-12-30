---
name: gw_review
description: GW 综合审查：OCR（OpenCodeReview）+ Standards + 条件性 go-reviewer/Bugbot；域内必做 gw_plan/gw_test 管线覆盖审计；合并为中文 md+html。Use for /gw_review、合入前审查、域内 review-*.html。
---

# GW Review（综合代码审查）

按 [gw_test_scenario](../gw_test_scenario/SKILL.md) 独立反推迁移对、顺序置换、旧请求与故障恢复。抽查各步断言和最终不变量，缺失时列最短反例、责任阶段和补测条件。仅有标签或单步测试不得通过。

有 .gw/manifest.json 的需求域先读 ../gw_pipeline/REPORT_RULES.md 的「当前报告的统一数据契约」。当前数据按 CURRENT.md 的 ID 定位，与五页 HTML 同源生成。下文旧模板的等长、同文、章节编号和样式要求仅用于核对信息覆盖，保留现有页面设计。

## 统一验收入口（域内首次、单独执行和续跑）

本阶段必读 [STAGE_CONTRACTS](../gw_pipeline/STAGE_CONTRACTS.md)、[RESUME_RULES](../gw_pipeline/RESUME_RULES.md)、[PROJECT_CONSTRAINTS](../gw_pipeline/PROJECT_CONSTRAINTS.md)、[REPORT_RULES](../gw_pipeline/REPORT_RULES.md)、[COVERAGE_RULES](../gw_pipeline/COVERAGE_RULES.md)、[EVIDENCE_RULES](../gw_pipeline/EVIDENCE_RULES.md)。

服务根先执行 `python -B scripts/gw/resolve_resume.py <域> verify --json`，先归档未处理意见。用稳定 R-ID 复核历史问题、变更影响、测试有效性和反向覆盖，区分已改和已验证。 每次单独执行或续跑均执行 python -B scripts/gw/resolve_resume.py <域> delta，即使仅修报告或业务仍阻塞，也要按 REPORT_RULES.md 补齐缺页、缺章、原文、复用说明及关联，检查 HTML 验收结果。以下模板中的状态行仅是声明。完成条件、补充归档、无变化快路径以统一验收契约为准。

**阶段报告要求**。按 R-ID 维护等级、类别、文件和行号、触发条件、业务影响、修复方案、关联用例、变更轮次与复核依据。无法从历史证明的动作不补造。抽查测试矩阵中标为有断言的单元格和当前日志。


**域内 GW-EVIDENCE**。按[五阶段工程证据](../gw_pipeline/GAME_HOTPATH_CONSTRAINTS.md)末节格式执行。在域内 review Markdown 按路径独立核查实际写入者、失败不变量、锁、Redis 和预算断言，列出源码位置、反例与 verdict。不得照抄 plan 结论。

**工程验收**。涉及 Game 数据、协议、并发、批量或外存时，执行前读[共享约束](../gw_pipeline/GAME_HOTPATH_CONSTRAINTS.md)。独立对照用户最新要求与原文，沿入口、间接调用、锁、外存、通知和回包核实。列出证据路径和可触发反例，验证新增及未跟踪文件。必须修复未关时用 REQUEST_CHANGES，关键证据不足用 BLOCKED，不能用“有条件通过”覆盖。域 review Markdown 唯一状态行 `<!-- gw:review APPROVE -->` 只在审查通过时写 APPROVE。评审先于 run 时可引用 code 已执行的证据，明确剩余联调范围。


多源并行审查 + **管线覆盖审计**（gw_plan / gw_test），汇总为**中文综合报告**（md 为依据，HTML 保留结论、风险和证据链接，按需展开全文）。体例见 [REVIEW_TEMPLATE.md](REVIEW_TEMPLATE.md)。

**默认不 commit**；允许 **当场修补**（小改码/doc）并记入 §10。修补完成后，配对 HTML 须给已修发现项加**删除线**。**语气**可读 `chinese-code-review` skill。

## 前置：确定仓库与审查范围

1. **仓库根**：含用户所指改动的 git 根目录；ProjectBreak 后端一般为 `server/projectbreak`（`go.mod` 所在）的**绝对路径**。
2. **解析用户意图**（未说明时默认 **分支相对基线 + 含工作区**）：

| 用户说法 | 模式 | Diff / 固定点 |
|----------|------|----------------|
| 未提交 / 工作区 / dirty | `uncommitted` | Bugbot：`Diff: uncommitted changes` |
| 当前分支 / 合入前 | `branch` | Bugbot：`Diff: branch changes` |
| 自某点以来（commit / 分支 / tag / `main`） | `since` | `git rev-parse <点>`；`git diff <点>...HEAD`（三点点） |
| **仅**某 commit `abc123` | `commit` | `git rev-parse abc123`；`git diff abc123^..abc123`（或 `git show --format= --stat abc123` 确认非空） |

3. **一次性校验**（在 `仓库根` 下执行）：
   - `git rev-parse --is-inside-work-tree`
   - 按上表解析 ref，确认 diff **非空**；空则一句话告知用户并**不要**派子代理。若对应旧报告已存在，仍按「复跑」复查旧 bug 并写回原 HTML。
   - `since` / `commit`：记下 `git log` 一行摘要（`since` 用 `<点>..HEAD --oneline`；`commit` 用 `-1 abc123 --oneline`）。
4. **Codegraph（有索引时）**：**先读 README §4c 策划特别注意**，再读 **§4b 代码摸底摘要**；diff 须核对 §4c 存储/参考系统是否落实。diff 触及热路径读档/Redis/跨人写 User 时，对照 [`gw_pipeline/GAME_HOTPATH_CONSTRAINTS.md`](../gw_pipeline/GAME_HOTPATH_CONSTRAINTS.md)。对间接调用、性能和一致性风险按需补查 `codegraph_explore`（见 CODEGRAPH.md）。无索引则 Grep，报告中注明。

5. **Spec 输入（默认读 README）**：
   - 从 diff 路径或用户参数解析 `doc/<大模块>/<小模块>/`（如改动含 `servives/.../user_shop.go` 且用户给域名，或 `@gw_review doc/season/shop_bundle`）。
   - **默认 Spec** = 用户最新澄清、原始需求及 README 中功能点 Fxx、协议、任务票、**测试用例表**（**MD 真源**）。`test-*.html` **漂移抽检**：KPI、用例条数、自动化列抽样 ≥3 条 Fxx，**禁止**默认双份全文对读。
   - 用户额外给了 PR/现象说明时，写入摘要与 gw_plan/gw_test 对照上下文。

## 审查源矩阵（读 [REVIEW_TEMPLATE.md](REVIEW_TEMPLATE.md)）

| 源 | 何时启用 | 与谁重叠 · 建议 |
|----|----------|----------------|
| **OCR** | **默认开** | 对齐 `ci/ocr`、`.opencodereview/rule.go-only.json`；与 **Bugbot、Go** 大量重叠 → OCR 成功后 **默认不派** 后两者 |
| **Standards** | **默认开 · OCR 成功也全量** | 与 OCR **并行**；**禁止**因 OCR 成功而缩减 Standards 范围或省略 §06 |
| **go-reviewer** | 无 `ocr` CLI / OCR 失败 / 用户 `全量审查` | 与 OCR 重叠；**二选一**为常态 |
| **Bugbot** | 用户 **`含 bugbot`** 或 OCR+Go 均未跑 | 与 OCR 重叠；日常 **关** |
| **gw_plan 覆盖** | 域内 / 功能交付 | 编排者；**不**交给 code-review Spec |
| **gw_test 覆盖** | 域内 / 功能交付 | 编排者 |

**并行**：diff 非空时，同一条消息内 **Shell 跑 OCR** + 派发 **Standards 子代理**；按上表 **条件派发** go-reviewer / bugbot。编排者在汇总前完成 **gw_plan + gw_test** 两节。

**子代理模型**：Standards / go-reviewer / Bugbot 的 Task **`model` 必须 `inherit`**（沿用当前会话默认，通常为 Auto）。**禁止**指定 Other Models 或其它付费模型 slug。失败重试仍用 `inherit`；用量/额度失败则**编排者自己完成该轴**，在对应章节写原因，不要改派 Other Models。

### E. OCR（OpenCodeReview · 默认）

1. **Git 根**：`projectbreak_all`（含 `.opencodereview/`）；**审 server Go** 用 `rule.go-only.json`。
2. 命令（按 review 模式选 `--from/--to` 或工作区；JSON 便于落盘）：

```bash
# Git 根执行；产出写入 server/projectbreak/.ocr/（已在 .gitignore）
ocr config set language Chinese
ocr review --repo "<GIT_ROOT>" --from "origin/dev" --to HEAD \
  --rule .opencodereview/rule.go-only.json --format json \
  > server/projectbreak/.ocr/ocr-result.json 2> server/projectbreak/.ocr/ocr-stderr.log
```

Windows 可替代：`projectbreak_all/ci/ocr/run-local-review.ps1`（text，入报告须结构化摘录）。

3. 解析：**Read 落盘 JSON 文件**（`server/projectbreak/.ocr/ocr-result*.json`），**禁止**把整份 JSON 贴进对话。报告仅摘录 **CRIT/HIGH/MEDIUM** 表（**严重度 | 文件:行 | 类别 | 说明**）；无 CLI → §OCR 写「跳过」；失败 → 摘要 stderr 文件尾 20 行，**改派 go-reviewer**。
4. **OCR 成功** → **硬跳过 Bugbot + go-reviewer**（除非用户 `全量` / `含 bugbot`）。

### F. Standards（code-review · 仅规范轴）

1. 编排者先读 `code-review/references/projectbreak.md`（**禁止**为派子代理而 Read 整份 `code-review/SKILL.md`）。
2. 子代理 brief：**只做 Standards**；brief 内嵌 projectbreak 要点（≤40 行）+ diff 命令；**不要** Spec 节；**禁止**子代理再读 skill 文件。
3. 产出 **`## Standards` 全量**入 **review md 真源**（每条须可定位到 diff 文件或「本 diff 未触达」；**禁止**只写「无问题」一行带过）。
4. **gw_code 文件头（diff 含新建/实质改动 `.go` 时必查）**：`package` 前须有文件说明（用途、需求 Fxx/票/doc 域、**作者**、**修改** `YYYY-MM-DD`；新建宜含 **创建**）；缺任一项或仅函数注释 → 记入 Standards + §02。

### G. go-reviewer（条件）

见上表。Prompt 形状不变（仓库根 = `server/projectbreak`）。跳过则在 §Go 写一句原因。

### H. Bugbot（默认关）

仅当用户 **`gw_review 含 bugbot`** 或 OCR 不可用且需要 LLM diff 审查时，按 `review-bugbot` skill 派发。since/commit 模式加 Custom Instructions 指明 diff 命令。

### I. gw_plan 覆盖（编排者 · 域内必做）

读 README（功能点 F、协议、任务票、追溯矩阵）；`requirements-source` **仅 spot 行号**；plan/test html **抽检** KPI/链，不全文对读。

产出 **§gw_plan 覆盖**：

| Fxx | plan **实现态** | README/plan 摘要 | diff 文件/符号 | 策划出处 | 结论 |
|-----|------------------|------------------|----------------|----------|------|
| F04 | 已有·需业务对齐 | … | `handler/stage/...` | Lxx | 复用扩写 / 误新建 / 未涉及 diff |

| 票 | 目标 | diff 证据 | 状态 |

- **覆盖率 KPI**：`F 有实现线索 x/9`（域内）；`任务票触达 x/6`。
- 无域：写「本次无功能域，未做 plan 覆盖」。

### J. gw_test 覆盖（编排者 · 域内必做）

1. README：四类用例、**覆盖度摘要**、覆盖地图两列、F×NSE 矩阵、追溯自动化、`gw_test-run`。
2. **Hard · S0/S1**：风险清单中 **S0、S1** 每一条，必须在 README 用例表中找到 **对应用例行**（含 Req/Res/日志），或该行写 **N/A + 理由**；缺行 → **[必须修复]**。
3. test HTML **抽检**（KPI、自动化列、≥3 条非 S0/S1 抽样）；与 README 不一致记 High。
4. Grep：`Test*` / mod_test Case / `实现记录`。
5. 产出 **§gw_test 覆盖**：

| 指标 | 文档 | 核查 | 一致 |
| 用例 ID | 预期摘要 | 测试/实现 | 结论 |

- **C01–C14 / F 矩阵**：自动化列 vs 事实；漂移 → 当场修补 sync HTML/README。
- 文档「已自动」无测试 → **[必须修复]**（摘要与 Spec 优先级同）。

**文档回填**：与 gw_code 相同；记入 **§10 当场修补**。

## 综合报告（中文，固定结构）

按严重程度 **全局排序**仅用于文末「优先处理」小段；正文 **分源保留**，不抹平 code-review 的双轴分离。

```markdown
# GW Review 综合报告

## 元信息
- 仓库：<路径>
- 范围：<模式说明 + ref/sha>
- Diff：<命令一行>
- Commits：<简短列表或「单 commit」>

## 摘要
- 审查源：OCR / Standards / Go / Bugbot 完成或跳过原因
- **管线**：plan F **x/9** · 任务票 **x/6** · test 自动化率 **文档 vs 核查**
- OCR：<N> 条 · Go：<N> · Standards：<N> · Bugbot：<N> 或跳过
- **建议优先处理**（≤3 条，跨源去重）

## OCR（OpenCodeReview）
| 严重度 | 位置 | 类别 | 说明 |

## Go 审查（go-reviewer）
（跳过则说明；否则 [必须修复]/[建议修改]）

## Bugbot
（默认「本轮未启用」或全文）

## Standards（code-review）
（仅规范轴）

## gw_plan 覆盖
F 表 + 任务票表 + plan HTML 漂移说明

## gw_test 覆盖
覆盖度核对表 + 用例 ID 表 + C01–C14/F 矩阵结论 + test html 同文结论

## 跨源重复
（OCR / Go / Bugbot / Standards 去重）

## 当场修补
| 编号 | 文件 | 改动摘要 | 关联用例/F | 类型 |
| F1 | path | 补 ErrorKv / 回填 test html | SM-S-04 | 代码·小改 / doc |
（无则写「无」）
```

### 汇总规则

- **Spec 不单独成节**：需求符合度以 **§gw_plan + §gw_test** 为准。
- OCR 与 Go/Bugbot 重复：各节保留；**跨源重复** 合并 file:line。
- 管线覆盖与代码审查 **同报告**：摘要 KPI 必须含 plan/test 覆盖一句。
- 无问题时对应节写一句「未发现须修复项」，不编造问题。
- 输出语气可参考 `chinese-code-review`（建议式、分级），但 **以事实与定位为准**。

## 落盘（默认 Markdown + HTML 成对）

汇总完成后 **必须** 将综合报告写入仓库（用户明确「仅对话、不落盘」除外）。**同一天 Daily、同一需求域内审查，都只保留一对 md+html**；再跑覆盖写回原文件，禁止另起 `-2`/`-3` 或第二份 `review-*.html`。

1. **Daily（默认）**：始终写 `doc/_review/daily/YYYY-MM-DD.md` + 同名 `.html`。同日连续执行覆盖这一对，不追加后缀。
2. **功能交付收口（与 plan/test 对称）**：当用户指定 `doc/<大模块>/<小模块>/` 或 diff 明确属某功能交付时，**额外**（或仅，若用户说「域内审查」）写同目录 **成对** `review-<REQ-ID>-<reqSlug>-<YYYYMMDD>.md` + **同名 `.html`**（与 plan/test 命名一致；旧域可为 `review-YYYYMMDD`）。已有 review 成对文件时 **覆盖更新最新一对**，禁止只落 md 无 html。§00 互链 md↔html、README、requirements-source、plan/test html。禁止 `reports/` 子目录。
3. 其它主题：同一主题已有 `doc/_review/review-<主题>-*.html` 则更新最新一对；否则写 `doc/_review/review-<主题>-YYYYMMDD.{md,html}`。两层功能目录内报告 CSS：`../../_report/report-moduleboard.css`。
4. 收口后按实际结论更新 README 元信息，只有 APPROVE 标 review ✅，并在 §00 填入本次 review 链。

对话中可贴 **摘要**；完整正文以落盘 md 为准。

## 复跑：复查旧报告 + 继续审新代码

落盘前先定位旧报告（优先读配对 **md** 的摘要和 §02–§09 未关闭项，包括计划偏差和测试覆盖缺口；html 仅在 md 缺失时读）：

- **Daily**：列出当天 `YYYY-MM-DD.html` 与历史 `YYYY-MM-DD-*.html`，取**修改时间最新**的一份（及配对 md）作为旧报告。写回仍用无后缀的 `YYYY-MM-DD.{md,html}`。
- **域内 / 同一需求**：该目录最新 `review-*.html`。
- **其它主题**：对应最新 `review-<主题>-*.html`。

旧报告存在时，本轮必须同时做两件事：

1. **继续审新代码**：按本轮范围（Daily 的 since + uncommitted，或域内当前 diff）照常跑 OCR / Standards 等，新发现写入同一份报告。
2. **复查旧 bug**：抽出旧报告里**尚未划删除线**的发现项（§02 优先处理，以及 §03–§09 中的同一条）。对照**当前代码与文档**逐条判断是否已修复。
   - **已修复**：保留原文，Markdown `~~原文~~`，HTML `<del>` 或 `tr.patched` / `.patched`，标「已修复」。§02 与各审查源正文同一条都要划掉。
   - **未修复**：保持未划线，可更新行号/说明。
   - **本轮当场修补**：仍标「已修补」，删除线规则相同。
3. 写回上述**同一对** md+html；更新产出时间、本轮 Diff / Commits、摘要 KPI。旧报告里已划线的条目保持划线，不要无故复活。

无旧报告：按首次审查落盘。同日 Daily 再跑时，即使本轮无新 diff，只要当天已有旧报告，也要复查旧 bug 并写回同一份 HTML。

### HTML 版式

- HTML 使用 `doc/_report/checkup.html` 与 `report-checkup.css`，按 `doc/_report/CHECKUP.md` 填充仪表、结论、四张数字卡、优先事项和正文。
- **MD 真源**；HTML 由 md 填 checkup.html。每 `section.mod` 含 **`gw-user-note`**（`data-gw-report=review`，`data-gw-skill=gw_review` 或 `gw_plan`/`gw_test` 若意见属他阶段）。

**resume**：提取 note → 能当场修的写 §10；属 plan/test 的 **转交** pipeline 先跑 gw_plan/gw_test 消化；重生成 review md/html 后 归档已处理意见。
- **meta-row 必填**：产出时间、产出人、工具 `gw_review`；另可写范围（branch/since/域）。**产出人** = `git config user.name`（空则最近 commit `%an`）。禁止写 `Cursor gw_review`、模型名或子代理名。md 元信息同样填写。
- **KPI 示例**：OCR CRIT/HIGH、**plan F x/9**、**test 自动化率**、当场修补数、APPROVE / REQUEST_CHANGES / BLOCKED
- **章节**：§00 相关文件 → §01 摘要 → §02 优先处理 → §03 OCR → §04 Go → §05 Bugbot → §06 Standards → §07 **gw_plan** → §08 **gw_test** → §09 跨源重复 → §10 当场修补（全文见 REVIEW_TEMPLATE.md）
- **DSH Daily**：有 diff 时 **强制 OCR**（两轮 since/uncommitted 各一次，命令见 `.dsh/prompts/daily-gw-review.txt`「Daily 强制 · OCR」）；失败则 go-reviewer 兜底并在 §03 记原因。同日再跑覆盖 `YYYY-MM-DD.html`，并按「复跑」复查旧 bug。Daily **同样允许当场修补**，规则与本节相同；修完后 HTML 删除线不可省。
- **已修补 / 已修复删除线**：HTML 用 `<del>原文</del>` 或 `tr.patched` / `.patched`。本轮当场修补标「已修补」；复跑对照旧报告确认已修好的标「已修复」。§02 优先处理与 §03–§06、§09 凡出现该条都划掉。Markdown 用 `~~原文~~`，与 HTML 等长。未修条目不加删除线。

**完成标准**：除对话摘要外，已写 **成对** `.md` + `.html`；回复列出两路径。

## 当场修补（允许直接改码/文档）

**可同时满足时**，审查者可就地修改并记入 **§10 当场修补**：

- 改动面小：通常 **单文件 ≤约 40 行**，或纯 `doc`/test HTML/review 回填；
- 问题明确：typo、缺日志键、**新增函数**缺 Fxx/票/用例注释、**新增文件**缺文件头说明、断言差一行、**文档自动化状态与仓库不符**、test HTML 与 README 单元格不一致。既有文件单行钩子不要补这类注释；
- **不**替代 gw_code 整票：新 Req 行为、新 proto 字段、存库语义变更、跨模块重构 → 只记缺陷，不出手。

修补后：更新域内 README/test HTML（若属测试域）；review md/html 必记；**HTML 给已修发现项加删除线**（见上「已修补 / 已修复删除线」）；**默认不 commit**（用户要求除外）。DSH Daily 同样执行本段，不得再以「只写日报」为由跳过当场修补。

## 红线

- 未校验 diff 非空就派审查子代理 / 跑 OCR → 禁止。diff 为空但旧报告存在时，只复查旧 bug、不派子代理。
- OCR 与 Standards **串行等待**（应同轮启动）→ 禁止。
- 未经用户要求，不 commit、不 push。
- 大规模自动改码、无记录修补 → 禁止。
- 当场修补已完成，但 HTML 未给对应发现项加删除线 → 禁止。
- 同日 Daily 另写 `-2`/`-3` 或第二份 HTML → 禁止。
- 同一需求另写第二份 `review-*.html` → 禁止。
- 复跑未读旧报告、未复查旧 bug 是否已修复 → 禁止。
- 旧报告中的 bug 已修复，但未加删除线 → 禁止。
- 域内 review 未做 **§gw_plan + §gw_test** → 禁止。
- OCR 成功仍派 Bugbot/go-reviewer（无用户 `全量`/`含 bugbot`）→ 禁止。
- 把 OCR JSON / git diff hunks 贴进对话 → 禁止。
- 域内审查未做 §gw_plan + §gw_test → 禁止。
- 域内未做 **S0/S1 用例行 Hard 核对** → 禁止标 review ✅。
- OCR 成功却 **省略或缩写 §Standards** → 禁止。
- 子代理读整份 code-review/SKILL → 禁止。
- 审查完成却未写配对 `.md` + `.html`（用户已声明不落盘除外）→ 禁止。
- 域内仅有 `review-*.md` 无同名 `review-*.html` → 禁止标 review ✅。
- review html 与 md 结论/条目不一致 → 禁止。
- 派发 go-reviewer / Standards / Bugbot 时指定 Other Models 或非 `inherit` 模型 → 禁止。
- HTML/MD「产出人」写成 `Cursor gw_*` 或模型名 → 禁止。

## 例外通道（非默认）

与 `gw_pipeline` / `PIPELINE_CHECKLIST` 一致；须用户或 pipeline **§05** 出现关键词：

- **`全文 HTML`**：域内 review html 可与 md 等长（该轮）。
- **`全量 review`** / 用户说法：OCR 成功后仍派 **go-reviewer**（Bugbot 仍默认关，除非 `含 bugbot`）。
- **`含 bugbot`**：按 review-bugbot 派发。

未出现关键词 → OCR 成功则 **跳过 Go/Bugbot**；Standards **仍全量**。

## 触发示例

- `/gw_review` → 默认 branch + 当前仓库根。
- `/gw_review 未提交` → uncommitted。
- `/gw_review since origin/main` → since 模式。
- `/gw_review commit 3df7661` → 仅该 commit。
- `/gw_review doc/season/mission_play` → 域内 + plan/test 覆盖节。
- `gw_review 含 bugbot` → OCR 之外另派 Bugbot。
- `gw_review 全量` → OCR + Go + Standards。

## 项目附加说明

`code-review/references/projectbreak.md` 要点由编排者写入 Standards brief（见 §F），子代理勿再 Read 文件。

## SkillManager

- 真源：`E:\selfwork\skills-library\skills\gw_review`
- Preset：**24 gw**（评审 + Go 模式 + 调试闭环）；在 SkillManager 中 deploy 到 `cursor` / `qoder` 后，`~/.cursor/skills/gw_review` 为指向中央库的 junction。