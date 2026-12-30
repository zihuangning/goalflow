# doc 落盘体例（gw_plan）

**范围**：`server/projectbreak` **服务端**交付；Unity/客户端仓库 **不在此产出任务票与用例**，策划里的 UI 仅在「策划功能提取」保留语义 + **客户端（仓库外）** 一段带过。

**新域默认**：`doc/<大模块>/<小模块>/` 下 `requirements-source.*` + `README.md` + 同目录 `plan-YYYYMMDD.html`。例：赛季关卡 → `doc/season/mission_play/`。**禁止**单层 `doc/<slug>/`、`reports/` 子目录、新建 `00_计划.md`、`01_*.md`（旧域 `doc/guild` 等保留，仅 patch README）。

## requirements-source（策划原文）

| 规则 | 说明 |
|------|------|
| 路径 | `doc/<大模块>/<小模块>/requirements-source.txt` 或 `requirements-source.md` |
| 内容 | **仅**策划粘贴原文：可含客户端/服务端、表格、图片说明；**禁止**写功能点提取、结论、待确认 |
| 图片 | 放 `doc/<大模块>/<小模块>/requirements-source/` + 原文内相对路径；或策划 Word 导出 md |
| 行号 | 保持 UTF-8、LF；功能点溯源用稳定行号 `requirements-source.txt` L12–L18 |
| **同主题逻辑冲突** | 先核对用户澄清、明确修订与正式规则，行号仅作定位；README 只落采纳后的规则，`策划出处` 引采纳行；必要时在 **待确认** 写一行「策划冲突消解：作废 L… → 采纳 L…」 |
| **特别注意** | 单独标题下的条文 **Hard**；须完整落入 README **§4c**（见下），不得只写在待确认或口头 |

规划前：若用户给的是摘要，先请其把**完整策划**写入 `requirements-source.*`，再跑 gw_plan。

## README.md（唯一规划 md）

**交付原则**：**策划功能提取**只写服务端（配表、Req/Res、校验、存档、回包字段）；UI/交互不进该节（仓库外一段带过）。**gw_code / gw_test** 消费协议表、字段、调用链。不写 User Stories/空泛评审。

建议章节（按序，可合并小节）：

1. **元信息**（固定字段，见下模板）：策划链、**管线状态** plan/test/code/review、同目录 `plan|test|review-*.html`；**用例 ID 前缀**（如 `SS-`）
2. **实现记录**（空表头，gw_code 填）：票 / 用例 / 测试函数 / 状态
3. **追溯矩阵（F ↔ 用例）**：小需求必填；`用例 ID` 列 gw_test 补全
4. **策划功能提取（开发可读 · 仅服务端）**：按**能力/请求链路**分小节；每节必须用下表写清 **C→S、S→C、存档、模块、配表**（禁止只写策划摘要）；UI 不进该节；段末 `(出处 Lx–Ly → Fxx)`
4b. **代码摸底摘要（gw_plan 必填；gw_test / gw_code / gw_review 优先读本节，避免重复 explore）**

**扫描代码后必须标注实现态**（禁止把「仓库里已有」写成「待新建」）：

| 实现态 | 含义 | gw_code 策略 |
|--------|------|----------------|
| **已有** | 行为已满足或仅差配置/配表；本需求可不改代码 | 补测/文档；实现记录标 **复用·无需改码** |
| **已有·需业务对齐** | 同文件/符号存在，但须按**新业务规则**收紧/扩展/改分支 | **在原函数/Handler 内改**；禁止平行新模块 |
| **改** | 明确要动已有符号或 proto/配置 | 最小 diff |
| **新建** | 仓库无落点，确需新文件/seam | 放已有包内优先 |

**Fxx 摸底表**（每行一条 F）：

`| Fxx | 实现态 | 文件路径（相对 server/projectbreak） | 符号/注册点 | 当前行为（一句） | 本需求差异 | CS Req/Res | 配表/Redis |`

**已有模块与文件清单**（按路径去重，摸底扫到就列，无则写「无」）：

`| 文件/包 | 关键符号 | 实现态汇总 | 本轮回用说明 |`

- 调用链 5–10 行 bullet；**禁止**粘贴 explore 全文。
- **plan HTML**：mod 内 **嵌入** §4b 两表 + 调用链、§4c 全表（与 README **同文同列**），不得仅写「见 README」。
4c. **策划特别注意（强制落实；原文有则必填，无则写「原文无特别注意节」）**

策划在正文或文末常单独写 **「特别注意」**（同类标题：`特别说明`、`研发注意`、`服务端注意` 等，以 `特别注意` 为首选检索）。**明确的硬要求优先，建议和讨论按来源标注**：存储形态、并发、跨服、离线、参考旧系统等须在本节落盘，并贯穿摸底与票。

**提取表**（每条 bullet/段落一行，禁止丢项）：

| # | 策划出处 | 特别注意要点 | 工程约束（存储/归属/一致性/并发） | 参考既有实现（摸底后填路径·符号） | 关联 Fxx / 存档节 | gw_test 关注点 |
|---|----------|--------------|-----------------------------------|-----------------------------------|-------------------|----------------|

- **工程约束**：写清数据存哪（玩家存档字段、Redis 键、World/Game 分工）、是否原子更新、离线/重登语义等；策划未写存储细节时，结合 §4b **已有** 模块推断，并在「待确认」标缺口。须标明 **热路径 DB/Redis 次数**、是否 **跨 UID 写 User**（默认禁止）→ [`gw_pipeline/GAME_HOTPATH_CONSTRAINTS.md`](../gw_pipeline/GAME_HOTPATH_CONSTRAINTS.md)。
- **参考既有实现**：代码摸底后为每行填可核验路径（如邮件列表、聊天拉黑、合服分组校验）；无合适参照写「待新建 seam」并说明理由。
- **与 §4b / §8 存档**：特别注意里的存储要求须在 **存档与运行时数据** 有对应字段或引用；冲突按 gw_plan 的来源优先级裁决，再写本节。
- **plan HTML**：mod **`#c-special-notes`「策划特别注意」**（本表或链 README 锚点）；pipeline review 必扫本节。

**§4c 工程验证**（有相关路径就填，不依赖“特别注意”标题）。相同路径可合并，数值区分估算和实测。用户追加条件标明来源，替换过时假设。

| Fxx / 入口→底层符号 | 单写范围、稳定身份、可变分组与实际部署 | 字段是否必要、Actor/Req/快照/存储来源及信任边界 | 保留与舍弃的状态、容量、失效 | 热/冷/最大批量预算与实测（DB、往返、命令、复制量） | 锁范围、提交点、失败保留项 | 验证 ID / 证据 |
|---|---|---|---|---|---|---|

5. **功能点索引**（`责任` 列仅 `服务端`/`配表`/`仓库外客户端`）：`Fxx` + **`实现态`**（与 §4b 一致）+ 可测摘要 + `策划出处` + **`gw_code 落点（文件路径优先）`**（与 §4b 交叉引用，**不写**三块长文）
5b. **功能点说明（Fxx 卡片 · 与索引一一对应）**：**每个 Fxx 一个小节**，三块必填（见下粘贴块）；gw_code 收尾时同步更新「实现说明」「限制」中的 🟡/✅ 与落点
6. **客户端（仓库外）**：一段带过；不出客户端票
7. **协议（服务端视角）**（见下专节）
8. **存档与运行时数据**
9. **配置表（字段级）**
10. **调用链 / 服务端行为表**
11. **历史数据与刷新**（见下）
12. **任务票**（仅服务端 gw_code / gw_test）
13. **待确认**、**风险 → 测试方向**
14. **审阅消化记录**（gw_pipeline resume 可选）：`| U-id | 来源 html#section | 已并入节 | resume# |`
15. **不写**测试用例表（gw_test 追加）

### 元信息 / 实现记录 / 追溯矩阵（粘贴块）

```markdown
# <需求标题>

| 项 | 说明 |
|----|------|
| **范围** | 仅 `server/projectbreak` 服务端交付 |
| **策划原文** | [requirements-source.txt](./requirements-source.txt) |
| **用例 ID 前缀** | `XX-`（如 `SS-`，与域 slug 一致） |
| **管线** | plan ✅ / test ☐ / code ☐ / review ☐（各阶段完成后改 ✅） |
| **需求 ID** | REQ-xxxx（[registry](../../_registry/requirements.yaml)） |
| **域** | `<大模块>/<小模块>` |
| **报告** | [plan-REQ-xxxx-<reqSlug>-YYYYMMDD.html](./plan-REQ-xxxx-<reqSlug>-YYYYMMDD.html) · test · review（链同目录最新文件） |

## 实现记录（gw_code 必填）

| 票 / Fxx | 实现态 | 复用文件/符号 | 用例 ID | 测试函数 / mod_test | 状态 |
|----------|--------|---------------|---------|---------------------|------|
| 02 / F04 | 已有·需业务对齐 | `servives/game/.../foo.go` `Bar` | XX-S-01 | `Test…` | 已自动 |
| 01 / F02 | 已有 | `.../CheckX` | — | — | 复用·无需改码 |

## 实现后对照（gw_code 收尾回填 · README + plan HTML `#c-post-code`）

规划阶段可留空或仅写「待 gw_code」；**gw_code 收尾必填**（与 `gw_code/SKILL.md` §6c 一致）。**禁止**只更新实现记录而不改 **功能点索引** 与 plan HTML。

### 必同步的 README 节

| 节 | 回填内容 |
|----|----------|
| 实现记录 / 追溯矩阵 | 票、Fxx、测试、状态 |
| **功能点索引** | **逐行**：实现态、**gw_code 落点（路径+符号）** |
| **功能点说明（Fxx 卡片）** | 每个 Fxx 更新 **实现说明**（落点符号）、**限制**（🟡→✅）；与 `#c3` HTML 卡片同文 |
| §4b 摸底 + 文件清单 | 实现后行为与差异 |
| 策划功能提取 **模块** 列 | 【新增】【修改】【复用】+ 路径 |
| 协议交互表 | 「待增」→ 已落地消息名 |
| **本节后文 A–E** | 新增/大改说明与配图 |

### A. 功能点实现快照

```markdown
| Fxx | 票 | 落点（主符号） | 状态 | 说明 |
|-----|-----|----------------|------|------|
| F02 | 01 | `friend.HydrateFriendListFromRedis` / `login` | ✅ | Redis 好友边 SET + 内存 friendLists |
```

### B. 新增模块说明（每个新建文件一小节）

```markdown
#### `servives/game/domain/service/friend/friend_social_sync.go`（【新增】）

- **职责**：Redis `FriendEdgesKey` SET 真源；`friend_edges_cache` 与内存 `friendLists`。
- **对齐**：公会盟侧列表 + 玩家 Redis 索引；热路径见 `GAME_HOTPATH_CONSTRAINTS.md`。
- **Fxx/票**：F02 / 01

\`\`\`go
// servives/game/domain/service/friend/friend_social_sync.go（摘录）
func (s *FriendService) HydrateFriendListFromRedis(ctx context.Context, ownerUID uint64) { … }
\`\`\`
```

### C. 大改模块说明（实质改动的旧文件）

- 写清 **相对 plan** 改了什么（上限、过期、合服门控、oneof 分支等）。
- 附 **10～25 行**仓库摘录 + **Mermaid** 时序/流程（plan HTML 用 `<pre class="mermaid">`，MD 写同源）。

### D. 大变动说明

proto / `object` / Redis 键 / 跨服与 plan 不一致时：**原因 + 票**；否则一行「与 plan 一致」。

### E. 配图

| 方式 | 路径 / 写法 |
|------|-------------|
| Mermaid | README fenced `mermaid`；plan HTML `<pre class="mermaid">` |
| 静态图 | `doc/<大>/<小>/assets/*.png`，相对引用 `./assets/...` |

plan HTML：TOC 增加 **§实现后对照 `#c-post-code`**，mod 内嵌上表与说明块；`meta-row` 可加「gw_code 回填 · 日期」。

## 追溯矩阵（服务端 F ↔ 用例）

| Fxx | 服务端摘要 | 用例 ID（gw_test） | 自动化（gw_code） |
|-----|------------|-------------------|-------------------|
| F04 | … | XX-S-01 | 待 gw_code |
```

大需求可扩展列为票、proto、配置；小需求保留上表两列用例即可。

### 历史数据与刷新（写法）

**历史存档 / 旧数据**（表格，每行一条结论）：

| 维度 | 填写 |
|------|------|
| **是否需改旧档** | `否` / `是（写明迁移点）` / `仅新字段缺省`；与 project 规则一致：策划未要求则默认 **不写迁移代码**，但须分析旧档行为 |
| **存档结构变更** | proto/db 是否新增字段；旧客户端/旧档缺字段时服务端行为 |
| **配置热更** | 上新 BundleGoodsId/新 goods 后，老玩家 `goods_infos` 无键时的互斥/限购 |
| **合服** | 若涉跨物理 world / rankGroup，单独一行；不适用写「无」 |

**跨天 / 周期刷新**（表格 + 简短说明）：

| 维度 | 填写 |
|------|------|
| **刷新入口** | 如 `GetShop` → `RefreshShopIfNeeded` |
| **时间字段** | 如 `ShopInfo.refresh_time`、用时区 API |
| **周期规则** | 配表 `Shop.Limit` 与日/周/赛季对应关系 |
| **本需求影响** | 跨天后限购计数是否清零；**F04 互斥是否随清零恢复**；客户端三态与沉底是否依赖刷新 |
| **gw_test** | 指 E 类：跨天前后、刷新边界时刻、旧 refresh_time |

无可则写「不适用」+ 一句原因，**不要省略本节标题**。

### 策划功能提取（写法 · 仅服务端）

**目标**：实现某能力时，开发能直接看到「发什么包、回什么包、改哪些存档、改哪些文件」，无需先翻协议节拼凑。

- **不按策划 UI 章抄**；按业务能力分小节（如：赛季窗校验、进战斗、通关存档、商店门禁、排行榜计分、GM）。
- **每小节固定一张表**（字段无内容写「—」或「无 C→S」）：

```markdown
### <能力标题>（Fxx）

| 项 | 说明 |
|----|------|
| **策划意图** | 1–3 句：服务端必须保证什么（不含 UI 文案） |
| **C→S** | 包装消息 + 子分支 + **关键字段与示例值**。例：`CSShopReq.buy_goods_req` → `CSBuyGoodsReq`：`goods_id`、`count` |
| **S→C** | 响应消息 + **客户端/联调依赖字段**（含 `error_info`、业务 body）。失败时写 `ErrCode_*` |
| **服务端存储** | **读**哪些路径；**写**哪些路径（proto 路径 + bag 段）。无变更写「只读」 |
| **模块** | `servives/.../handler/...`、`entity/...`、World 服务等 **文件或包**；新增逻辑标【新增】 |
| **配表** | 涉及的 `Tb*` / 字段；校验关系 |
| **出处** | `requirements-source.txt` Lx–Ly |

（可选）**推送**：仅服务端主动 Ntf 时另起一行，写消息名与触发条件。
```

- **禁止**：界面布局、NPC 气泡、按钮、弹窗步骤（→「仓库外」）；整节只有策划复述而无 Req/存档/模块。
- 与 **「协议」节分工**：提取 = 按能力串联；协议节 = 字段级全表。提取里 C→S/S→C 要写全消息链，字段细节可写「见协议节」但**消息名不能省**。
- 纯配表/离线能力（无 Req）：`C→S`/`S→C` 填「—」；但必须写配表验收与落点模块（如导表校验脚本、`Tables.go`）。

功能点索引表仍单独维护（不替代策划功能提取六列表，也不替代 Fxx 卡片）：

```markdown
| Fxx | 实现态 | 可测摘要 | 策划出处 | 依赖 | gw_code 落点 |
| F01 | 改 | … | L5–L6 | 配表 | `handler/...` |
```

### 功能点说明（Fxx 卡片 · README + plan HTML 必填）

**目的**：读 plan 的人不看代码也能知道「这条功能是什么、服务端怎么接、边界在哪」。

**写法**：索引表之后，`## 功能点说明`；按 F01…Fn 顺序，**每个 Fxx 一个 `###`**：

```markdown
### F01 · <短标题，动宾或名词短语>

| 项 | 内容 |
|----|------|
| **描述** | 策划语义：谁在什么条件下得到什么结果（2～4 句）。可写策划小节号如「§1.1 EPage」。 |
| **实现说明** | 服务端落点：`servives/...` 包/符号；读写的 `Social`/Redis 键；主流程一步（接受→双写好友边 等）。摸底后写真实路径；规划前可写「待接 §4b：Check* + FriendService」。 |
| **限制与边界** | 数值（如 ≤100）、资格（合服分组/功能未开）、时间（7×24h）、并发（幂等/拉黑优先）、**不含**（客户端 UI/送礼）；已知缺口标 🟡 |

- **出处** `requirements-source.txt` L5–L6 · **实现态** 改 · **依赖** TbEPage
```

**限制与边界** 常见项（无则写「—」或「无额外限制」，不要留空）：

| 类型 | 示例 |
|------|------|
| 数值 | 好友 100、入站申请 100、推荐批次 6 |
| 资格 | `IsSameRankGroup`、EPage 未开拒绝 |
| 时间 | 申请 7 天过期；离线 **严格** &gt;7 天可批量删 |
| 并发 | 重复 Req 以最新态；批量部分成功 |
| 仓库外 | 聊天本地过滤、资料页按钮态 |
| 占位 | 策划未给表 → `FriendLimits` / TbParam |

**plan HTML**（mod `#c3`）：索引表下增加 `<div class="fp-stack">`，每个 Fxx：

```html
<article class="tile t fp-card" id="fp-F01">
  <h3>F01 · EPage 开放门禁</h3>
  <p><b>描述</b> …（与 README 同文）</p>
  <p><b>实现说明</b> …</p>
  <p><b>限制与边界</b> …（可用 <code>ul</code> 多条）</p>
  <p class="hint">出处 L5–L6 · 实现态 改 · 落点 <code>friend_epage.go</code></p>
</article>
```

- TOC 可保留单一锚点 `#c3`；卡片 `id=fp-Fxx` 供 review 深链。
- **禁止**：只在 KPI 写功能点个数、索引表一行带过描述。

### 协议（服务端视角 · Req/Res · 字段级）

**读者**：服务端联调、gw_test、gw_code。**不是**客户端 UI 文档；UI 只在策划提取 +「仓库外」一段。

**无 C→S 变更时**：标题保留，写「无 proto 变更」+ 原因。

#### 1. 交互一览（Req ↔ Res）

按**界面场景 / 玩家操作**分行；一行 = 一次完整请求-响应（或明确写「仅推送」）。`oneof` 包装消息写清子分支名（与 `.proto` 一致，snake_case）。

| 场景 / UI | 玩家操作 | C→S 请求 | S→C 响应 | 推送 / Notice | 功能点 |
|-----------|----------|----------|----------|---------------|--------|
| 打开商店 | 进入页签 | `CSShopReq.get_shop_req`（`CSGetShopReq`） | `SCShopRes.get_shop_res`（`SCGetShopRes`） | — | F02 |
| 购买 | 确认购买 | `CSShopReq.buy_goods_req` → `CSBuyGoodsReq` | `SCShopRes.buy_goods_res` → `SCBuyGoodsRes` | — | F05 |

- **Gate 长连接**：默认 CS/SC（`proto/cs`）；若有 SS、Chat、独立 Notice，另表或加列。
- **嵌套**：表中可用 `父.oneof字段 → 子消息`；字段表再展开子消息每一列。

#### 2. 本轮 proto 变更

首行加粗：**无** / **有**（列出新增/改字段/新消息 ID）。有变更时同步改票「协议」改动面。

#### 3. 字段说明表（C→S / S→C）

**每一行 = 一个逻辑字段**（可合并同义多列，如 `goods_id` / `count` / `order_id`）。类型写 proto 类型或 `repeated X`；嵌套写 `父.子`。

| 消息 | 字段 | 方向 | 类型 | 必填 | 用途（本需求） | 功能点 |
|------|------|------|------|------|----------------|--------|
| `CSBuyGoodsReq` | `goods_id` | C→S | `int32` | 是 | 打包传**母** `Shop.Id` | F05 |
| `SCBuyGoodsRes` | `bundle_goods` | S→C | `repeated UIntKVPair` | 否 | 仅打包成功：子 goods_id→本次 +count | F05 |

写清：**谁填**（客户端固定 / 服务端回显 / 仅某分支有值）、**与配表/存档的对应**、**空值含义**。

#### 4. 待扩展 proto

| 消息 / 字段 | 建议 | 阻塞待确认 | 说明 |
|-------------|------|------------|------|

#### 5. 错误码（客户端可见）

| 场景 | `ErrCode` / `ErrorInfo` | 文案或日志要点 | 功能点 |
|------|-------------------------|----------------|--------|

#### 6. 真源

- `.proto` 路径：`proto/cs/shop.proto` …
- 生成物：`proto/cs/shop.pb.go`（规划**不改**生成物，只描述）

摸底时从 `proto/cs`、`proto/object` **对字段**，禁止只抄消息名不写用途。

**实现阶段（gw_code）**：上表每一 C→S Req 须在 `cmd/mod_test/scenarios/<域>/` 有对应 Action；每个 Fxx 有 Case 或注明纯客户端；见 `gw_code` skill §4c。  
**存库 proto**：gw_code **禁止**破坏性修改 `proto/object`、`proto/db` 已落盘字段；需改存量时须在「历史存档」写修复/升级路径，**单独票**，不得与功能票混改。

## HTML 报告（默认 · 全文）

- 路径：`doc/<大模块>/<小模块>/plan-<REQ-ID>-<reqSlug>-<YYYYMMDD>.html`（与 README 同目录；`REQ-ID`/`reqSlug` 见 `doc/_registry/requirements.yaml` 与 `doc/_registry/README.md`）
- 使用 `doc/_report/checkup.html`，按 `doc/_report/CHECKUP.md` 填写。依次加载 `report-moduleboard.css`、`report-checkup.css`，保留模板编号高亮脚本。
- **必须**：
  - `report-toc` 侧栏目录（锚点 `#c0`…）与 `nav-mini`（可选）：链 `README.md`、`requirements-source.*`、同目录 `plan-*.html`、策划附图
  - hero：**`meta-row` 必填**，之后为 `tldr` 和四张 KPI 卡（产出时间、产出人=`git config user.name`、工具 `gw_plan`、域；禁止 `Cursor gw_plan`）
  - **MAIN** 在 `main.board`：每节 `section.mod.*` + `mod-h`/`mod-b`；与 README **同等信息量**；禁止仅摘要
  - `footer` 链 md/策划；可加 `span.doc-provenance` 重复产出元信息
- 章标签 `mod-h .tag`（§00 范围 …）与 README 大纲对齐；段落编号用 `ol.num-list`
- **协议（服务端视角）**单独 `mod tech`：须含 Req/Res 表、字段表、错误码，与 README 同节同信息量

## 旧域兼容

- 已有 `00_计划.md`：合并进 README 后**不再更新** 00_；新需求只改 README + html
- README「分册」表改为「相关文件」：策划原文 + HTML