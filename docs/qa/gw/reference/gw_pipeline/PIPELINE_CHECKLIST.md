# GW Pipeline 门禁与产物（审计用）

域根：`doc/<大模块>/<小模块>/`（两层）。须有 `requirements-source.*` 且 **REQ-ID 已入** `doc/_registry/requirements.yaml`。**顺序**：plan → test → code → **review** → **run** → **pipeline 总报告**。

## 首跑必须跑满（Hard）

首跑收口和续跑均执行域探针，记录退出码及[五阶段工程证据](GAME_HOTPATH_CONSTRAINTS.md)的路径、预算与实测差异。退出码 2 缺历史证据、1 校验失败均不可标完整交付。退出码 0 仍须核对当前 diff、实际拓扑、联调断言及不适用理由。

| 检查 | 未过则 |
|------|--------|
| `first_run` 已执行 **gw_code** 一轮（有实现记录 + 域内相关 diff，或 code **FAIL** 写清阻塞） | **不得** pipeline 收尾 |
| 已落 **review-*.md|html**（code 有改动时） | review N/A 仅限 **无 code diff** |
| 已 **尝试 gw_run** 并落 `run-*.html`（**PASS / FAIL / BLOCKED(env)**）+ §04 环境项（若有） | 禁止 SKIP；BLOCKED(env) 可生成报告，交付仍受阻 |
| §05 含 plan/test/code/review/run/pipeline **六 skill 行**；code/review/run 记录实际结论，**非**编排者 SKIP | pipeline **不得 ✅** |
| 用户 **未**说「只到 test/code」 | test 后停 = **违规** |

票未做完可进 §04；**不能把整段 code 跳过**。

## 质量锚点（Hard · 省 token 前提）

| 锚点 | 检查 | 未过则 |
|------|------|--------|
| **代码摸底摘要** | §4b 每 **Fxx** 有 **实现态** + 路径/符号；**已有模块与文件清单** | **plan 不得 ✅** |
| **策划特别注意 §4c** | 原文有则表齐全（出处·工程约束·参考实现·Fxx）；无则标明，仍按风险填写工程验证；plan html `#c-special-notes` | **plan 不得 ✅**；test/code/review **须先读** |
| **实现态一致** | gw_code **实现记录** 与 §4b 一致；diff 未无关新建文件堆 | code/review 可拒 **平行重复实现** |
| **pipeline MD 真源** | `pipeline-*.md` 含 §04/05/07；html 由 md 同步 | **pipeline 不得 ✅** |
| **review MD 真源** | 域内 `review-*.md` 含 §Standards + §gw_plan + §gw_test | **review 不得 ✅** |
| **摘要 vs diff** | resume/code 后 §07 路径 ⊆ 摸底摘要覆盖 **或** §05 记「摘要未覆盖文件」+ 补 explore | 记 DRIFT，须补摘要或 +1 explore |

写得差的摘要 = 省 token 策略的全部损失；优先修摘要，不要默认回退「全文 Read 18 skill」。

## 例外通道（非默认 · 须登记）

用户指令 **或** pipeline/review **§05 备注** 显式出现下列关键词时，可走加重路径（仍不恢复 18 skill 整包 Read）：

| 关键词 | 允许加重 |
|--------|----------|
| `全文 HTML` | plan/test/review HTML 可与 README **等长复制**（该轮仅此域） |
| `全量 review` / `gw_review 全量` | OCR 外另派 **go-reviewer**（仍可跳过 Bugbot 除非 `含 bugbot`） |
| `含 bugbot` | 另派 Bugbot |

未登记关键词 → 按默认轻量规则；不得私自全文 HTML / 全量 Go。

## 工程验收

- [ ] 按 [CODEGRAPH.md](CODEGRAPH.md) 核实当前代码，按 [共享约束](GAME_HOTPATH_CONSTRAINTS.md) 比较 §4c 预算、测试、实际证据和失败路径。
- [ ] 核对 code、review、run 各自状态行与正文，未通过或缺少证据只更新报告，不标完整交付。probe 只验证清单覆盖的输入和可观测事件，仍需核对业务语义和遗漏依赖。

## pipeline 总报告（每轮 end）

| 产物 | PASS 条件 |
|------|-----------|
| `pipeline-*.md` | **真源**；§01+§02；§04；§05；§07（路径列表，无 diff hunks） |
| `pipeline-*.html` | 与 md **同基名**；由 md + `checkup.html`（按 doc/_report/CHECKUP.md 验收） 填入 §02–§07；§00 互链 md |
| README 管线行 | 链 pipeline html **与** md |

Hard：缺 **md** 不得标 pipeline ✅。resume 必须更新 §04/§02/§05/§07；html 与 md 信息一致（允许 TOC 版式差）。

**Hard · pipeline html 体量**：§01–§07 **须在 html 内展开**（记分表、§04 P 表、§05 记录、§06 门禁等）；**禁止**用「见 md 真源」占位替代整节（可仅 §05 省略中间行并链 md 全表）。体例对齐 `doc/season/mission_play` 同级 REQ-0002 pipeline。

**Hard · 单轮穷尽**：存在缺口或输入变化时 `gw_pipeline`（含 resume）在本会话内顺序执行：**probe → 文档补缺 → 穷尽 §04 的 gw_code → gw_review → gw_run → pipeline**；`resume#N` 仅审计编号，**禁止**拆成多轮「只做探针/只改 html」。

**Hard · §04**：责任 **gw_code** 的 P-ID → **同轮必跑 gw_code**；仅当用户收窄或 §05 登记阻塞可保留。责任 **gw_run** → 同轮必尝试。仅 probe + 改分数 → 禁止 pipeline ✅。

## intake

| Gate | 检查 |
|------|------|
| requirements-source | 存在；仅策划原文；UTF-8 LF |
| 目录 | 两层 `doc/<大模块>/<小模块>/` |

## gw_plan

| 产物 | PASS |
|------|------|
| README + plan-*.html | F/协议/任务票；**代码摸底摘要（Hard）** 每 Fxx 有落点；无完整测试节 |
| plan HTML | README 为编辑真源；HTML **含** §4b/§4c/功能点**索引+每 Fxx 卡片（描述·实现说明·限制）**/策划提取/协议/任务票 **全表** + 调用链（见 gw_plan） |
| 管线 | plan ✅ |

## gw_test

| 产物 | PASS |
|------|------|
| 用例 + gw_test-run + test-*.html | Fxx；自动化列待 gw_code |
| test HTML | **§00–§12 全 mod**（见 gw_test/TEST_TEMPLATE）：风险、C01–C14、F×NSE、追溯、四类用例、TDD、§12 附录；与 README **同文**；禁止简版 3 节 |
| 管线 | test ✅ |

## gw_code

| 产物 | PASS |
|------|------|
| 实现记录含 **实现态+复用文件**；Test*/mod_test | 「已有」复用或仅补测；「需业务对齐」在原符号改；S0 有自动化或阻塞说明 |
| 管线 | code ✅ |

## gw_review（须在 run 前）

| 产物 | PASS |
|------|------|
| review-*.md | **真源**；§gw_plan + §gw_test；**§Standards 全量**（OCR 成功也不省略） |
| review-*.html | 与 md 同步或 md 填模板；**域内 S0/S1 用例行必查**（README，对照实现）；plan/test html 仍可 KPI 抽检 |
| 域内 gw_test | **Hard**：风险清单中 **S0、S1** 每条对应用例行 **Req/Res/日志** 已核对（表内行或显式 N/A+理由） |
| 阻塞 | S0 已修或已进入 pipeline §04 P-ID |

Hard：**存在未登记 S0 High（业务）不得进入 gw_run**（用户书面豁免除外）。**review 完成不依赖 run 结果**。

| 管线 | review ✅ |

## gw_run（须在 review 后 · env 不阻断后续）

| 产物 | PASS / BLOCKED |
|------|----------------|
| run-*.md\|html | §01 **PASS / FAIL / BLOCKED(env)**；§02 命令与阻塞原因 |
| 管线 | run ✅ 仅当 PASS；**BLOCKED(env)** → run 行 **🟡** + §04，**仍允许** pipeline 更新 |

**BLOCKED(env)**：jq/Gate/脚本/本机工具链 → §04 **P-run-***；**不得**因此拒绝执行 gw_review 或拖延 pipeline §05/§07（用户要求「run 无法执行不阻断 review 与后续」）。

## HTML 模块审阅补充（resume）

| 检查 | PASS |
|------|------|
| 每 `section.mod` 含 `aside.gw-user-note` + 空 `gw-user-note-body`（新产出） | 见 `HTML_USER_NOTES.md` |
| resume 前 | `extract-html-user-notes.sh`；合并 .gw/notes* 与未处理 N-ID |
| 消化后 | README/MD 已更新；§05 记录 N-ID，已归档并验证，未完成意见保留 |

Hard：**note_count > 0 且未消化** 不得标对应阶段 ✅ 或结束 resume。

## 二次执行 probe（resume#N 入口）

编排者 **必须先** 跑探针再决定重跑哪些 skill（禁止直接改 pipeline 分数）：

| 平台 | 命令 |
|------|------|
| Linux / Git Bash | `bash scripts/gw/probe-pipeline-domain.sh doc/<大模块>/<小模块>` |
| Windows PowerShell | `.\scripts\gw\probe-pipeline-domain.ps1 -Domain <大模块>/<小模块>` |

探针退出码 0 表示当前清单、产物、声明、映射与证据匹配，1 表示存在阶段缺口，2 表示缺历史状态或结构化清单，须复核。按阶段处理后继续，不因非零码跳过其余检查。报告以最新修改的文件为准，必须同基名配对。旧域先读真实结论和未关项，再决定是否重跑。**FAIL** 须在 §05 有对应 skill 执行行。

| 位置 | Markdown 单独一行，只保留当前值 | 非通过值 |
|---|---|---|
| README 实现记录 | `<!-- gw:code PASS -->` | PARTIAL / FAIL / BLOCKED |
| review 摘要 | `<!-- gw:review APPROVE -->` | REQUEST_CHANGES / BLOCKED |
| run 摘要 | `<!-- gw:run PASS -->` | PARTIAL / FAIL / BLOCKED |

计划和用例同时检查所有权、风险维度、状态迁移与追溯，§4c 的业务语义需人工复核。修改结论时同步更新摘要及 HTML。

| 阶段 | 典型 FAIL |
|------|-----------|
| plan | 无 plan html 或 README 缺 §4b、功能点索引 |
| test | 无 test html；README 无用例表 / gw_test-run |
| code | 无实现记录；plan 未 §6c 回填 |
| review | 缺同名报告或审查未通过 |
| run | 缺同名报告或验证未通过。环境恢复后重跑原先受阻的验证 |

## DRIFT 快查

- run 在 review 之前执行
- 用户补充仍留在 html body 但 README 已声称消化
- README pipeline ✅ 但无 pipeline-*.md
- md 更新了 html 未同步（或反之）
- §04 与 review/run 原文矛盾
- 二次执行未追加 §05 / 未更新 §07
- 子阶段全文读了 18 skill 闭包

DRIFT → 更新总报告或重跑对应 skill。
