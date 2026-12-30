---
name: gw_test
description: Produces multi-direction test cases (N/S/E/P) with Req/Res expected fields and debug/info log key-values, plus run params for scripts/test/run_module_tests.sh. Writes paired Markdown tables and HTML reports—no Go unit or integration code. Use when the user runs /gw_test, asks for 测试用例/覆盖地图/风险清单, or case design before gw_code TDD. Merges lemon-checkpoints, qa-architect test thinking, and ITEM/POINT plus equivalence/boundary design.
---

# GW Test（文档 → 用例 · 不写测试代码）

首跑和增量均必须读取并执行 [gw_test_scenario](../gw_test_scenario/SKILL.md)。逐项推导十类场景，跨角色状态变化必须有连续操作及旧请求验证，单步覆盖不足以签核。

有 .gw/manifest.json 的需求域先读 ../gw_pipeline/REPORT_RULES.md 的「当前报告的统一数据契约」。当前数据按 CURRENT.md 的 ID 定位，与五页 HTML 同源生成。下文旧模板的等长、同文、章节编号和样式要求仅用于核对信息覆盖，保留现有页面设计。

## 统一验收入口（域内首次、单独执行和续跑）

本阶段必读 [STAGE_CONTRACTS](../gw_pipeline/STAGE_CONTRACTS.md)、[RESUME_RULES](../gw_pipeline/RESUME_RULES.md)、[PROJECT_CONSTRAINTS](../gw_pipeline/PROJECT_CONSTRAINTS.md)、[REPORT_RULES](../gw_pipeline/REPORT_RULES.md)、[COVERAGE_RULES](../gw_pipeline/COVERAGE_RULES.md)。

服务根先执行 `python -B scripts/gw/resolve_resume.py <域> verify --json`，先归档未处理意见。核对风险维度和状态迁移，补失败恢复、历史问题和新增断言。 每次单独执行或续跑均执行 python -B scripts/gw/resolve_resume.py <域> delta，即使仅修报告或业务仍阻塞，也要按 REPORT_RULES.md 补齐缺页、缺章、原文、复用说明及关联，检查 HTML 验收结果。以下模板中的状态行仅是声明。完成条件、补充归档、无变化快路径以统一验收契约为准。

**阶段报告要求**。逐用例补齐前置条件、操作、业务结果、副作用、恢复和环境。风险矩阵逐格核对断言，映射通过、服务端断言、Mock、真实环境分列。仅在逐项核实当前执行日志后记录 verified 与 verified_build，禁止把整个风险行染绿。


**域内 GW-EVIDENCE**。按[五阶段工程证据](../gw_pipeline/GAME_HOTPATH_CONSTRAINTS.md)末节格式执行。沿用 plan 路径，在 README 将并发、重复、失败恢复和预算断言关联用例 ID，逐项解释不适用原因并明确单测包。

**工程验收**。涉及 Game 数据、协议、并发、批量或外存时，执行前读[共享约束](../gw_pipeline/GAME_HOTPATH_CONSTRAINTS.md)。从 §4c 的预算和失败不变量反推能使错误实现失败的用例。每个高风险项标明实际入口、前置状态、并发或故障触发、可观察断言和执行层级。仅有 Req/Res 示例、日志关键词、辅助函数测试不能算覆盖主路径。


从 **gw_plan** 的 `doc/<大模块>/<小模块>/` 产出：**测试用例**（N/S/E/P）、**TDD 生成指引**（红绿顺序、建议 `Test*`/mod_test Case、日志 seam）、风险清单与**用例设计级**覆盖地图。每条用例写清 **Req / Res 预期** 和 **日志可能值**；给出一键脚本参数（`run_module_tests.sh`）。**不**填写自动化覆盖率——该由 **gw_code** 实现后回填。

目录约定与 gw_plan 相同：两层 `doc/<大模块>/<小模块>/`；HTML 与 `README.md` 同目录，**禁止** `reports/`。例：赛季关卡 → `doc/season/mission_play/`。

**不**写 `*_test.go`、不扩 `proto_test_client` / `mod_test`、不加业务 `DebugKv`——自动化与 TDD 由 **gw_code** 按用例 ID 完成。仓库脚本 `scripts/test/run_module_tests.sh` 只消费本 skill 写出的参数，本 skill 不改脚本。当前 Windows 环境可执行 `go test` / `go build`；bash 脚本可用 Git Bash。

不 commit。全程中文。用例写回 `doc/`。

## 冲突裁决（本 skill 优先）

| 冲突 | 采用 |
|------|------|
| lemon-checkpoints 不写逐步用例 | 只用风险排序、执行清单、覆盖地图；逐步用例表由本 skill 写入分册 |
| QA 在 gw_plan 里被裁掉测试点 | 本 skill **要**用深度测试点、安全/性能；并进分册表格 |
| tdd / golang-testing | **不调用**写码；仅在用例表写清 Req/Res/日志 seam，供 gw_code 红绿循环 |
| ai-regression-testing | 修 bug 时只补**文档回归用例行**（预期行为）；会失败的 `go test` 由 gw_code 写 |
| 用户要「写单测/集成」 | 引导先完成本 skill 用例，再 `@gw_code` |
| 其他用例流程要写 `plan.md`、Excel、XMind、`output/` 或自有列名 | **落盘路径、N/S/E/P、Req/Res/日志、gw_test-run 仍以本 skill 为准**；场景清单写入本域 README |

## 前置

1. **仓库根**：默认 `server/projectbreak` 绝对路径。
2. **输入**（缺则停）：
   - `doc/<大模块>/<小模块>/README.md` + `requirements-source.*`（gw_plan）
   - 或用户给出的功能文档路径
   - 修 bug 模式：现象 / 用户描述（补回归**用例**行，不写测试代码）
3. **读入顺序**：README **策划特别注意（§4c）** → **代码摸底摘要**（实现态、已有文件）→ 功能点/协议/… → 「测试用例」表。**§4c** 中的存储/离线/并发/参考系统须在 **N/E/P** 类用例或预期中体现。**实现态=已有** 的 F：侧重回归/衔接新业务。
4. **摸底**（不改代码）：先读摘要，按缺口核实实际测试入口、依赖替身和可计数点。有索引先 CodeGraph。

## 流水线（止于文档）

```
- [ ] 1 风险清单与覆盖地图（lemon-checkpoints）
- [ ] 2 测试点（先 ITEM/POINT，再在同一 POINT 下铺等价类/边界/非法迁移，归入 N/S/E/P）
- [ ] 3 写回用例表（Req/Res/日志）+ 测试矩阵 + 覆盖自检（Fxx ↔ 用例）+ TDD 生成指引 + 覆盖度摘要（仅表头）
- [ ] 4 一键参数 + HTML 测试报告（与 README 信息一致，含 §11 TDD）
```

**本 skill 完成标准到步骤 4**。`@gw_code` 负责写测试/实现并**回填**用例自动化状态、覆盖地图「自动化覆盖」列、覆盖度摘要、追溯矩阵自动化列；同步刷新 `test-*.html` KPI/色块。

### 1. 风险清单与覆盖地图

**只读** `lemon-checkpoints/references/coverage-map.md` + `references/analysis-model.md`（**禁止**读 lemon `SKILL.md` 全文、demos、python 脚本）。S0–S3 / C01–C14 表头按这两份 references 落盘。

产出写入 README「风险执行清单 / 覆盖地图」节：

- S0–S3 执行清单
- 覆盖地图 C01–C14：**两列** — `用例设计`（已设计/待补充/不适用）+ `自动化覆盖`（本阶段**全部** `待 gw_code`）
- 「覆盖度摘要」：只写表头与 `0` 占位，**禁止**写自动化率>0
- TDD 生成指引（见 TEST_TEMPLATE）
- 待确认列表

完成标准：每条功能点落在风险项上；S0 含安全、资损、历史数据。

### 2. 测试点

**增量**自 README（状态机、工程评审、待确认、风险 → 测试方向）；**禁止**再读 qa-architect / plan-eng-review skill 全文。本步骤规则已写在本节。

设计顺序（必须）：

每个可独立完成的正常操作单列 N 用例。按角色走通从首次进入、查询到写入和重登的完整流程。接受与拒绝、设置与解除、单条与批量分别核对。逐步注明前置数据、请求字段、回包、双方可见结果、持久化与重试。按 F-ID 反查正常路径，不能仅用拒绝、越界、故障或性能测试代替成功流程。同步 README 矩阵、manifest 风险关联和 report.json 场景详情，未经执行不标通过。

1. **先拆场景**：ITEM 对齐 README 功能点 `Fxx`；POINT 对齐独立操作路径（前置、触发或业务规则不同才拆新 POINT）。同一 POINT 下的不同数据（如次数 0 / 上限 / 上限+1）**不得**拆成多个 POINT。
2. **再在同一 POINT 下铺等价类和边界**：每个有范围、长度或数量限制的字段，覆盖 **有效代表值、边界值、越界值**。
3. **状态非法迁移**：README 已有状态机时，N 覆盖合法迁移；**E/S 必须覆盖非法迁移**。
4. 再归入下面 N/S/E/P 四类。

四类（与 `doc/guild` 一致）：

| 类型 | 代号 | 必须考虑 |
|------|------|----------|
| 正常流程 | N | 主路径；外存与进程内缓存一致（见 `gw_pipeline/GAME_HOTPATH_CONSTRAINTS.md`）；跨人场景勿只靠改 `User` 断言 |
| 客户端安全 | S | 越权、伪造字段、非法 proto |
| 极值 | E | 0/上限、历史数据、合服 world |
| 性能 | P | 并发、Actor 邮箱、热点 |

**E 类**：必须对齐 README **「历史数据与刷新」**（旧档、跨天、`refresh_time`、刷新后互斥/限购）。有范围字段的边界/越界归 E；非法状态迁移归 E 或 S（越权、伪造前置归 S）。

完成标准：

- ITEM 对齐现有 Fxx，POINT 对齐独立操作路径
- 每功能点至少 1 条 N；有客户端入口则 S；有上限/状态/刷新节则 E；有并发/热点则 P
- 每个有范围的字段覆盖：有效代表值、边界值、越界值
- README 已有状态机时，E/S 必须覆盖非法迁移

### 3. 写回 doc 测试用例表

体例见 [TEST_TEMPLATE.md](TEST_TEMPLATE.md)。写入 **README.md 末尾「测试用例」**（不按域拆测试分册）。

每条用例必须填：

| 列 | 要求 |
|----|------|
| **Req** | 消息名 + 关键字段和值。例：`CSBuyGoodsReq goods_id=90001 count=1`。无客户端入口写 `—`（纯函数/配表） |
| **Res预期** | 成功：消息名 + 关键字段。失败：`SC*Res` + `ErrCode_*` + 是否改存档。例：`SCBuyGoodsRes goods_id=90001 bundle_goods=子包`；失败 `ErrCode_ResourceCannotBuy`，`goods_infos` 不变 |
| **日志** | 级别 + `msg` + 关键 kv 的**可能值**。例：`ErrorKv msg=已单独购买其中礼包，无法打包购买 uid=<uid> bundleGoodsId=90001 goodsId=<子包> buyCount>=1`。无现成日志则写「待 gw_code 补 DebugKv」并给出期望键值，**本 skill 不加日志代码** |
| **预期** | 业务结果一句话，须能被 Res/日志/存档核对 |

规则：

- 已有表：补行、补 Req/Res/日志列、更新预期；不删有效旧用例。
- ID：域 README 元信息「用例 ID 前缀」（如 `SS-N-01`）；表须含 **`Fxx` 列**。
- 同步 README **追溯矩阵**：服务端 F 行填对应用例 ID。
- **自动化状态**：新建用例默认 **`待 gw_code`**（或 `待 gw_code·P0`）；**禁止**填 `TestXxx` 函数名。
- 同次写 README「推荐执行方式」里的 **gw_test-run 参数块** 与一键命令（见下）。
- 同次写同目录 `test-<REQ-ID>-<reqSlug>-<YYYYMMDD>.html`（REQ/`reqSlug` 见 `doc/_registry/requirements.yaml`）。
- **落盘前**做一次 **Fxx ↔ 用例缺口检查**，把覆盖自检表写入 README（体例见 TEST_TEMPLATE）。有缺口先补用例；无法补的写入「测试待确认」并在自检表标明。

完成标准：步骤 2 的测试点均有 ID；每条有 Req/Res预期/日志；覆盖自检表已落盘且无未解释缺口；参数块可被脚本读取；HTML 已落盘；**仓库无新增测试代码**。

## 一键参数（gw_test 必须给出）

在 README「推荐执行方式」写入下面注释块（脚本 `--from-doc` 读取）。`pkgs` / `run` 按摸底填写；实现尚未落地时仍写**预期包路径**，`run` 用用例 ID 前缀（如 `TestSS`），并注明「gw_code 后生效」。

```markdown
## 推荐执行方式

<!-- gw_test-run
domain: season/shop_bundle
mod: shop
suite: true
pkgs: ./servives/game/domain/entity/user_main ./servives/game/domain/player_actor/handler/shop
run: TestSS|CheckBundle|BuyShop
account: modtest
world: 1
ip: 127.0.0.1:11004
continue: true
build: true
-->

一键（须 Gate 已起；当前 Windows 环境可执行）。脚本会**同时**跑参数块里的相关 `go test` 和对应 `mod_test` 命令：

    bash scripts/test/run_module_tests.sh --from-doc doc/season/shop_bundle
    bash scripts/test/run_module_tests.sh -suite shop
    bash scripts/test/run_module_tests.sh -run shop -suite
    bash scripts/test/run_module_tests.sh -suite guild shop wheel
```

参数含义：

| 键 | 含义 |
|----|------|
| `domain` | `doc/<大模块>/<小模块>` 相对路径，如 `season/shop_bundle` |
| `mod` | `mod_test` 模块名（`shop`/`guild`/`gacha`/`wheel`…）；无模块则留空并 `skip_mod: true` |
| `suite` | `true` 时 `-suite` 跑该模块全部 Cases |
| `case` | 单 Case 名，对应 `-run <mod>/<case>` |
| `flow` | 自定义 `-flow` 序列 |
| `pkgs` | 相关单测包，空格分隔 |
| `run` | `go test -run` 正则 |
| `account` / `world` / `ip` | 传给 mod_test |
| `continue` | mod_test `-continue` |
| `build` | 缺二进制时 `go build -tags debug -o mod_test ./cmd/mod_test` |
| `skip_unit` / `skip_mod` | 只跑一侧 |

回复里列出同一条一键命令和参数表。

## HTML 报告（默认与 Markdown 成对）

- **基座**：使用 `doc/_report/checkup.html`，按 `doc/_report/CHECKUP.md` 填写。依次加载 `report-moduleboard.css`、`report-checkup.css`，保留模板编号高亮脚本。
- **路径**：`doc/<大模块>/<小模块>/test-<REQ-ID>-<reqSlug>-<YYYYMMDD>.html`（与 README 同目录）
- **MD 真源**：用例四类表、追溯矩阵、TDD 指引、gw_test-run **全文在 README**。
- **HTML**：meta-row、KPI、§00 链 README 测试节锚点、**gw_test-run 参数块全文**；§01–§11 **全表与 README 信息一致**（禁止摘要表替代全表）。每节 `mod-b` 开头必须写 **用途 / 含义**（这段给谁看、列怎么读、读完能判断什么）。每 `section.mod` 带 **`gw-user-note`**（`data-gw-report=test`，`data-gw-skill=gw_test`，见 `HTML_USER_NOTES.md`）。
- **侧栏目录**：每个 `<a>` **只写纯文本**（如 `§11 TDD 生成指引`）。**禁止**把 `<p>`、表格、`table-scroll` 或 §11 正文塞进 `<a>` / TOC `<li>`，否则目录会挤成窄列。
- **末端附录 §12**：把 README「测试用例」四类表 **原文**（Markdown 原表）贴进 HTML，便于对照复制；§05–§08 仍保留 HTML 全表。

**resume**：消化 test html 内补充（缺场景、缺用例 ID 等）→ **补 README 用例表 / 矩阵 / gw_test-run** → 重生成 test html，归档已处理意见。
- **meta-row 必填**：产出时间、产出人、工具 `gw_test`、域。**产出人** = `git config user.name`（空则用最近 commit `%an`）。禁止写 `Cursor gw_test`、模型名或子代理名。
- **KPI 示例**：用例总数、N/S/E/P 各向数量、待 gw_code 条数、高风险项数
- **章节**：§00–§12 同 [TEST_TEMPLATE.md](TEST_TEMPLATE.md)；另 **§11 TDD 生成指引**、**§12 测试用例原文附录**；§02 含**用例设计/自动化覆盖**两列；可选 §覆盖度摘要（占位）
- README 须同步 **`## 测试矩阵（F × N/S/E/P）`** 与 **`## 覆盖自检`** 节；test HTML 同步覆盖自检表（表短，禁止省略）

## 红线

- 没有 gw_plan 等价文档就写用例 → 禁止。
- 用例缺 Req、Res预期或日志可能值 → 禁止。
- 未拆 POINT 就把同一场景的等价类/边界拆成多条主场景 → 禁止。
- 落盘前未做 Fxx ↔ 用例缺口检查、或未写覆盖自检表 → 禁止。
- 未写 `gw_test-run` 参数块与一键命令 → 禁止。
- 在本 skill 内新增或修改 `*_test.go`、`proto_test_client`、`mod_test`、业务 `DebugKv` → **禁止**。
- 自动化状态写成「已自动」且仓库尚无对应测试 → 禁止。
- lemon Excel / `output/` 当交付 → 禁止。
- 落盘却未在同目录写配对 `test-<REQ-ID>-<reqSlug>-*.html`（用户声明不落盘除外）→ 禁止。
- 已登记 REQ 却用 `test-YYYYMMDD.html` 无 REQ 前缀 → 禁止。
- 写入单层 `doc/<slug>/` 或 `reports/` 子目录 → 禁止。
- test HTML 缺 meta-row 或仅摘要、缺策划/规划链接 → 禁止。
- test HTML 某节无用途/含义说明、目录 `<a>` 含表格、或缺 §12 测试用例原文附录 → 禁止。
- HTML/MD「产出人」写成 `Cursor gw_*` 或模型名 → 禁止。
- 本 skill 只写用例文档；真正跑测试由 gw_code 在当前环境执行。

## 管线位置

```text
gw_plan → doc/<大模块>/<小模块>/
    ↓
gw_test → 用例表（Req/Res/日志）+ 一键参数 + 风险/覆盖（本 skill，仅文档）
    ↓
gw_code → 红（测试代码）→ 绿（实现）→ 自检 + 回写用例自动化状态
    ↓
gw_review
```

## 触发示例

- `/gw_test doc/season/shop_bundle`
- `gw_test` 根据刚写的 gw_plan 补用例
- `gw_test 回归用例`（只补 doc 表一行，代码交给 gw_code）
- `gw_test 给出 shop 模块一键参数`
- 用户说「写测试用例 / 覆盖地图 / 风险清单」（**不说**写单测时默认本 skill）
