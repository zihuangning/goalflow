---
name: gw_pipeline
description: Orchestrates gw_plan → gw_test → gw_code → gw_review → gw_run for doc/<module>/<feature>, then writes a scored pipeline summary report (pending issues, stage scores) for resume/backfill. Use for /gw_pipeline, 功能交付管线, 二次执行, or .dsh/pipeline/build.yaml.
disable-model-invocation: true
---

# GW Pipeline（串联 gw_* · 总报告 · 首跑与补全）

gw_test 必须调用 [gw_test_scenario](../gw_test_scenario/SKILL.md)，gw_review 反查跨角色与连续迁移覆盖。沿用原五阶段和五页报告。

有 .gw/manifest.json 的需求域先读 REPORT_RULES.md 的「当前报告的统一数据契约」。当前数据按 CURRENT.md 的 ID 定位，与五页 HTML 同源生成。下文旧模板的等长、同文、章节编号和样式要求仅用于核对信息覆盖，保留现有页面设计。

## 统一验收入口（域内首次、单独执行和续跑）

本阶段必读 [STAGE_CONTRACTS](STAGE_CONTRACTS.md)、[RESUME_RULES](RESUME_RULES.md)、[PROJECT_CONSTRAINTS](PROJECT_CONSTRAINTS.md)、[REPORT_RULES](REPORT_RULES.md)、[COVERAGE_RULES](COVERAGE_RULES.md)、[EVIDENCE_RULES](EVIDENCE_RULES.md)。

服务根先执行 `python -B scripts/gw/resolve_resume.py <域> verify --json`，先归档未处理意见。按最早责任阶段重检，执行全部可补缺口。仅在阶段、证据和 HTML 都通过且无变化时结束。 每次单独执行或续跑均执行 python -B scripts/gw/resolve_resume.py <域> delta，即使仅修报告或业务仍阻塞，也要按 REPORT_RULES.md 补齐缺页、缺章、原文、复用说明及关联，检查 HTML 验收结果。以下模板中的状态行仅是声明。完成条件、补充归档、无变化快路径以统一验收契约为准。

**阶段报告要求**。核实五页的阶段重点和上轮变更。单独处理 pipeline 补充，不将其自动归给 plan。核对阶段阻塞、待验原因与下一步，仅链接到其他阶段的对应证据，不复制其他报告的目录或明细。验收五页的颜色、移动端、逐项补充与草稿恢复。


**域内 GW-EVIDENCE**。按[五阶段工程证据](GAME_HOTPATH_CONSTRAINTS.md)末节格式执行。首跑收口与续跑均执行域探针。五阶段记录或实测缺失、WARN、FAIL 均禁止标完整交付，按最早受影响阶段补证重验。

**工程验收**。涉及 Game 数据、协议、并发、批量或外存时，执行前读[共享约束](GAME_HOTPATH_CONSTRAINTS.md)。探针核对产物、映射、执行证据与指纹，业务语义仍需独立复核。先比较本轮用户补充、原文、当前 diff（含未跟踪）、§4c、用例及报告版本。前提变化或证据过期从最早受影响阶段重跑。缺关键证据、未关闭必须修复、未完成、实测失败或环境受阻都可出报告，但不得宣称完整交付或用得分抵消。只有本轮适用项证据齐全，code PASS、review APPROVE、run PASS 时才可标交付 ✅。旧报告缺状态先复核内容和时效，禁止只补标记。


按固定顺序驱动：

**gw_plan → gw_test → gw_code → gw_review → gw_run → 管线总报告**

（前步：`requirements-source`；可选 DSH `/team`；**顺序**仍是 plan → test → code → **review** → **run** → 总报告。**run 必须在 review 之后尝试**；但 **run 环境不可执行不得反过来阻断 review 或 pipeline 收口**——见下「run 环境 BLOCKED」。）

对齐 `.dsh/pipeline/build.yaml`。不 commit。全程中文。仓库根默认 `server/projectbreak` 绝对路径。

## Codegraph（子 skill 均须遵守）

技术摸底见 **[CODEGRAPH.md](CODEGRAPH.md)**（默认复用摘要，按风险补查）。编排者在 §05 记 explore 次数 / 无索引回退。

**Skill 读取（省 token）**：编排者**只 Read 当前阶段**的 `gw_<stage>/SKILL.md` + `CODEGRAPH.md` + `scripts/dsh/gw-skills-by-stage.list` 中该段子 skill（**禁止**全文读 5 个 gw_*，**禁止**读闭包 18 项）。子阶段执行时由对应 `gw_*` 自行引用子 skill。

**域路径**：`doc/<大模块>/<小模块>/`（两层）。**需求 ID**：仅 `requirements-source.*` 存在且已在 `doc/_registry/requirements.yaml` 登记的域；无则先走 gw_plan 登记，禁止无编号 pipeline。

## 质量锚点（Hard）

省 token **依赖**写好锚点；锚点差不得用「加长 Read」补救，须回修文档：

1. **README §4c 策划特别注意** + **§4b 代码摸底摘要**：特别注意逐条含存储与 **参考既有实现**；每 Fxx **实现态** 与已有清单；code **复用** 并在 MD/HTML 体现。
2. **plan HTML** 与 README 规划表同信息量；**test HTML 覆盖 §00–§12 的业务信息**（同 `example-test.html` / `gw_test/TEST_TEMPLATE`），禁止 3～4 节简版。
3. README 为编辑真源；**禁止** plan/test 仅链 MD 而无同级表。
4. **pipeline / 域内 review 的 `.md` 真源**；html 从 md 填模板，禁止只改 html。
5. resume 审计：§07 改动文件应被摘要覆盖，否则 §05 记缺口并回 gw_plan 补摘要或 `explore+1`（见 [CODEGRAPH.md](CODEGRAPH.md)）。

Hard 细则：[PIPELINE_CHECKLIST.md](PIPELINE_CHECKLIST.md)「质量锚点」。

## 例外通道（非默认）

仅当 **用户** 或 **§05 备注** 含关键词时启用加重路径（须在备注写明关键词）：

| 关键词 | 行为 |
|--------|------|
| `全文 HTML` | 该域 plan/test/review HTML 可与 README 信息一致 |
| `全量 review` | gw_review：OCR 外再派 go-reviewer |
| `含 bugbot` | 另派 Bugbot |
| `explore+1` + 理由 | 增量查证及原因，见 CODEGRAPH |

**不动**（与 token 无关）：`check-toolchain` / DSH 镜像、skill Git 真源 `.cursor/skills`、compose 挂载。

## 输入

| 参数 | 含义 |
|------|------|
| **域** | `season/mission_play`、`season/shop_bundle` → `doc/<大模块>/<小模块>/`（两层，非单层 slug） |
| **模式** | 默认：有 `pipeline-*.md` 或 `pipeline-*.html` 或管线未全 ✅ → **`resume`**；否则 **`first_run`** |
| **范围** | 可选票号 / `F05` / 用例 ID → 缩小 code / review diff / run |

## 模式

| 模式 | 行为 |
|------|------|
| **first_run** | **必须顺序跑满** plan → test → **code** → **review** → **run** → 管线总报告；仅当用户 **明文**「只到 test/只到 code」等才可提前停 |
| **resume** | **先读 `pipeline-*.md`** 的 §04/§02/§05/§07（**禁止**为 resume 读 pipeline html 全文）→ 审计门禁 → 只补缺口 skill → **更新成对总报告**（§05 追加、§07 仅路径列表无 diff hunks、分数、§04） |
| **resume · code 默认范围** | §04 仍有 **未闭环 code 票/ P-001** 时，**单轮 resume 的 gw_code 须从下一票起连续实现**，直至 **全部票完成** 或 **明确阻塞**（proto 未定、Gate 不可跑等写入 §04）；**禁止**只做首张票即结束 resume、或把 **code 标 PASS**。用户 **明文**「只做票 N」→ §05 备注 **用户收窄**，余票仍留 §04 |
| **异常公示** | 出现 **E-xxx INVALID SKIP**、**DRIFT**、**code PARTIAL/仅单票**、**策划能力未编码** → 必须在 **README 置顶「交付异常」**、pipeline **§03 异常公示**、pipeline html **`.pipe-alert`**（见 `report-moduleboard.css`）**大字可见**；禁止仅靠 §04 小字 |
| **review_only** / **run_only** | 仅当用户明确；run_only 仍须确认 review 无 S0 阻塞或用户豁免 |

## run 环境 BLOCKED（不阻断 review / 后续）

**含义**：缺 `jq`、Gate/mod_test 未起、脚本路径不可跑、仅 Windows 缺 bash 工具链等 → **跑不起来**，不是业务用例失败。

| 项 | 规则 |
|----|------|
| **gw_review** | **照常执行并完成**；结论与 run 无关。不得以「等 run 过了再 review」滞留。 |
| **gw_run** | 落 `run-*.md\|html`，结果写 **`BLOCKED(env)`** 或 **FAIL(env)** + 原因与手工替代命令；**禁止** SKIP。 |
| **§04** | 登记 **P-run-***（Med/Low）；责任 `gw_run` 或环境；**不**升级为阻塞 review/pipeline 的 S0。 |
| **§02 记分** | run 阶段可 **低分 / 权重按 N/A 计入综合分**（模板注明）；**综合分下降但不阻止**更新 pipeline md+html、README 管线行。 |
| **仍禁止** | review 未做就 run；review 未登记 S0 **业务** 高风险却标 review ✅（与 env 无关）。 |

用户明文「run 无法执行也不要阻断 review 和后续流程」→ 按上表执行，并在 §05 备注 **run 不阻断**。

## 执行顺序（禁止 run 在 review 前）

```
intake（requirements-source.*）
  → gw_plan
  → [可选 DSH /team · 仅 spec 争议时，默认跳过]
  → gw_test
  → gw_code
  → gw_review（域内 review-*.md/html；含 since/uncommitted 按 gw_review）
  → gw_run（review 已执行一轮后；**业务 S0** 未关闭则须先修复再跑验收，诊断测试可继续；**env 跑不了** → BLOCKED(env) + §04，**不阻塞**总报告）
  → pipeline 总报告 **md + html 成对**（本 skill 汇总；§05 执行记录 · §07 改动总结）
```

| 阶段 | 编排者 Read |
|------|-------------|
| plan | `.cursor/skills/gw_plan/SKILL.md` |
| test | `.cursor/skills/gw_test/SKILL.md` |
| code | `.cursor/skills/gw_code/SKILL.md` |
| review | `.cursor/skills/gw_review/SKILL.md` |
| run | `.cursor/skills/gw_run/SKILL.md` |
| 收口 | 本 skill + `PIPELINE_REPORT_TEMPLATE.md` |

每阶段开头写明：域、模式、门禁、**pipeline §04 相关 P-ID**、**Codegraph 预算已用/余量**。

## 首跑 checklist

```
- [ ] 0 intake
- [ ] 1 gw_plan → README + plan-*.html
- [ ] 2 gw_test → 用例 + gw_test-run + test-*.html
- [ ] 3 gw_code → TDD + 实现记录 + test 回填
- [ ] 4 gw_review → 域内 review 成对 md/html（先审再跑）
- [ ] 5 gw_run → run-*.html（可选回填 test 自动化列）
- [ ] 6 管线总报告 **pipeline-REQ-*-*.md + .html**（记分 + §04 + §05 + §07）
- [ ] 7 README 管线行含 plan/test/code/review/run/pipeline 链
```

**首跑完整流程（默认）**：`first_run` **不得**因需求规模大、票多、耗时而将 `gw_code` / `gw_review` / `gw_run` 标 **SKIP** 并结束。应：

1. **gw_code**：按 README 任务票 **从首张无阻塞票起连续执行**，直至本轮门禁（实现记录、S0 自动化或阻塞说明、config）满足验收且全部完成才标 **code ✅**；未做完标 PARTIAL 并列入 §04，但 **code 阶段须已跑过一轮**（有 git 改动与实现记录）。
2. **gw_review**：在 code 有 diff 后 **必须**落域内 `review-*.md|html`（默认识别 OCR/清单门禁）。
3. **gw_run**：review 无未关闭 **业务 S0/High** 后 **应尝试**并落 `run-*.html`；环境不可跑 → **`BLOCKED(env)`** + §04 **P-run-***，可照常生成 review 与 pipeline 报告，交付标受阻；**禁止** SKIP。
4. **gw_pipeline 总报告**：§05 须含 **六段 skill 各至少一行**；`code`/`review`/`run` 行为 **实际结论**，也可按实际写 PARTIAL、BLOCKED 或 REQUEST_CHANGES，禁止自创 SKIP（「工作量」「下轮再做」不是 SKIP 理由）。

**仅当用户明文**「只到 test」「不跑 code」等 → 可在该步停，总报告未执行阶段标 **N/A**（不是 SKIP），且 **README 管线不得标 code/review/run ✅**。

用户「只到 test」等 → 见上；**未声明则默认跑满**。

## 管线总报告（有变化时更新 · md+html）

体例：[PIPELINE_REPORT_TEMPLATE.md](PIPELINE_REPORT_TEMPLATE.md)。

- **路径**：`doc/<域>/pipeline-<REQ-ID>-<reqSlug>-<YYYYMMDD>.md|.html`（reqSlug/编号见 `doc/_registry/README.md`；**resume 覆盖更新同一对**）。
- **§02 记分卡** + **§01 综合分**（权重见模板）。
- **§04 待解决**：聚合 review / run / 门禁；**P-ID**、严重度、建议下一 skill。
- **§05 管线执行记录**：每个子 skill 结束写一行（时间、轮次、范围、结果、产物）；resume **追加**并记关闭 P-ID、分数 delta。
- **§07 改动总结**：**仅** commit 一行摘要 + `git diff --stat` / `status` **文件路径列表**（**禁止**在 §07 贴 diff hunks）。

**硬门禁**：**MD 为 pipeline 真源**；HTML 由 md 填 `doc/_report/checkup.html`，遵循 `doc/_report/CHECKUP.md` 和 `report-checkup.css`（§02–§07 与 md 一致，允许 html 侧栏 TOC 版式差异）；只改一侧 → 禁止；§05/§07 缺任一 → 禁止标 pipeline ✅。

**二次执行（默认 = resume）**：有变化或缺口时合并 §04、用户意见与自动检测结果；**必须按阶段重检并重跑缺口的子 skill**，最后 **成对**更新总报告。**禁止**仅改 pipeline §05/分数而不触发任何 `gw_*`。

## 单轮穷尽（用户默认 · 每条 pipeline 必遵守）

**原则**：存在缺口时，用户触发一次 `gw_pipeline`（含 first_run 收口、二次执行、resume）= **在本轮会话内尽可能修掉所有已知问题**（补文档、写码、复 review、试 run），而不是把 §04 拆成多轮「只做 probe / 只改表」。

| 类别 | 本轮必须做 | 仍可留 §04 的唯一理由 |
|------|------------|------------------------|
| §04 + probe **doc/env** | sync plan/test、run 报告、jq 等 | 已尝试仍 FAIL → §05 记证据 |
| §04 责任 **gw_code** | **连续 gw_code** 直至票完或 **明确阻塞**（proto 未定、依赖未就绪） | 用户明文收窄 scope；或阻塞已写 §05 **E-xxx** |
| §04 责任 **gw_run** | **尝试** Gate/脚本；落 run md+html | **BLOCKED(env)** 且已写 P-run + 操作说明 |
| §04 **产品待确认** | README 待确认行 + §04 S2 | 须产品答复，**不得**假装已修 |

- **`resume#N` 只是审计轮次号**（§05 追加），**不是**「本轮可以只做一半」的许可证。
- **禁止**「resume#4 只 probe、resume#5 再 code」式拆工；同一轮编排顺序固定：**probe → plan/test 补缺 → 穷尽 gw_code（§04）→ gw_review → gw_run → pipeline 收口**。
- 上一轮若违反本原则（例如只关了 P-003、未跑 gw_code），**下一次 pipeline 第一件事**是补跑漏掉的子 skill，再记新的 `resume#N`。

## 二次执行与缺口审计

按 [RESUME_RULES](RESUME_RULES.md) 执行。只读 verify 和报告校验均通过、意见及 §04 已清、无输入变化时直接结束。其余情况检查 §02/04/05/07、清单和当前 diff，按 [PIPELINE_CHECKLIST](PIPELINE_CHECKLIST.md) 对照五阶段生成待办。只重跑受影响项和缺口，记实际执行结果。

## 回填

- README **管线**：链 `pipeline-*.html` 与 `pipeline-*.md`。
- plan/test/review/run 互链；pipeline §00 链全部最新版；html §00 链 md 真源。
- pipeline HTML **顶部 `nav-mini` 与底部 footer** 必须能一跳打开 plan / test / review / run（及 README），避免来回点目录。
- 所有 gw_* HTML/MD 的「产出人」= `git config user.name`（空则 `%an`），禁止 `Cursor gw_*`。
- 派发审查子代理时 Task `model` 必须 `inherit`，禁止 Other Models。
- 关闭的待解决项：§04 删除线 + §05 记关闭轮次与改动（§07 可补路径）。

## 边界

- 本 skill：编排、记分、待解决聚合、总报告；不写业务码。
- gw_review / gw_run：专业审查与执行；结论汇入 pipeline §03–§04。

## 红线

- **run 在 review 前**（无用户明确豁免）→ 禁止。
- **二次执行 / resume** 只改 pipeline、不跑 **probe + 缺口的 gw_*** → 禁止。
- **§04 仍有责任 gw_code 的 P-ID**（非用户收窄、非已登记阻塞）却未在本轮执行 gw_code → 禁止标 pipeline ✅。
- 未审计就五段无差别全重跑（probe 全 PASS、§04 无该项、仍重写五份报告）→ 禁止。
- 无 **成对** pipeline md+html 却标 pipeline ✅ → 禁止。
- resume 不更新 §04/§05/§07/分数，或 md/html 不同步 → 禁止。
- plan ✅ 但 README **无合格代码摸底摘要** → 禁止进入 test（须回 gw_plan）。
- **未消化** HTML `gw-user-note-body` 就清空或标阶段 ✅ → 禁止。
- **first_run** 在 test 后直接写总报告、或对 code/review/run 标 **SKIP**（用户未要求提前停）→ **禁止**；须 `resume` 补 code → review → run。
- README **管线**标 `pipeline ✅` 但 **code/review 未各执行一轮** → 禁止（**run** 为 **BLOCKED(env)** 时只可标报告已生成，并登记 §04）。

## 触发示例

- `/gw_pipeline season/mission_play`
- `gw_pipeline resume`（读 pipeline §04 补 code+review+run）
- `gw_pipeline 二次执行，更新总报告打分`

## 附加资源

- [PIPELINE_CHECKLIST.md](PIPELINE_CHECKLIST.md)
- [PIPELINE_REPORT_TEMPLATE.md](PIPELINE_REPORT_TEMPLATE.md)
- `.dsh/pipeline/build.yaml`
- `scripts/dsh/gw-skills-by-stage.list`
- [HTML_USER_NOTES.md](HTML_USER_NOTES.md)