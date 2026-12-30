---
name: gw_code
description: TDD from gw_plan/gw_test—Go tests, minimal impl, proto field comments + protoc regen, GM hooks, mod_test scenarios covering every Fxx and CS Req, printUsage in cmd/mod_test/main.go. Use for /gw_code, TDD, 待 gw_code automation.
---

# GW Code（计划 + 用例 → TDD 实现 · 自检）

有 .gw/manifest.json 的需求域先读 ../gw_pipeline/REPORT_RULES.md 的「当前报告的统一数据契约」。当前数据按 CURRENT.md 的 ID 定位，与五页 HTML 同源生成。下文旧模板的等长、同文、章节编号和样式要求仅用于核对信息覆盖，保留现有页面设计。

### 真实协议场景是代码产物

涉及客户端业务时，必须在 cmd/mod_test/scenarios/<模块> 中产出可执行场景，注册到 CLI 并更新 usage。单人流程维护 Cases 和 Actions，多角色走 RegisterMulti。Go 测试与 CLI 复用相同场景代码。覆盖全部相关协议和 F-ID，逐项标记仅服务层可控的时钟、故障及竞争路径。优先实现跨角色、旧 ID、拉黑、批量部分成功、重登恢复等适用场景。场景从真实回复提取 ID，检查顶层、子响应类型、业务错误码、成功数和双方读回。使用独立账号、写前检查和成功后清理，首个失败停止写入。对拒绝和部分成功列出必须出现和禁止出现的日志字段。产物记录命令、角色前置、断言、日志口径及关联用例到域内文档。参考 friend/multi.go。禁止用仅存在于 *_test.go 的流程替代 CLI。

## 统一验收入口（域内首次、单独执行和续跑）

本阶段必读 [STAGE_CONTRACTS](../gw_pipeline/STAGE_CONTRACTS.md)、[RESUME_RULES](../gw_pipeline/RESUME_RULES.md)、[PROJECT_CONSTRAINTS](../gw_pipeline/PROJECT_CONSTRAINTS.md)、[REPORT_RULES](../gw_pipeline/REPORT_RULES.md)、[COVERAGE_RULES](../gw_pipeline/COVERAGE_RULES.md)、[EVIDENCE_RULES](../gw_pipeline/EVIDENCE_RULES.md)。

服务根先执行 `python -B scripts/gw/resolve_resume.py <域> verify --json`，先归档未处理意见。先做差异清单，复用已验证实现，补调用链、断言和测试，清理旧方案残留。 每次单独执行或续跑均执行 python -B scripts/gw/resolve_resume.py <域> delta，即使仅修报告或业务仍阻塞，也要按 REPORT_RULES.md 补齐缺页、缺章、原文、复用说明及关联，检查 HTML 验收结果。以下模板中的状态行仅是声明。完成条件、补充归档、无变化快路径以统一验收契约为准。

**阶段报告要求**。核对架构图和改动范围表与实际文件、调用顺序、写入者及恢复路径是否一致。实现后对照用例和代码行，更新跨页链接。功能变动使验证过期时保留旧日志，按影响重测。


**域内 GW-EVIDENCE**。按[五阶段工程证据](../gw_pipeline/GAME_HOTPATH_CONSTRAINTS.md)末节格式执行。在 README 追踪注册到回包的真实调用链与提交点，把关键用例映射到完整 Go 测试名，使用真实计数输出 GW-METRIC。实现期跑红绿单测，正式联调与回填归 review 之后的 run。

**工程验收**。涉及 Game 数据、协议、并发、批量或外存时，执行前读[共享约束](../gw_pipeline/GAME_HOTPATH_CONSTRAINTS.md)。按 §4c 先写可证伪的测试，确认失败原因再改实现。沿实际调用追到底层，优先删掉多余加载、锁和写入源。新模块可调整协议和职责。实现偏离方案时同步改 §4c 和用例。域 README 保留唯一一行 `<!-- gw:code PASS -->`，仅当范围内全部实现且代码层验证通过才写 PASS。未完写 PARTIAL、失败写 FAIL、受阻写 BLOCKED，不得沿用旧标记。


在 **gw_plan**（票、改动面）与 **gw_test**（用例 ID、Req/Res预期、日志可能值、操作）约束下：**先红后绿**，再对照用例表自检。负责全部测试代码、`DebugKv`、配置与业务实现。**最少生产代码、最大复用**；**流程对齐既有模块**（handler / Req·Res / User 修改），禁止自造一套平行架构。

不 commit。当前 Windows 环境可执行 `go test` / `go build`。全程中文。

## 冲突裁决（本 skill 优先）

| 冲突 | 采用 |
|------|------|
| gw_test 不写测试代码 | 本 skill **必须**为用例落自动化（能单测则单测，否则集成/半自动） |
| gw_plan 禁止改代码 | 实现阶段可改代码；文档错误先改 `doc` 再写码 |
| tdd 先红后绿 | **默认**：新行为先写失败测试（期望来自用例表，不复算实现） |
| 实现已存在（复核票） | 先补对应用例测试锁行为，再仅当有失败或缺口时改实现 |
| projectrule「不考虑旧数据」 | **存库 proto 除外**：`proto/object`、`proto/db` 及已落盘 blob 的字段 **gw_code 禁止破坏性修改**；须数据修复/升级路径（见 §4b 存库） |
| gw_plan 写「无 proto 变更」却需改存档 | **停**，先回改 `doc` 与历史数据节，再实现 |

## 前置

1. **仓库根**：默认 `server/projectbreak` 绝对路径。
2. **输入**（缺则停）：
   - **必含**：`doc/<大模块>/<小模块>/README.md`（任务票 +「测试用例」节或同目录 `test-*.html` 同等内容）。例：`doc/season/mission_play/`
   - 缺用例表 → **停**，提示先 `@gw_test`，不凭想象写测试
   - 可选：票号 / `F0x` / 仅 S0 用例批次
3. **读入顺序**：README **策划特别注意（§4c）** → **代码摸底摘要** → 票与改动面 → **本轮用例** → 按缺口核对实际符号和间接调用（有索引先 CodeGraph）。参考系统须验证适配性，调整方案时回填原因和测试。

## 流水线

```
- [ ] 1 选定范围（票 + 绑定的用例 ID 列表）
- [ ] 2 摸底：摘要 → **对照 1～2 个参考模块全流程**（handler→service→user 实体）→ kits/同域 Grep；改符号前 explore 影响面
- [ ] 3 TDD 红：按用例写失败单测 / 集成 / 半自动命令骨架
- [ ] 4 TDD 绿：最小实现 + config local/prod + 重要函数注释
- [ ] 4b proto（若本轮改 `.proto`）：全字段注释 + **Windows：`.\scripts\build\build_services.bat`**（含 codegen + compile_proto；禁止手改 `.pb.go`）
- [ ] 4c mod_test：Actions 覆盖 doc「客户端交互」全部 Req + GM Setup + Cases 覆盖功能点 Fxx
- [ ] 4d `cmd/mod_test/main.go` → `printUsage()` 补充本域示例命令
- [ ] 5 debug：S0 路径 DebugKv（kits/log）
- [ ] 6 实现后自检 + **文档回填**（test/追溯/覆盖度 + **plan 功能点 MD/HTML 逐行对照 + 新增/大改模块说明（文+代码+可选配图）** + gw_test-run）
```

用户说「只实现票 N」：仍须覆盖该票在 doc 中声明的 S0/S1 用例（或注明 N/A）。

### 1. 选定范围

从 `README.md`「任务拆分」取票，尊重 **Blocked by**。

从用例表拉出本轮 **用例 ID 清单**（优先 S0、P0 的 `待 gw_code`）。

完成标准：回复首行写清票号 + 用例 ID 列表。

### 2. 摸底（可复用优先 · 对齐实现态）

**必读** README「代码摸底摘要」+ **已有模块与文件清单**。用 `Grep`/编译前打开摘要中的路径，**核验实现态**；与代码不符时 **先改 doc** 再写码。

| 摸底实现态 | code 动作 |
|------------|-----------|
| **已有** | 默认**不改业务逻辑**；补/锁测试与实现记录「复用·无需改码」；若新业务其实要动，回改 doc 为「已有·需业务对齐」 |
| **已有·需业务对齐** | **只改列出的文件/符号**；在注释/实现记录写明「在原逻辑上调整：…」 |
| **改** | 最小 diff；不新建同职能文件 |
| **新建** | 放摘要指定的包；仍先搜同域是否已有可挂接的 handler/函数 |

复用 `kits/`、同包 `*_test.go`、既有 mod_test Action/`validate.*`；禁止平行重复封装。

### 2b. 对齐既有模块（强制 · 禁止新造一套）

写码前从 README/plan「参考实现」或 **同玩法最近邻模块**（如好友→邮件/排行榜/shop）**完整走读一条 Req 链路**，本需求 **沿用同一分层与命名习惯**，只扩业务分支：

| 层 | 应对齐什么 | 禁止 |
|----|------------|------|
| **注册与路由** | `core/messages` / Game handler 注册、`MessageID` 与 `Handle*` 命名、`ipc` 派发方式 | 新造独立路由表、绕过既有 `Register` |
| **Handler** | 取 `FrontSession`/`User`、参数校验、`ErrCode` 回包、`Send*` 模式 | 新写一套 `XxxController` 风格与全服其它 CS 不一致 |
| **Req / Res** | 现有 `proto/cs` 消息形态、oneof、与 handler 内强转/校验写法 | 临时 DTO、与 proto 脱节的入参结构 |
| **Domain service** | `servives/game/domain/service/<域>/` 包职责、`init` 注册、与 entity 边界 | 业务堆在 handler 或新建 `servives/foo` 乱摆 |
| **Domain service 文件名** | 子包目录下 **源文件用 `<域>_` 前缀**（如 `friend/friend_social_sync.go`），与同域 handler（`handler/friend/friend_*.go`）一致，便于全仓 Grep；**优先扩写已有 `friend_*.go`**，避免再拆 `social_sync.go` 等无域前缀小文件 | 在 `service/friend/` 里新增 `batch.go`、`cache.go` 等与它域难区分 |
| **Game 热路径** | Actor 本人状态、共享写入边界、热读零外存条件、冷读批量、失败不变量 | 单字段加载整包、锁内 I/O、请求内全服复制、仅靠 TTL 保证一致性 |
| **User / 存档修改** | **当前 Actor** 绑定 `user` 指针改本人 bag 后 `SaveUser` | 跨 UID `SaveUser`、离线 load 他人再写 bag、平行 `UserData` |
| **基础设施** | 同域已有 repo/cache/world_client 用法 | 新 Redis key 规范与 `core/libs/redis.Keys` 不一致（除非 plan 写明） |

**Game 热路径（强制）**：凡动跨玩家读档、Redis 列表、写他人相关状态前 **Read** [`gw_pipeline/GAME_HOTPATH_CONSTRAINTS.md`](../gw_pipeline/GAME_HOTPATH_CONSTRAINTS.md)。

**首条写码动作**：核实相关接口实现及代价，记录复用和舍弃的依据。没有合适参考时选择能满足约束的最小实现。

**OpenMemory（pipeline 改码）**：每轮 **≤2** 次 `search-memory`（事实 + 偏好各 ≤1）。

回填 **实现记录** 列：`实现态`、`复用文件/符号`（与 README §4b 一致）；**test HTML** 自动化列对「已有」项仅在验证现有断言覆盖当前预期后标 **复用·已满足**。

### 3. TDD 红（测试代码）

**默认不 Read** `tdd` / `golang-testing` / `golang-patterns` 全文（本 skill 已含 TDD 红线）。仅当需要 **fuzz、benchmark、复杂并发表驱动** 时，**按需**打开对应 skill 的相关小节。

规则：

- 期望值**只来自 doc 用例表**，不在测试里按实现反推。
- 表驱动；测试名含用例 ID，如 `TestG04S03_ClaimPocketTwiceRejected`。
- `foo.go` → `foo_test.go`；标准 `testing`，不引外部测试框架。
- 集成落点：

| 类型 | 落点 |
|------|------|
| 客户端协议（手工联调可选） | `cmd/proto_test_client/modules/<域>.go` |
| **Gate 模拟请求（必做）** | `cmd/mod_test/scenarios/<域>/` + `scenarios/register.go` |
| 场景断言 | `runner/validate/` 或 `validate.*` 包内新函数 |
| 合服 | `merge/*` 等同域现有场景 |

修 bug：**先**写曾会失败的回归测试（对应用例或新 ID），再改实现。

完成标准：本轮 S0/S1 可自动化项均有失败测试或集成入口；暂时不能自动化的在用例表保留 `待 gw_code` 并写原因。

### 4. TDD 绿（最小实现 · 优先扩写已有代码）

遵守 `projectrule.mdc`：req/res、配置 local+prod、逻辑进 game 等相关目录。**实现形态以 §2b 参考模块为准**（handler 薄、service 承载规则、user 实体承载状态）。

**已有实现**：在摘要所列 **同一函数/Handler** 内改分支或补校验；**禁止**复制一份 `HandleFoo2` / 新 `*_service.go` 除非摘要实现态为「新建」且 plan 已写 seam，且结构与 §2b 参考模块同构。

**注释范围（强制）**：

- **本轮新增的函数**才写需求追溯注释：中文说明函数做什么，并标注 Fxx / 票 / 用例 ID。
- **本轮新增的 `.go` 文件**在 **`package` 关键字之前**必须有文件说明块注释（不是只给函数写 `//`），**至少包含**：文件名+用途、**需求**（Fxx/票、`doc/<域>/README.md`）、**作者**、**修改**（`YYYY-MM-DD`）；新建文件另写 **创建**（与首次落盘日相同）。作者 = 仓库根 `git config user.name`（空则 `git log -1 --format=%an`）。**仅有函数/类型单行注释不算文件头**。
- **本轮改动的已有 `.go` 文件**（非单行钩子）：更新文件头 **修改** 为 gw_code 收尾当日；缺作者/修改行则补上（不必追溯历史创建日）。
- **仅有函数/类型单行注释不算文件头**；gw_review 会抽检；收尾用 `git diff --name-only` 列出本轮新增 `.go`，逐个确认首行在 `package` 前。
- **既有文件的单行钩子 / 小改**（插一两行调用、改一个参数）**不要**补 Fxx/票/用例注释。
- proto 字段注释规则见 §4b，不受本条缩小。

新增函数示例：

```go
// CheckBundlePurchase 拒绝「组内任子包已购」时的打包购买。
// 需求：F05；票 02；用例 SS-N-02；doc/season/shop_bundle/README.md
func (u *User) CheckBundlePurchase(bundleGoodsId int32) error {
```

新增文件头示例：

```go
// season_mission.go 识别赛季区域关并校验赛季开放窗。
// 需求：F01–F05；票 T01 T02；doc/season/mission_play/README.md
// 作者：qiangfeng
// 创建：2026-12-25
// 修改：2026-12-25
package stage
```

完成标准：当前环境执行 `go test` 通过。

### 4b. Proto（本轮若改动）

**注释（强制）**：凡新增/修改的 `message`、`enum`、`oneof` 分支、**每个字段**（含 `repeated`、map、嵌套）在 `.proto` 内写 `//` 中文注释：**用途、谁填、与本需求 Fxx 的关系**。消息级可加块注释说明 Req/Res 配对。参照既有：`proto/cs/shop.proto`（`bundle_goods`、`skip_ad_req`）。

**生成（禁止手改 `.pb.go`）**：在仓库根（`server/projectbreak`，含 `go.mod`）执行。

**Windows（当前环境 · 默认）** — 改 `.proto` 后跑：

```bat
cd server\projectbreak
.\scripts\build\build_services.bat
```

脚本 **Step 1** 会跑 `tools/gen_code`（含 `check_proto_ids`、`update_game_proto` 等）；**Step 2** 调 `compile_proto.bat` 生成全部 `.pb.go`；其后才编服务。gw_code **至少须跑完 Step 1–2 成功**（新消息 ID / `id.proto` 变更时必须走 Step 1，不能只裸 `protoc`）。

**Linux / CI** — 与线上一致用 `scripts/build/build.sh`（同源 `compile_proto()` + codegen）；或仅 proto 阶段：`scripts/build/compile_proto.ps1` / `compile_proto.bat`（**无** Step 1 时自行确认 msg ID 与 `update_game_proto` 已满足）。

**登记**：README / 实现记录一行：改了哪些 `.proto`、是否新消息 ID（若项目有 msg 注册表一并改）。

**存库 proto（红线核心）** — 下列类型视为**已持久化**，改动会导致旧档/旧 blob 不可读或语义错乱：

| 范围 | 典型路径 | gw_code 允许 | gw_code 禁止（须另票 + 方案） |
|------|----------|--------------|-------------------------------|
| 玩家存档 / Bag | `proto/object/**` 写入 `User` / bag 的结构 | **仅**追加新字段（新 field number）、旧字段**语义不变**；读路径对缺字段用 proto3 零值 | 删字段、改 field number、改类型、重命名（未保留 reserved）、改已有字段语义 |
| DB 持久化 | `proto/db/**` | 同上；与表结构一并评估 | 同上 |
| 纯协议 | `proto/cs/**`、`proto/ss/**`（不进档） | 按交互需求增改，仍须注释 + protoc | — |

**与「数据修复」**：禁止用「改存库 proto」代替修数据。若线上/旧档逻辑错了：

1. **优先**：业务层兼容缺键/零值（对齐 gw_plan「历史存档」表，**不写迁移**除非策划明确要求）。
2. **必须改存量**：**停**，不在 gw_code 单票里改 object/db 破坏性字段；在 `doc` 补 **数据修复/升级**（`user_version_upgrade` / `amend`、一次性 GM/脚本、合服路径），单独票评审后再动 proto 或跑修复。
3. **仅新玩家**：仍不得破坏旧 blob 解析；新行为用**新字段**或新消息，旧字段保持可反序列化。

实现前对照 README「存档与运行时数据」「历史数据与刷新」；动到 `proto/object` 时 codegraph 查是否已有 `*_upgrade*` / `Amend*`。

完成标准：`.proto` 字段注释齐全；`.pb.go` 由 protoc 产出；Gate/Game handler 与生成类型一致；**未违反上表**或 doc 已写清修复票。

### 4c. mod_test（覆盖全部功能点与 Req）

对照 `doc/<域>/README.md` **「客户端交互」**：**每一个 C→S Req（含 oneof 子消息）** 必须在 mod_test 有可发步；**每一个 Fxx** 至少一条 Case 或 `-flow` 序列触达。

**目录与注册**（照抄 `shop` / `gacha` / `wheel`）：

| 文件 | 职责 |
|------|------|
| `cmd/mod_test/scenarios/<域>/module.go` | `ModuleFlow`：`Setup`、`Actions` |
| `cmd/mod_test/scenarios/<域>/cases.go` | `Cases []flow.Case`：命名中文 Case、绑定序列 |
| `scenarios/register.go` | `xxx.Register(reg, modReg)` |

**`module.go` 要点**：

1. **`Setup`**（GM，默认要有）：
   - `runner.GMStep("setgm", "true")` — 测试账号 GM 权限
   - 按需 `addDrop` / `guildclearexitnum` / 域内已有 GM 子命令（与 `gacha`、`shop` 一致）
   - `runner.SleepStep` 等待 GM 生效
2. **`Actions`**：`map[string]flow.Action`，键名 = **`-flow` 序列 token**（如 `CSGetShopReq`、`CSBuyGoodsReq`）
   - 普通 CS：`flow.ReqAction` + `runner.ShopInnerStep` / `GuildInnerStep` / 域内已有 `*InnerStep`
   - 需 GM 包装 proto：`flow.GMReqAction` + `runner.GMStep(...)`（见 `wheel/CSGMWheelReq`、`gacha/CSGMGachaReq`）
   - 多 `goods_id` / 参数：拆多个 Action（如 `CSBuyGoods21`）或在 Case `Params` 里设 `goods_id`
3. **`Cases`**：
   - Happy path：doc 主路径 Req 顺序
   - 每个 **Fxx**：单独 Case 或 `-suite` 可跑到
   - 错误/边界：`.ExpectFailure()`（对齐 gw_test E/S 类）
   - 序列可穿插 `gm:cmd:arg`（见 `gacha/cases.go`）
4. **校验**：优先复用 `runner/validate`；新业务补 `validate.<域>Res` 断言关键 Res 字段（含新 proto 字段）

**GM 内容（强制纳入交付）**：

- 凡依赖资源/等级/时间的用例：`Setup` 用 GM 造数（`addDrop`、自定义 `CSGMCommandReq` / `CSGM*Req`）
- 若功能 **仅 GM 可测** 或需空跑：增加 `CSGM*Req` Action + Case（参照 `wheel`）
- 新 GM 子命令若在本需求新增：同步 `proto`（`gm.proto` 等）、Game GM handler、`proto_test_client`（可选）与 mod_test `GMStep` 参数

**与 main.go**：新模块 `-run <域>` 后，`printUsage()` 增加一节示例（`-suite`、代表 Case、典型 `-flow` 含 GM），与 `shop`/`wheel` 块格式一致。

完成标准：

| 检查 | 要求 |
|------|------|
| Req 覆盖 | doc 交互表每一行 C→S 在 `Actions` 有 token |
| Fxx 覆盖 | 每个 Fxx 至少 1 个 Case 或文档注明「纯客户端 Fxx，mod_test N/A」 |
| GM | `Setup` 含 `setgm`；造数/域 GM 与用例一致 |
| 注册 | `RegisterAll` 已 import 本域 |
| 用法 | `printUsage` 已写示例命令 |

验证（当前环境执行，并写入回复）：

```bash
go build -tags debug -o mod_test ./cmd/mod_test
./mod_test -list | grep -E '<域>|==='
bash scripts/test/run_module_tests.sh --skip-mod --from-doc doc/<大模块>/<小模块>
bash scripts/test/run_module_tests.sh --dry-run -run <域> -suite
```

### 5. debug 日志

S0 关键路径补 `log.DebugKv`（`kits/log`），字段与域内风格一致；文档「推荐执行方式」补过滤关键字。

只加日志，不借机改业务规则。

### 6. 实现后自检与文档回填（强制）

对本轮 **每一条用例 ID** 填自检表（写入回复），并**同步落盘**：

| 用例 ID | 自动化 | 测试函数/命令 | 自检结论 |
|---------|--------|---------------|----------|
| G01-N-01 | 已自动 | `TestG01N01_...` | 预期与表一致 |

**mod_test / Req 对照**（有客户端交互时必填）：

| Fxx / Req | mod_test Case 或 `-flow` | GM Setup |
|-----------|-------------------------|----------|
| F05 `CSBuyGoodsReq` | `shop/购买免广告卡` | setgm + addDrop |

#### 6a. 用例表与追溯

- 四类用例表「自动化状态」：`待 gw_code` → `已自动` / `半自动` / `手工` / `阻塞` + 函数名、`mod_test` Case 或手工步骤链接。
- **追溯矩阵**「自动化」列：按 Fxx 汇总（如 `已自动·P0 3/3`）；无自动化须写原因。
- **实现记录**：每票一行，填用例 ID + `Test*` / Case 名 + `通过` / `部分`。

#### 6b. 覆盖地图与覆盖度摘要

- **覆盖地图**：只改 **「自动化覆盖」** 列（`用例设计` 列由 gw_test 定，勿删用例）。
  - `已自动`：有 `go test` 断言表内预期。
  - `半自动`：mod_test / proto_test_client，人眼核对 Res 或日志。
  - `手工`：可重复步骤写在用例「预期」或实现记录，只有实测记录能证明通过。
  - `阻塞`：待确认 T* / 缺环境（如 Gate 排行），说明阻塞项。
- **覆盖度摘要**（README 独立节）：重算并填写
  - 用例总数、已自动、半自动、手工、仍待实现；
  - **用例自动化率** = 已自动 / 适用用例总数，半自动和手工单列。实现覆盖与本轮执行通过率分开，未运行不得报通过；
  - **C01–C14 自动化**：有自动断言的格数 / 适用格数；
  - **F 有自动化**：追溯矩阵中该 F 至少一条已自动的个数；
  - `最近回填`：日期 + 票号。

#### 6c. 规划回填（plan · 功能点 MD + plan HTML · 强制）

gw_code **收尾必做**：把本轮**已落地的全部实现**写回同目录规划真源（`README.md` + `plan-<REQ-ID>-<reqSlug>-<YYYYMMDD>.html`），要求 **MD 与 plan HTML 业务信息一致**（禁止只改 MD 或不回填 HTML）。

| 产物 | 必更新内容 |
|------|------------|
| **`README.md`** | 下表各节 + **`## 实现后对照（gw_code · YYYY-MM-DD）`**（见体例） |
| **`plan-*.html`** | 同步刷新 mod **`#c3` 功能点**（**索引表 + 每个 `fp-Fxx` 卡片的描述/实现说明/限制**）、**`#c4` 协议**、**`#c-reuse` 摸底**、**`#c-post-code` 实现后对照**；hero KPI / `meta-row` 注「gw_code 回填 · 日期」 |

**对照回填顺序**（按 diff / 实现记录，**每个已交付 Fxx 都要有着落**）：

1. **实现记录** — 票/Fxx、实现态、复用符号、用例、测试、状态（✅/🟡/未做）。
2. **追溯矩阵** — `自动化（gw_code）` 列改为「已自动 / 半自动 / 手工 / 阻塞 + 测试名或 mod_test」。
3. **功能点索引 + 功能点说明（逐行对照）** — 对 **每一行 Fxx** 更新索引表，并同步 **Fxx 卡片** 的「实现说明」「限制与边界」：
   - **实现态**（落盘后）：已有 / 已有·需业务对齐 / 改 / 新建；
   - **gw_code 落点**：`包路径` + **主符号**（`HandlerX` / `FriendService.Method` / `user_main.*`），禁止只写「待定」；
   - 可选列 **票 / 用例 / 备注**（与 plan 不一致、占位、待配表）。
4. **§4b 代码摸底** — Fxx 摸底表 + **已有模块与文件清单**：实现态、当前行为、本需求差异改为**实现后**表述。
5. **策划功能提取** — 各能力表 **「模块」** 列：最终 handler/service/entity 路径；标 **【新增】【修改】【复用】**。
6. **协议（服务端）** — 「待增」改已落地 Req/Res 名；字段表补本轮新增字段与 Fxx。
7. **元信息** — 管线 `code` 状态（全票 ✅ 或 `进行中·票xx`）。

**`## 实现后对照（gw_code · YYYY-MM-DD）`**（README 独立节；plan HTML mod **`#c-post-code`** 嵌入同文）：

| 块 | 写什么 |
|----|--------|
| **A. 功能点实现快照** | 表：`| Fxx | 票 | 落点符号 | 状态 | 说明 |`（与功能点索引一致，侧重「已编码行为」一句） |
| **B. 新增模块说明** | 每个**新建文件/包**一小节：`#### path（【新增】）` → 职责、对齐参考（§2b）、关联 Fxx/票 → **代码摘录**（仓库真实片段，10～25 行，含路径注释，非臆造） |
| **C. 大改模块说明** | 每个**实质改写**的旧模块（如 `service.go`、`friend.go`）：`#### …（【大改】）` → 相对 plan 差异、关键分支/存储变更、风险 → **代码摘录** + **调用链/时序**（优先 **Mermaid** `sequenceDiagram` / `flowchart`） |
| **D. 大变动说明** | proto/object/Redis 键/合服等与 plan 不一致处：**原因 + 票号**；无则「与 plan 一致」 |
| **E. 配图（可选）** | 静态图放 `doc/<大>/<小>/assets/`，README/HTML 用相对路径 `![](./assets/xxx.png)`；流程优先 plan HTML 内 **`<pre class="mermaid">`**（已引 `mermaid-init.js`），MD 里写同段 mermaid 源码 |

**代码摘录规范**：只贴**已合并进仓库**的代码；标明 `server/projectbreak` 相对路径；敏感配置打码；勿贴整文件。

**plan HTML 操作**：在 `#c5` 任务票之前或之后插入 section `id="c-post-code"`；TOC 增链；`gw-user-note` 壳保留空 body；与 README 删减版也可接受但**表行数不得少于 README 功能点对照表**。

体例详见 `gw_plan/DOC_TEMPLATE.md`「实现后对照」。

#### 6e. 新增 Go 文件头自检

- 列出本轮 **git 新增/实质改动** 的 `*.go`（含 `_test.go`）；每个文件 `package` 前须有文件说明块（见 §4），含 **作者 + 修改**（新建含 **创建**）。
- 在实现记录或回复附表：`| 文件 | 文件头（含作者/修改） |` 全 ✅ 方可标 code ✅。

#### 6f. test HTML 与执行参数

- 同步更新同目录 **`test-*.html`**：§02 两列与色块、§05–§08 **自动化状态列**（与 README 同文）、§覆盖度摘要、hero KPI；重生成时保留 **空 `gw-user-note`** 壳（`HTML_USER_NOTES.md`）。
- **resume**：plan/test html 中 `data-gw-skill=gw_code` 的补充 → 先实现/补测，再回填 MD 与 html，归档已处理意见。
- **gw_test-run**：`pkgs` / `run` / `mod` / `skip_mod` 改为仓库真实值；去掉「gw_code 后生效」若已生效。
- 元信息 **管线 code** ✅（票全完成时）；部分票可写 `code 进行中·票02`。

回归模式：用例表补「回归」行 + 测试注释含 bug 要点。

完成标准：票内行为有用例 ID 或豁免；**功能点索引逐行**已对照落点；**实现后对照**节含新增/大改说明（大改/新模块必有**文字+代码**；流程建议 Mermaid/配图）；**plan HTML `#c-post-code`** 与 README 同步；test HTML 覆盖度与仓库一致；当前环境命令可跑通本轮项。

## 验证（当前环境执行）

优先用 gw_test 写在 README 的参数块：

```bash
bash scripts/test/run_module_tests.sh --skip-mod --from-doc doc/<大模块>/<小模块>
bash scripts/test/run_module_tests.sh --dry-run -run <域> -suite
```

管线内 code 运行相关单测并预检场景，确认实际单测包和过滤条件，未映射模块显式传 --pkgs。review 通过后由 run 执行正式联调。缺二进制时参数块 `build: true` 或命令加 `--build`。

也可拆开写：

```bash
go test -race ./servives/<包>/... -count=1 -run 'TestG01'
```

集成命令对齐域 README；含 `mod_test -run <域> -suite`（见 4c）。

## 红线

- 无 gw_test 用例表就写测试/业务 → 禁止。
- 先写实现、后补测试（除非用户明确「仅复核、禁止改测试」）→ 禁止。
- 未读「代码摸底摘要」且在有索引时跳过 explore 大手写 → 禁止。
- 摘要标 **已有** 仍新建平行模块/重复 Handler → 禁止。
- **未对照参考模块**就新造 handler 流程、User 改法、service 分包 → 禁止。
- 实现记录未填 **实现态 / 复用文件** → 禁止标 code ✅。
- gw_code 完成却未回填 **plan README + plan HTML**（**功能点逐行对照**、**实现后对照**含新增/大改**文+代码**、大变动）→ 禁止标 code ✅。
- gw_test 阶段不许写的，本 skill 以外的 skill 也不代写测试 → gw_test 仍禁止写码。
- config 只改一侧 → 禁止。
- 本轮新增函数缺 Fxx/票/用例注释，或新增 `.go` 文件缺文件头说明 → 禁止。
- 给既有文件的单行钩子补 Fxx/票/用例注释 → 禁止。
- 改 `.proto` 却不跑生成链（**Windows：`.\scripts\build\build_services.bat` Step 1–2 成功**）、或手改 `*.pb.go` → 禁止。
- **手改 `generate/**` 下任意文件**（配表 JSON、生成 Go、msg 注册等均由表导出/构建脚本产出）→ **禁止**；需求改配置源或生成脚本，再跑项目既有生成命令（如 `generate/table`、build 里的 codegen 阶段），只提交生成结果。
- 新增/改 proto **字段无 `//` 注释** → 禁止。
- doc 有 C→S Req，却未在 `cmd/mod_test/scenarios` 注册对应 Action / Case → 禁止（纯客户端 Fxx 须在 doc 与自检表注明 N/A）。
- 新 mod_test 模块未 `RegisterAll`、未更新 `main.go` `printUsage` 示例 → 禁止。
- 可 GM 造数的场景却无任何 GM Setup（至少缺 `setgm`）→ 禁止。
- **改动 `proto/object`、`proto/db` 中已用于存库的字段**（删/改号/改类型/改语义）且 doc 无数据修复或升级方案 → **禁止**；gw_code 不得顺手「修历史」。
- 用改存库 proto 规避脏数据、合服残留、缺键 → **禁止**；应用兼容逻辑、GM/脚本修复或回 gw_plan 开迁移票。

## 管线位置

```text
gw_plan → gw_test → gw_code（本 skill）→ gw_review → gw_run → gw_pipeline 总报告
```

## 触发示例

- `/gw_code doc/season/shop_bundle 票 02`
- `gw_code TDD`（默认红→绿→自检）
- `gw_code 把待 gw_code 的 S0 用例自动化`

## 参考

- `cmd/mod_test/scenarios/shop/` — Req + GM Setup + Cases + validate
- `cmd/mod_test/scenarios/gacha/` — `gm:` 穿插、`CSGM*Req`、`Params`
- `cmd/mod_test/scenarios/wheel/` — `GMReqAction` + `GMStep`
- `cmd/mod_test/scenarios/template/` — 最小 Module 骨架
- `scripts/build/build_services.bat` — **Windows proto + codegen 真源**（gw_code 改 proto 后必跑）
- `scripts/build/build.sh` → `compile_proto()` — Linux 等价
- `systematic-debugging` — 修 bug / 联调失败
- `ai-regression-testing` — 回归测试意图（代码在本 skill）
