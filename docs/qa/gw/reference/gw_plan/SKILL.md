---
name: gw_plan
description: Turns策划原文 into function points (with line refs to requirements-source), client-facing proto Req/Res and field-level用途, change surface, spec, tickets, and engineering review in doc/<大模块>/<小模块>/README.md plus full plan HTML beside it. Use for /gw_plan, 需求文档, 功能点/改动面, or ProjectBreak feature docs. Merges codebase-design, qa-architect-requirement-specialist, code-explorer, to-spec, to-tickets, plan-eng-review.
---

# GW Plan（需求 → 功能点 / 改动面 / 文档）

涉及状态变化时按 ../gw_test_scenario/SKILL.md 的前五步输出角色、状态、守卫、提交点、合法及非法后继、旧快照、可达组合与不变量。对照协议标出未定行为，交给 gw_test 编号。

有 .gw/manifest.json 的需求域先读 ../gw_pipeline/REPORT_RULES.md 的「当前报告的统一数据契约」。当前数据按 CURRENT.md 的 ID 定位，与五页 HTML 同源生成。下文旧模板的等长、同文、章节编号和样式要求仅用于核对信息覆盖，保留现有页面设计。

## 统一验收入口（域内首次、单独执行和续跑）

本阶段必读 [STAGE_CONTRACTS](../gw_pipeline/STAGE_CONTRACTS.md)、[RESUME_RULES](../gw_pipeline/RESUME_RULES.md)、[PROJECT_CONSTRAINTS](../gw_pipeline/PROJECT_CONSTRAINTS.md)、[REPORT_RULES](../gw_pipeline/REPORT_RULES.md)。

服务根先执行 `python -B scripts/gw/resolve_resume.py <域> verify --json`，先归档未处理意见。核对 D-ID 与原文，修订验收条件、架构和协议，向下游传播变化。 每次单独执行或续跑均执行 python -B scripts/gw/resolve_resume.py <域> delta，即使仅修报告或业务仍阻塞，也要按 REPORT_RULES.md 补齐缺页、缺章、原文、复用说明及关联，检查 HTML 验收结果。以下模板中的状态行仅是声明。完成条件、补充归档、无变化快路径以统一验收契约为准。

### Plan 数据与存储设计

涉及有状态功能时，在 .gw/plan.json 增加 model（summary、objects、example）及 storage（summary、keys、rules、module）。objects 每行按结构、归属、字段、约束给出，example 用一个双视角实例说明状态变化与落库结果。keys 每行说明逻辑键、类型、值和生命周期。rules 列出读写、原子边界、缓存失效、失败恢复和迁移。module 引用已有存储模块序号。按实际代码和配置核实字段与时间单位，不编造持久化方式。
Plan 正文及目录排除“实现与调用链”“执行与预算”和末尾“用户补充”，保留架构、改动范围、数据模型、存储、原文、决策、协议、模块等章节，测试仅从功能点链接到对应场景。保留逐项逐节补充和顶部草稿管理；详细调用链与实测证据链接到对应报告。其他阶段布局不变。

**阶段报告要求**。先看角色与系统之间的真实调用，再整理基础模块依赖。按 REPORT_RULES 的 flows、modules、differences、protocol 字段生成可跳转架构图、数据归属与改动范围表、决策差异、协议及异常处理。原文与功能提炼逐条保留。共享参数依赖和调用顺序分开呈现。


**域内 GW-EVIDENCE**。按[五阶段工程证据](../gw_pipeline/GAME_HOTPATH_CONSTRAINTS.md)末节格式执行。在 README §4c 按路径登记 owner、consistency、failure、limits，明确唯一写入者、提交边界及量化预算。无适用路径记录 NA 理由。

**工程验收**。涉及 Game 数据、协议、并发、批量或外存时，执行前读[共享约束](../gw_pipeline/GAME_HOTPATH_CONSTRAINTS.md)。即使策划未写“特别注意”，也要先确认路由、数据归属、线上依赖和允许修改的协议。§4c 记录最少状态方案与沿用旧实现的取舍。列出可删字段、查询和同步链，标注待证假设。影响一致性的未知条件不能悄悄当成事实。


从需求文档获得功能点、改动面。合并调用：`qa-architect-requirement-specialist`、`codebase-design`、`code-explorer`、`to-spec` → `to-tickets`、`plan-eng-review`。产生出文档到 `doc`，参考现有 `doc` 下文档，优化或补充。不用管测试部分内容。

不改业务代码、不 commit、不写测试用例。全程中文。

## Codegraph（代码摸底第一条）

存在 `server/projectbreak/.codegraph/` 时，**步骤 3 代码摸底**之前：先 **`codegraph_explore`**（`projectPath` = 仓库根绝对路径），再 Grep。体例见 `../gw_pipeline/CODEGRAPH.md`。无索引则 Grep 并在 README「待确认」或工程评审记一行。

## 冲突裁决（本 skill 优先）

子 skill 与下列规则冲突时，按本表执行，不要回头跑子 skill 的默认全文：

| 冲突 | 采用 |
|------|------|
| QA 要出【深度测试点】、开发用测试 Checklist、压测点 | 丢掉。只保留需求解构、状态机、隐性规则、风险预警 |
| QA 默认只输出对话或写到 `output/` | 结论写入 `doc/`，不另存 `output/` |
| QA 要求兼容旧数据 / 旧客户端 | 除非需求明文要求，否则不规划旧数据兼容 |
| QA 风险 与 `plan-eng-review` 风险重复 | 合并进 README「工程评审」一节，不写两套 |
| `codebase-design` 的 Designing for testability、DESIGN-IT-TWICE | 只用 Module / Interface / Seam / Depth 词汇定落点；不写测试面，不默认开平行设计 |
| `to-spec` / `to-tickets` 发 tracker、写 Testing Decisions | 只落 `doc/`，不写测试节 |
| `plan-eng-review` 的 Test review、gstack 交互 | 跳过 |
| 读 `plan-eng-review/SKILL.md` 全文 | **禁止**；只用本 skill **§7 工程评审清单** |
| 子 skill 默认全文 | **禁止**；仅读本步骤点名的文件/小节（见 `gw-skills-by-stage.list` [plan]） |
| **`requirements-source.*` 内同主题逻辑互斥**（前后表述不能同时为真） | 优先本轮用户明确裁决、明确修订和正式规则。会议摘要、建议或例子不凭行号推翻正式条款。功能点、六列表、协议字段只按采纳行写；**策划出处**引采纳行 `Lx–Ly` |
| 上条：冲突有明确依据 | README **待确认** 或工程评审增一行：`| 策划冲突消解 | 作废 L… | 采纳 L… | 主题一句话 |`（便于 gw_test/review 核对） |
| 上条：无法判定是否互斥 | 不按行号推断；写入 **待确认** 请策划裁定（仍标注两处行号） |

**策划原文修订序**：全文自上而下阅读；仅明确修订覆盖旧条款。**禁止**在 README 里并列两套互斥规则且不写采纳哪条。

## 前置

1. **仓库根**：ProjectBreak 后端默认 `server/projectbreak`（`go.mod` 所在）绝对路径。用户另指路径时用用户路径。
2. **需求输入**（缺则停，向用户要）：
   - 文件路径（md / txt / 用户贴出的策划稿）
   - 或对话里的需求正文
   - 可选：大模块 / 小模块（如 `season` + `mission_play`），用于对齐 `doc/<大模块>/<小模块>/`
3. **策划原文**：落盘 `doc/<大模块>/<小模块>/requirements-source.txt`（或 `.md` / `requirements-source/` 含图）。**只粘贴策划全文**，不写提取结论。再从原文读全文做规划。
4. **需求 ID（有 `requirements-source` 时必做）**：读 `doc/_registry/requirements.yaml`。若当前 `domain`（`<大模块>/<小模块>`）未登记，则 `id: REQ-{next_id:04d}`、`title` 取策划首行或用户给定名，写回 yaml 并递增 `next_id`；README 元信息表增加 **域**、**需求 ID** 行。规则见 `doc/_registry/README.md`。
5. **读需求全文**（按冲突裁决表，标明适用版本）。**检索 `特别注意` 及同类标题**（`特别说明`、`研发注意`、`服务端注意`），标记行号范围——本节内容 **Hard**，不得当作附录忽略。抽出：角色、主路径、规则、协议/配置暗示、明确不做的事。需求含糊且会改架构时，一次只问一个关键问题；其余按现有代码与文档合理推断，并在 README「待确认」列出。
6. **扫现有文档**：只列 **同大模块** `doc/<大模块>/*/README.md` 标题（不全仓 `doc/` 逐文件 Read）。命中同小模块则**只改 README + html**，禁止另起 `00_计划.md` / `01_*.md`。未命中则新建 `doc/<大模块>/<小模块>/`。

**目录约定（强制两层）**

```
doc/<大模块>/<小模块>/
  requirements-source.txt
  README.md
  plan-REQ-xxxx-<reqSlug>-YYYYMMDD.html
  test-REQ-xxxx-<reqSlug>-YYYYMMDD.html   # gw_test
  review-YYYYMMDD.md|.html    # 功能交付收口；同一需求再审更新原文件，不另起一份
  pipeline-REQ-xxxx-<reqSlug>-YYYYMMDD.md|.html  # gw_pipeline；REQ 见 doc/_registry/requirements.yaml
```

- 大模块对齐玩法/系统：`season`、`guild`、`shop`、`mail`、`merge`…
- 小模块是该系统下的具体需求：赛季关卡 → `season/mission_play`；赛季礼包打包 → `season/shop_bundle`
- **禁止** `doc/<slug>/` 单层新目录（旧域 `doc/guild`、`doc/mail`、`doc/merge` 仅维护，新需求仍两层）
- **禁止** `reports/` 子目录；HTML 与 `README.md` 放同一层。HTML 链 CSS：`../../_report/report-moduleboard.css`

## 流水线（按序，不可跳）

复制并跟踪：

```
- [ ] 1 需求解构（qa-architect，跳过测试）
- [ ] 2 策划功能提取 + **策划特别注意（§4c）** + 功能点索引 Fxx
- [ ] 2b 协议（服务端视角 · proto Req/Res + 字段表）；元信息/实现记录空表/追溯矩阵；仓库外客户端一段
- [ ] 3 代码摸底（code-explorer + codebase-design）
- [ ] 4 改动面（用 codebase-design 定模块与 seam）
- [ ] 5 to-spec（落 doc，不发 tracker）
- [ ] 6 to-tickets（落 doc，不发 tracker）
- [ ] 7 plan-eng-review（跳过测试，合并 QA 风险）
- [ ] 8 历史数据与刷新分析（写入 README）
- [ ] 9 写入 / 优化 doc（Markdown + HTML 成对）
```

### 1. 需求解构

按 `qa-architect-requirement-specialist/SKILL.md` 的**深度解析 + 技术风险预判**执行（**勿读**该 skill 内测试 Checklist / output 模板 / `references/dev-checklist-template.md`）。幂等、一致性、可观测性缺细则时 **只读** `references/qa-expert-checklist.md` 对应 3 条，**禁止**通读 `expertise-matrix.md`。

必须产出（写入后续文档，不单独成测试文档）：

- 业务全景：一句话说明做什么
- 角色 / 权限：谁能做什么、谁不能做什么
- 状态机：核心对象状态、合法迁移、非法迁移
- 数据流：客户端 → Gate → Game → World → Redis/DB
- 需求模糊点、**已消解的策划矛盾**（作废行 vs 采纳行）、仍待策划裁定的矛盾、遗漏点

明确不做：第三步「高级测试点」、开发用 Checklist、`references/dev-checklist-template.md`、`references/output-template.md` 的测试章节。

完成标准：角色、状态、主数据流、待确认项都有结论；没有任何测试用例表。

### 2. 策划功能提取 + 功能点

**A. 策划功能提取（写入 README，供后续开发维护阅读）**

按 [DOC_TEMPLATE.md](DOC_TEMPLATE.md) **仅写服务端**：**每个能力一小节 + 固定六列表**（策划意图、**C→S**、**S→C**、**服务端存储**、**模块**、配表）；**不写 UI/交互/文案**（仓库外一段）。

完成标准：任一小节单独拿出来即可开工——消息链完整、存档读写路径明确、`servives/...` 模块可定位；每条服务端 **Fxx** 至少对应一节（或一节多 Fxx 时在表内标明）；无「只复述策划、无 Req/无存档」的段落。

**策划特别注意（§4c，与 A 同步起草、步骤 3 后补齐「参考既有实现」列）**：原文存在 `特别注意` 等节时，按 [DOC_TEMPLATE.md](DOC_TEMPLATE.md) §4c **逐条落表**（存储/并发/参考系统）；每条至少挂一个 **Fxx** 或 **存档** 小节。摸底前可先写「工程约束」与出处；摸底后 **必须**填「参考既有实现」路径·符号，并与 §4b 已有清单一致。热路径、跨人读档、写 User 时须对齐 [`gw_pipeline/GAME_HOTPATH_CONSTRAINTS.md`](../gw_pipeline/GAME_HOTPATH_CONSTRAINTS.md)。

**B. 功能点索引 + 功能点说明（Fxx 卡片）**

编号 `F01`、`F02`…。

1. **索引表**（简表，供扫一眼）：列 **实现态**（与 §4b 一致）、可测摘要、**策划出处**、依赖、`gw_code 落点`（路径优先）。
2. **功能点说明**（**每个 Fxx 一条**，紧接索引表或独立节 `## 功能点说明`）：同一编号下写三块正文（禁止只在索引表里塞一句）：
   - **描述**：策划语义 — 玩家/服务端可见行为、触发条件（2～4 句，可引策划编号如 2.2）。
   - **实现说明**：服务端怎么落地 — 主模块/符号、读写存档或 Redis、与公会等参照的差异一句（2～4 句；摸底前可写「待 §4b 填落点」）。
   - **限制与边界**：数值上限、资格（合服/跨服/功能开放）、并发幂等、有效期、仓库外、🟡 已知缺口；多条用列表。

索引表与卡片**交叉引用**：索引不重复三块长文；卡片末尾一行 **出处 / 实现态 / 依赖**（体例见 [DOC_TEMPLATE.md](DOC_TEMPLATE.md) §功能点说明）。

完成标准：每条可交付行为有 Fxx 且 **实现态** 与摸底一致；**每个 Fxx 均有描述+实现说明+限制**；范围外单独列出。

**C. 协议（服务端视角）（写入 README 同名节，见 [DOC_TEMPLATE.md](DOC_TEMPLATE.md)）**

在功能点与摸底之后定稿（可先列场景再补字段）。必须包含：

1. **交互一览表**：场景 / 玩家操作 / C→S Req（含 `oneof` 子分支）/ S→C Res / 推送 / 关联 `Fxx`
2. **本轮是否改 proto**（首行结论）
3. **字段表**：消息、字段（snake_case）、方向、类型、必填、**用途（本需求）**、功能点
4. **错误码表**（客户端可见 `ErrorInfo`）
5. **`.proto` 真源路径**；待扩展 proto 单独小表

从 `proto/cs`、`proto/object` 对字段；`codegraph_explore` 或 Read `.proto`，禁止只写 `CSShopReq` 不写 `buy_goods_req` 等子字段含义。纯服务端/无 C→S 的需求：本节写「无客户端协议」+ 原因。

完成标准：联调方不看代码能知道「点哪发哪条 Req、等哪条 Res、关键字段填什么」；每条涉及网络的 `Fxx` 至少在交互表或字段表出现一次。

### 3. 代码摸底

产出写入 README **「代码摸底摘要」**（体例 [DOC_TEMPLATE.md](DOC_TEMPLATE.md) §4b）。**同步回填 §4c「策划特别注意」表的「参考既有实现」列**（按特别注意里的存储/模式诉求在仓库找对标模块）。后续阶段**先读 §4c + §4b**，禁止重复全量摸底。

**A. Codegraph（有 `.codegraph/` 时）**  
- 先做一次聚焦的 `codegraph_explore`，按风险补查（见 [CodeGraph](../gw_pipeline/CODEGRAPH.md)）。
- 成功且摘要已填 → **禁止**再派 code-explorer。

**B. 无索引或 explore 未覆盖的缺口**  
- **二选一**：未做 explore 时可派 **一个** `code-explorer` 子代理（prompt 见 `code-explorer/SKILL.md`）；已做 explore **禁止**再派。  
- 子代理失败：Grep 补缺，摘要注明「code-explorer 未完成」。

**C. codebase-design**  
- 只对照 SKILL 内 **Module / Interface / Seam / Depth**（**禁止**读 `DESIGN-IT-TWICE.md` / `DEEPENING.md` 除非步骤 4 要新建模块且需二选一 seam）。

完成标准：

- 每个 Fxx 有 **实现态**（`已有` / `已有·需业务对齐` / `改` / `新建`）+ **可核验路径与符号**。
- **已有模块与文件清单** 非空或显式「无已有」（扫过 `servives/`、相关 `proto/`、`config/`）。
- 扫描发现已实现的能力：**仍写入摘要**，写清「当前行为 vs 本需求差异」；禁止标成「新建」逃避复用。
- 只补查未验证的关键调用，复用已核对的符号。

**plan HTML**：增加 `section.mod`（建议 `id=c-reuse`，tag 已有实现），展示上表摘要或链 README §4b。

**质量锚点（Hard）**：摘要写不清或与仓库不符 → **不得 plan ✅**。抽检：`Grep` 3 个 Fxx 的符号路径存在；实现态为「已有」的须在源码中找到依据。

### 4. 改动面

按层列出将动的面（无则写「无」）：

| 层 | 写什么 |
|----|--------|
| 协议 | `proto/cs`… 消息名；须与 README「客户端交互」一览 + 字段表一致；列出新增/改字段 |
| Game | handler / PlayerActor / 存档字段 |
| World | Actor / RPC / 权威数据 |
| Redis / DB | 键、表、是否按物理 world / rankGroup；**单请求 DB/Redis 次数**、是否本地缓存 → [`gw_pipeline/GAME_HOTPATH_CONSTRAINTS.md`](../gw_pipeline/GAME_HOTPATH_CONSTRAINTS.md) |
| 配置 | 表名；`config` 须 local 与 prod 各一份 |
| 其他 | Gate、Chat、合服、GM、脚本 |

标出 blast radius：哪些现有调用方会被牵动。优先复用现有模块，禁止为新功能平行造一套。新增行为放进已有深模块；只有现有接口装不下时才加 seam。

完成标准：每层都有「改 / 不改」；每个功能点能指到模块与 seam。

### 5. to-spec

按 `to-spec/SKILL.md` 流程执行（**勿读** agents/openai.yaml / test-prompts），覆盖：

- 不访谈；综合需求 + 摸底结果。
- **不**发布 issue tracker；**不**要求 `/setup-matt-pocock-skills`。
- **删除 Testing Decisions 整节**；seam 只服务于模块边界，不写测试计划。
- Implementation Decisions 允许写本仓库真实路径与符号（本仓 `doc` 惯例如此）。
- 规格写入内存，下一步与 tickets、评审一起落盘，不单独丢到 tracker。

完成标准：Problem / Solution / User Stories / Implementation Decisions / Out of Scope 齐全，且每条功能点都能在 Stories 或 Decisions 里找到。

### 6. to-tickets

按 `to-tickets/SKILL.md` 执行（**勿读** test-prompts），覆盖：

- 输入是上一步 spec + 改动面。
- 仍按 tracer-bullet 竖切；宽重构才用 expand–contract。
- **不**写 `.scratch/`，**不**发 GitHub/Linear。
- 跳过「Quiz the user」：直接采用拆分；仅当竖切明显过粗/过细或阻塞边可疑时，用一张表请用户确认一次。
- 每张票含：标题、What to build、Blocked by、本票改动面（协议/Game/World/配置）。验收写行为结果，不写测试步骤。

完成标准：票覆盖全部功能点；阻塞边无环；第一张无阻塞的票可单独开工。

### 7. 工程评审清单（内嵌 · 禁止读 plan-eng-review/SKILL.md）

写入 README **「工程评审」** 一节（不向用户连环提问）：

| 节 | 填写要点 |
|----|----------|
| Scope | 已有代码能否覆盖；最小改动集；文件/新模块是否膨胀 |
| Architecture | 边界、数据流、失败场景；必要时 ASCII 图（≤15 行） |
| Code quality | DRY、错误处理、过浅模块 |
| Performance | 热路径、Actor 邮箱、Redis/DB、N+1、**重复 OnlyLoadUser / 全量 Redis**（见 `gw_pipeline/GAME_HOTPATH_CONSTRAINTS.md`） |
| 范围外 | What exists / NOT in scope / 失败模式（静默失败标出） |
| 风险合并 | 步骤 1 QA 风险：幂等、一致性、权限、非法状态迁移 |
| 泳道 | 可并行实现顺序（按模块目录） |

须改 spec/tickets 时先改再落盘。无问题写「未发现须改项」。

### 8. 历史数据与刷新

结合摸底（`goods_infos`、刷新函数、合服路径），按 [DOC_TEMPLATE.md](DOC_TEMPLATE.md) 写 README 专节：

- **历史存档**：是否需迁移/改旧档（默认否但写清旧档行为）；缺字段、缺 `goods_infos` 键、旧购买记录对 F04/F05 的影响。
- **跨天 / 周期刷新**：刷新入口、`refresh_time`、配表 Limit 与日/周/赛季；**跨天后限购与打包互斥是否重置**；给 gw_test 的 E 类边界。

完成标准：表格式结论齐全；与「待确认」不矛盾；策划要求兼容旧数据时标「是」并抬票。

### 9. 写入 doc

体例见 [DOC_TEMPLATE.md](DOC_TEMPLATE.md)。**仅**更新下列交付（旧域勿新建 `00_`/`01_` 分册）：

```
doc/<大模块>/<小模块>/
  requirements-source.txt   # 或 .md / requirements-source/ — 仅策划原文
  README.md                 # 唯一规划 md（仅 gw_code/gw_test 可消费：功能点·协议字段·存档·配表·调用链·票）
  plan-REQ-xxxx-<reqSlug>-YYYYMMDD.html   # 命名见 doc/_registry/README.md
```

**已有域**

- 保留仍正确的架构、协议、路径；增量 patch README 对应节。
- **已有「测试用例」整节**（gw_test 写入）：原样保留，规划不写测试节。
- 功能点新增行必须带 **策划出处** 行号。

**新域**

- 先写 `requirements-source.*`（策划粘贴），再写 README，再写 HTML。

文档 UTF-8、LF。**协议（Req/Res + 字段）与存档必须字段级**；标明本轮是否改 proto。须含 **策划功能提取（仅服务端）** + **协议节** + 其他技术表（缺一不可）。

**HTML（默认必做）**：与 README **同次**落盘；**编辑真源 = README.md**，但 **plan HTML 必须与 README 规划正文等信息量**（见下），禁止「仅占位 + 链 MD」。

**plan HTML 必填 mod（表文与 README 同列，禁止缩略成行）**：

| mod `id` | README 节 | 内容 |
|----------|-----------|------|
| `#c-special-notes` | §4c | **特别注意表全文** |
| `#c-reuse` | §4b | **Fxx 摸底表** + **已有模块与文件清单** + **调用链** bullet |
| `#c-conflict` | 策划冲突消解 | 表全文 |
| `#c-extract` | 策划功能提取 | 各能力 **六列表**全文 |
| `#c3` | 功能点索引 | **索引表** F01…Fn 逐行（实现态·出处·落点） |
| `#c3`（同 mod 内） | 功能点说明 | **每个 Fxx 一张卡片**（`article.fp-card`，`id=fp-Fxx`）：**描述** + **实现说明** + **限制与边界** + hint（出处/实现态/落点）；与 README「功能点说明」**全文同信息量**，禁止仅索引表 |
| `#c-post-code` | 实现后对照 | **gw_code 收尾回填**（可规划阶段空壳）；与 README「实现后对照」同文：功能点快照、新增/大改模块（文+代码+Mermaid/配图） |
| `#c4` | 协议 | 交互一览 + 存档/配置要点表 |
| `#c5` | 任务票 | 票表全文 |

另：meta-row、KPI、§00 链、每 mod 末尾 `gw-user-note`。用户关键词 `全文 HTML` 不要求加倍；**上表为默认门禁**。

**模块审阅补充**：每个 `section.mod` 末尾插入 `doc/_report/gw-user-note-snippet.html` 结构（`data-gw-report=plan`、`data-gw-skill=gw_plan`、`data-gw-section` = 该节 `id`）。见 `gw_pipeline/HTML_USER_NOTES.md`。

**resume / 二次执行**：先 `extract-html-user-notes.sh`；对本 skill 的 note（漏功能点、协议、配表等）**写入 README**（功能点/待确认/协议），重生成 plan html+README，归档并验证后仅清理已处理输入。

用户明确「不落盘」可跳过 HTML。

完成标准：同上；plan HTML **hero 含 meta-row**（产出时间、产出人、工具、域）。**产出人** = `git config user.name`（空则最近 commit `%an`），禁止 `Cursor gw_plan`。回复列出路径、功能点数量、CS/SC 条数。

## HTML 报告（默认与 Markdown 成对）

- **编辑真源**：`README.md`；**落盘时 HTML 填入与 README 相同的规划表/链/功能点/摸底/特别注意**（ModuleBoard 分 mod 展示，见上表）。
- **基座**：使用 `doc/_report/checkup.html`，按 `doc/_report/CHECKUP.md` 填写。依次加载 `report-moduleboard.css`、`report-checkup.css`，保留模板编号高亮脚本。
- **版式**：目录、仪表、结论和元信息、四张 KPI 卡、优先关注、正文和审阅补充。涉及流程图时保留 mermaid-init.js。
- 细则： [DOC_TEMPLATE.md](DOC_TEMPLATE.md)、`.dsh/templates/html-report.txt`

## 红线

- 未读需求就写文档 → 禁止。
- 有索引时 **explore + code-explorer 双轨全量摸底** → 禁止。
- 未写 README **代码摸底摘要**（含实现态与已有模块清单）→ 禁止。
- 扫描发现已实现仍标「新建」或漏列已有文件 → 禁止标 plan ✅。
- 原文有 **特别注意**（或同类标题）却未写 README **§4c** 或未在 HTML 露出 → 禁止标 plan ✅。
- Read `plan-eng-review/SKILL.md` 全文 → 禁止。
- 把 to-spec / to-tickets 发到 tracker 或 `.scratch/` → 禁止。
- 写测试用例、测试计划、Testing Decisions、QA 测试 Checklist → 禁止。
- 把 QA 结果写到 `output/` 或只留在对话里 → 禁止。
- 落盘规划却未在同目录写配对 `plan-<REQ-ID>-<reqSlug>-*.html`（用户已声明不落盘除外）→ 禁止。
- 已登记 REQ 却用 `plan-YYYYMMDD.html` 无 REQ 前缀 → 禁止。
- 新建单层 `doc/<slug>/` 或 `reports/` 子目录 → 禁止。
- HTML **缺** README 同级表（功能点逐行、§4b 两表+调用链、§4c、策划提取六列表、协议一览、任务票）→ 禁止标 plan ✅。
- HTML `#c3` **仅有索引表、无每个 Fxx 的描述/实现说明/限制卡片** → 禁止标 plan ✅。
- README **有 Fxx 索引却无「功能点说明」三节块（描述/实现/限制）** → 禁止标 plan ✅。
- HTML 缺 README/策划原文超链接 → 禁止。
- 在 `requirements-source.*` 写功能点/结论、或新建 `00_计划.md`/`01_*.md`（旧域除外）→ 禁止。
- 功能点表无 `策划出处` 行号 → 禁止。
- 有界面/购买/刷新等客户端行为，却缺「客户端交互」节或只有消息名无 **Req/Res 一览 + 字段用途表** → 禁止。
- 协议字段表缺「用途（本需求）」列 → 禁止。
- 借规划改业务代码、proto 生成物、配置 → 禁止。
- 无视已有 `doc/<大模块>/<小模块>/` 另写一份 → 禁止。

## 触发示例

- `/gw_plan doc/xxx需求.md`
- `/gw_plan 联盟增加弹劾会长`（对话内需求）
- `gw_plan 根据这份策划做计划，大模块 season 小模块 mission_play`
- 用户丢来需求文档并说「出功能点 / 改动面 / 写到 doc」
