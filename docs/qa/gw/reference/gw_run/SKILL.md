---
name: gw_run
description: Runs ProjectBreak module tests (go test + mod_test via scripts/test/run_module_tests.sh) from a mod name, doc domain, Fxx, or case ID; captures output into run HTML/Markdown and backfills gw_test automation fields when evidence exists. Use for /gw_run, 跑测试/执行用例/回填自动化, or after gw_code to verify and update test reports.
disable-model-invocation: true
---

# GW Run（执行测试 → 报告 → 可选回填 gw_test）

有 .gw/manifest.json 的需求域先读 ../gw_pipeline/REPORT_RULES.md 的「当前报告的统一数据契约」。当前数据按 CURRENT.md 的 ID 定位，与五页 HTML 同源生成。下文旧模板的等长、同文、章节编号和样式要求仅用于核对信息覆盖，保留现有页面设计。

### 客户端回包和服务端日志独立验收

运行 mod_test 之前核对已部署版本、隔离账号及环境，记录对应服务日志起点。运行后按本次角色与请求顺序对照响应类型、业务码、数量、关键字段、双方读回以及 Game 发送记录。拒绝、部分成功必须匹配日志级别、操作、对象、原因、错误码和条数。仅有退出码或日志关键字不算通过。缺日志、轮转、缺角色、过期证据应阻塞验收，报告分别显示客户端与日志状态，禁止归档凭据和完整玩家数据。

本机 personal Friend 使用 python -B scripts/gw/check_friend_gate.py --prefix <独立账号前缀>，后缀 1 到 3 已解锁、无关系和来件。检查 manifest.gate_scenarios 全部覆盖，保留 .gw/report.json 的 gate 索引。另跑单人 -run friend -suite 与自动化、竞态回归。仅在命中当前构建并核对双方结果后更新报告。

## 统一验收入口（域内首次、单独执行和续跑）

本阶段必读 [STAGE_CONTRACTS](../gw_pipeline/STAGE_CONTRACTS.md)、[RESUME_RULES](../gw_pipeline/RESUME_RULES.md)、[PROJECT_CONSTRAINTS](../gw_pipeline/PROJECT_CONSTRAINTS.md)、[REPORT_RULES](../gw_pipeline/REPORT_RULES.md)、[COVERAGE_RULES](../gw_pipeline/COVERAGE_RULES.md)、[EVIDENCE_RULES](../gw_pipeline/EVIDENCE_RULES.md)。

服务根先执行 `python -B scripts/gw/resolve_resume.py <域> verify --json`，先归档未处理意见。优先未命中、失效、失败和受影响用例，区分模拟与真实环境并保存执行证据。 每次单独执行或续跑均执行 python -B scripts/gw/resolve_resume.py <域> delta，即使仅修报告或业务仍阻塞，也要按 REPORT_RULES.md 补齐缺页、缺章、原文、复用说明及关联，检查 HTML 验收结果。以下模板中的状态行仅是声明。完成条件、补充归档、无变化快路径以统一验收契约为准。

**阶段报告要求**。从实际 JSONL 日志统计每个包的通过、跳过与耗时，分别记录普通、定向 race、整包 race。记录执行环境、命令、集群范围、失败或跳过原因和完整日志。功能边界、命令预算和真实性能指标分开，未测不填零。保存上轮可比较的真实日志。


**域内 GW-EVIDENCE**。按[五阶段工程证据](../gw_pipeline/GAME_HOTPATH_CONSTRAINTS.md)末节格式执行。在 run Markdown 关联本轮 GW_GO_LOG 日志，核对必测项、拓扑、真实计数与预算，跳过、缺测或超限不得 PASS。

**工程验收**。涉及 Game 数据、协议、并发、批量或外存时，执行前读[共享约束](../gw_pipeline/GAME_HOTPATH_CONSTRAINTS.md)。分别报告编译、真实执行的用例、隔离外存、实际拓扑和联调结果。核实跳过、无测试、过滤未命中、缓存结果和工具退出码，记录关键预算实测值。域交付必须有同名 md/html，Markdown 唯一状态行 `<!-- gw:run PASS -->`。必测未跑写 BLOCKED，局部通过写 PARTIAL，断言失败写 FAIL。说明受阻范围并继续可做项。


在 **gw_test** 已落用例与 `gw_test-run` 参数块的前提下，按**模块名**或**用例/功能 ID**拉起 **单测 + mod_test**，落盘**执行报告**，并按实测结果**可选回填** README / `test-*.html` 的自动化列（不代替 gw_code 写测试代码）。

不 commit。全程中文。仓库根默认 `server/projectbreak`（`go.mod` 所在）绝对路径。

## 输入解析（必做）

用户参数**只给一个主键**（可多词合并为一个字符串）。按下列顺序判定：

| 输入形态 | 示例 | 动作 |
|----------|------|------|
| **mod_test 模块名** | `shop`、`guild`、`gacha`、`wheel` | `bash scripts/test/run_module_tests.sh -suite <mod>`（脚本会补默认相关 `go test` 包） |
| **域路径** | `season/mission_play`、`doc/season/shop_bundle` | 规范为 `doc/<大模块>/<小模块>` → `--from-doc` |
| **用例 ID**（域内前缀，全局唯一） | `SM-N-01`、`SS-S-01` | 在 `doc/**/README.md` grep 该 ID → 定域 → 读表行 / 追溯矩阵 / `gw_test-run` |
| **功能点 Fxx** | `F05` | 若 grep 多处命中 → **只问用户域**；唯一命中 → 定域，取追溯矩阵对应用例 ID |

禁止未解析域就对裸 `F01` 开跑（多域会撞号）。

## 前置

1. **文档**：目标域存在 `README.md`；跑 `--from-doc` 时必须有 `<!-- gw_test-run -->` 块（gw_test 产出）。仅模块名且无文档映射时，可只跑 mod，但报告须注明「无域文档」。
2. **环境**：Gate 已起（`gw_test-run` 默认 `ip: 127.0.0.1:11004`）。未起则报告 §环境 记失败原因，不编造通过。
3. **工具**：`scripts/test/run_module_tests.sh`（须在仓库根；Windows 用 **Git Bash**）。`mod_test` 构建：`go build -tags debug -o mod_test ./cmd/mod_test`（与 `run_module_tests.sh` 的 `build: true` 一致）。
4. **摸底**：README **代码摸底摘要** + `gw_test-run` 参数块 + 用例表自动化列；执行用例无需重新摸底，诊断代码时遵守索引优先。

## 流水线

```
- [ ] 1 解析目标 → doc 域、mod、单测 pkgs/run、mod_test -run/-suite/-flow
- [ ] 2 组装并执行 run_module_tests.sh（保存完整 stdout/stderr）
- [ ] 3 落盘 run 报告（域交付 HTML + 同名 .md 摘要）；HTML 每节含空 `gw-user-note`（`data-gw-skill=gw_run`）
- [ ] 3b resume：消化 note（补跑范围）后归档后重生成（`HTML_USER_NOTES.md`）
- [ ] 4 若用户要求或管线约定：按实测回填 gw_test 文档（仅证据充分项）
```

### 1 命令组装

**优先**（有 `gw_test-run`）：

```bash
cd <仓库根>
bash scripts/test/run_module_tests.sh --from-doc doc/<大模块>/<小模块>
```

**覆盖规则**（用户显式参数或按用例收窄）：

| 收窄目标 | 追加示例 |
|----------|----------|
| 单 mod | `-suite shop` / `-run shop/Case名` |
| 单测正则 | `--go-run 'TestSM\|CheckBundle'` |
| 仅单测 / 仅 mod | `--skip-mod` / `--skip-unit` |
| 缺二进制 | `--build` |

**按用例 ID**：从 README 表取「测试函数 / mod_test」列；若已填 `TestXxx` → `--go-run TestXxx` 或 `go test -run`；若 `mod_test` case 名 → `-run <mod>/<case>`；若仍为 `待 gw_code` → 报告标 **未自动化**，脚本侧用 `gw_test-run` 的 `run`/`mod` 做**尽力**回归（并在报告写明「设计用例未绑定具体测试名」）。

**多模块**：与脚本一致，用 `-suite guild shop` 或 `-run a,b -suite`，勿与 `-flow` 混 batch 误用（见 `cmd/mod_test/run_targets.go`）。

### 2 执行与采集

- 执行完整命令；退出码非 0 → 报告结论 **FAIL**，仍落盘日志。
- 采集：命令行、起止时间、Git 短 SHA（可选）、单测通过/失败列表、mod_test 场景结果。
- **协议 trace**：在 `logs/run.log`（`mod_test` + `config/local/log.xml`）；报告可写「grep `\[shop\]` logs/run.log」指引，勿把整份 body 塞进 HTML。

### 3 报告落盘

体例见 [RUN_TEMPLATE.md](RUN_TEMPLATE.md)。

- **路径**：`doc/<大模块>/<小模块>/run-<REQ-ID>-<reqSlug>-<YYYYMMDD>.html`（与 README 同目录；同日多次加后缀 `-2` 或时间 `run-YYYYMMDD-HHMM.html`）。
- **CSS**：`../../_report/report-moduleboard.css`，随后加载 report-checkup.css，使用 doc/_report/checkup.html 并按 REPORT_RULES.md 生成当前验收视图。
- **meta-row**：产出时间、产出人、工具 `gw_run`、域、输入参数（模块名 / 用例 ID / Fxx）。**产出人** = `git config user.name`（空则最近 commit `%an`），禁止 `Cursor gw_run`。配对 md 同样填写。
- **§00** 链 README、`test-*.html`、`gw_test-run` 参数快照。
- **§01** 摘要：PASS/FAIL、单测/mod 各几通过几失败。
- **§02** 执行的命令（可复制重跑）。
- **§03** 失败项表（包、测试名、mod_test target、首行错误）。
- **§04** 用例覆盖对照（请求的 ID/Fxx → 实际跑到的 Test*/mod_test → 结果）。

域交付须写与 HTML 同名的 Markdown，含状态行和 §01–§03 摘要，供 diff/日报引用。

### 4 回填 gw_test（可选，有证据才改）

**不**在本 skill 写 `*_test.go` / 扩 mod_test。仅当本次命令**明确跑到**某自动化且**通过**：

| 文档位置 | 回填内容 |
|----------|----------|
| 用例表「自动化状态」 | `已自动`（go test）/ `半自动`（mod_test 命令） |
| 追溯矩阵「测试函数 / mod_test」 | 填本次实测函数名或 `-run` 目标 |
| 「覆盖地图」`自动化覆盖` 列 | `已自动` / `半自动` / `手工` / `阻塞` |
| 「覆盖度摘要」 | 按已自动 / 适用总数计算自动化率，半自动、手工及本轮通过率单列（与 test HTML KPI 一致） |
| `test-*.html` | 同步 KPI 色块与 §02 覆盖表（不删 gw_test 原文，只更新自动化相关列） |

仍失败或未执行的行保持 `待 gw_code` / 原状态。用户说「只跑不回填」→ 跳过 §4。

失败时：在 README「推荐执行方式」下可加一行 **run 记录**（日期 + FAIL 链接），勿改通过状态。

## 红线

- 无 gw_test 用例文档就跑并声称覆盖 Fxx → 禁止（先 `@gw_test` 或仅 mod 冒烟并标注）。
- 未执行脚本就填「已自动」→ 禁止。
- 修改业务代码冒充测试通过 → 禁止（修代码用 `@gw_code`）。
- run 报告放进 `reports/` 或单层 `doc/<slug>/` → 禁止（两层域目录）。
- 裸 `Fxx` 多域命中不澄清就开跑 → 禁止。

## 管线位置

```text
gw_plan → gw_test → gw_code → gw_review
    ↓
gw_run（本 skill：审后再跑 + run 报告 + 可选回填）
    ↓
gw_pipeline 成对总报告 pipeline-*.md|html（§05 执行记录 · §07 改动总结 · §04 待解决）
```

## 触发示例

- `/gw_run shop`
- `/gw_run season/mission_play`
- `/gw_run SM-N-01`
- `/gw_run F05 season/shop_bundle`
- `gw_run 跑 shop 单测并回填 test html`