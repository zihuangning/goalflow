# 测试落盘体例

针对 §4c 高风险行，在既有用例的前置和断言中标明入口、冷/热、规模、计数口径、并发顺序或故障点、双方状态和重载预期。明确模拟能证明什么、还需哪种环境。


新域写在 `doc/<大模块>/<小模块>/README.md` 末尾「测试用例」。例：`doc/season/mission_play/`。旧域 `doc/guild` 等分册仍可保留原位置，但 test HTML 须全文含这些表。旧表缺列时补 **Req / Res预期 / 日志**，不删有效行。HTML 与 README 同目录，禁止 `reports/`。

## 分册「测试用例」

```markdown
## 测试用例

### 正常流程

| ID | Fxx | 场景 | Req | Res预期 | 日志 | 操作 | 预期 | 自动化状态 |
|----|-----|------|-----|---------|------|------|------|------------|
| SS-N-01 | F05 | 打包购买成功 | `CSBuyGoodsReq goods_id=90001 count=1` | `SCBuyGoodsRes goods_id=90001`；`bundle_goods` 含组内子包 | `InfoKv msg=购买商品成功 goodsId=90001 count=1` | 已 setgm，买母包 | 母+子 Reward 入包，组内 count+1 | 待 gw_code·**P0** |

### 客户端安全

| ID | Fxx | 场景 | Req | Res预期 | 日志 | 操作 | 预期 | 自动化状态 |
|----|-----|------|-----|---------|------|------|------|------------|
| SS-S-01 | F04 | 单买后再打包 | 先子包 `CSBuyGoodsReq`，再母包 `goods_id=90001` | `ErrCode_ResourceCannotBuy`；存档 count 不变 | `ErrorKv msg=已单独购买其中礼包，无法打包购买 bundleGoodsId=90001 buyCount>=1` | 先买子包再打包 | 拒绝且不改存档 | 待 gw_code·**P0** |

### 极值

| ID | Fxx | 场景 | Req | Res预期 | 日志 | 操作 | 预期 | 自动化状态 |
|----|-----|------|-----|---------|------|------|------|------------|
| SS-E-01 | F04 | 旧档缺 goods 键 | `CSGetShopReq` 后打包 `CSBuyGoodsReq goods_id=90001` | 成功；缺键视同 count=0 | `InfoKv msg=购买商品成功 goodsId=90001` | 旧档登录再打包 | 不写坏、不 panic | 待 gw_code·**P0** |

### 性能考虑

| ID | Fxx | 场景 | Req | Res预期 | 日志 | 操作 | 预期 | 自动化状态 |
|----|-----|------|-----|---------|------|------|------|------------|
| SS-P-01 | — | 并发打包 | 两请求同时 `CSBuyGoodsReq goods_id=90001` | 仅一次成功或 Actor 串行后限购正确 | `InfoKv`/`ErrorKv` 含 `goodsId=90001` | 同 uid 并发 | Actor 串行，结果一致 | 待 gw_code·**P2** |
```

**Req**：proto 消息 + 关键字段值；无客户端入口写 `—`。
**Res预期**：成功写关键 Res 字段；失败写 `ErrCode_*` 与存档是否变化。
**日志**：`DebugKv`/`InfoKv`/`ErrorKv` + `msg` + 关键 kv **可能值**（未知用 `<uid>` 这类占位）。尚无日志时写期望键值并标「待 gw_code 补 DebugKv」。
**Fxx 列**：填 README 功能点索引中的 **服务端** 项；纯客户端 F 在追溯矩阵标「仓库外」，用例可不建或标 `N/A`。
**场景列**：写 POINT 名（独立操作路径）。同一 POINT 下的等价类/边界用不同用例 ID 分行，不把边界值本身当成新 POINT。
**收尾**：补全 README「追溯矩阵」的 `用例 ID` 列；元信息 `管线 test` 改 ✅。

自动化状态（**gw_test 只写左列三行**；`已自动`/`半自动` 由 **gw_code** 自检后回写）：

| 状态 | 含义 |
|------|------|
| 待 gw_code·**P0** | 安全 / 资损 / 历史数据，等待 gw_code TDD |
| 待 gw_code·**P1** | 常规路径 |
| 待 gw_code·**P2** | 压测、难复现竞态 |
| 已自动 | gw_code 已落 `go test` 等（勿在 gw_test 阶段填写） |
| 半自动 | gw_code 已落 proto_test_client / mod_test 命令 |

## 测试计划（README.md 内节，或 05_测试计划.md 仅旧域/超长）

```markdown
## 风险执行清单

| 批次 | ID | 风险 | 优先级 | 对应文档用例 |
|------|----|------|--------|----------------|
| 冒烟 | R01 | … | S0 | SS-N-01 |

## 覆盖地图（两列 · gw_test 只填左列）

| 代码 | 方向 | 用例设计 | 自动化覆盖 | 说明 |
|------|------|----------|------------|------|
| C01 | 成功路径 | 已设计 | 待 gw_code | SS-N-01 |
| C07 | 跨服务 | 已设计 | 待 gw_code | 需排行环境 |
| C09 | 合服 | 不适用 | 不适用 | README 历史节 |
| C13 | 时间边界 | 待补充 | 待 gw_code | 缺用例时 gw_test 补行 |

- **gw_test**：`用例设计` = `已设计` / `待补充` / `不适用`；`自动化覆盖` **一律** `待 gw_code`（或 `不适用`）。
- **gw_code**：按实现结果改 `自动化覆盖` → `已自动` / `半自动` / `手工` / `阻塞` / `不适用`；并更新「覆盖度摘要」。

## 覆盖度摘要（gw_code 回填 · gw_test 留空表头）

```markdown
## 覆盖度摘要

| 指标 | 值 | 备注 |
|------|-----|------|
| 用例总数 | 24 | N+S+E+P |
| 已自动 | 0 | go test 等 |
| 半自动 | 0 | mod_test / proto_test_client |
| 手工可重复 | 0 | 表内注明步骤 |
| 仍待实现 | 24 | 含 P2 |
| **用例自动化率** | 0% | 已自动 / 适用用例总数，半自动、手工及本轮通过率另列 |
| **C01–C14 自动化** | 0/14 | 自动化列≠待 gw_code 的格数 |
| **F 有自动化** | 0/9 | 追溯矩阵自动化列 |
| 最近回填 | — | gw_code 批次/日期 |
```

## TDD 生成指引（gw_test 必填 · 供 gw_code 红绿）

写在「测试待确认」之后、「推荐执行方式」之前；test HTML 增 **§11 TDD 指引**。

```markdown
## TDD 生成指引

### 红绿顺序（建议）

1. S0 风险对应用例 ID（P0）→ 2. 余下 P0 → 3. P1 → 4. P2 / P

### 单测 / 集成落点（建议名）

| 用例 ID | 包路径（相对 servives/） | 建议 `Test*` 名 | 备注 |
|---------|-------------------------|-----------------|------|
| SS-S-04 | game/domain/player_actor/handler/shop | `TestSSS04_BundleAfterSingleChild` | 表驱动，期望来自上表 Res |

### mod_test（若域有模块）

| 用例 ID | Case 名（中文） | `-flow` 要点 | Setup GM |
|---------|----------------|--------------|----------|
| SS-N-01 | 打包购买成功 | `CSGetShopReq` → `CSBuyGoodsReq` | setgm + addDrop |

### 按票批次（对齐 README 任务票）

| 票 | 用例 ID | 说明 |
|----|---------|------|
| 02 | SS-S-04, SS-N-01 | F04/F05 |

### 日志 seam（gw_code 应补）

| 用例 ID | 期望级别 + msg + kv |
|---------|---------------------|
| SS-S-04 | `ErrorKv msg=已单独购买其中礼包 bundleGoodsId=…` |

### 引用

- 红绿体例：`~/.cursor/skills/tdd/SKILL.md`；Go 测试：`golang-testing`
- 期望值**只从本 README 用例表读取**，禁止在测试里按实现反推。
```

## 待确认

| 编号 | 问题 | 影响用例 | 状态 |
|------|------|----------|------|
```

## 验证命令

**gw_test**：在 README「推荐执行方式」写 `gw_test-run` 参数块，并给出：

```bash
bash scripts/test/run_module_tests.sh --from-doc doc/<大模块>/<小模块>
bash scripts/test/run_module_tests.sh -suite <mod>
bash scripts/test/run_module_tests.sh -run <mod> -suite
```

脚本会同时打印并执行相关 `go test` 与对应 `mod_test` 命令。HTML §04 同步该命令与参数表。gw_code 落地后同一命令跑相关单测 + `mod_test -suite`。当前 Windows 环境可执行。

**gw_code**：自检后回写 `pkgs`/`run` 为真实测试名；命令仍走同一脚本。

## 测试矩阵（F × 方向，README + HTML 必填）

README「覆盖地图」后增加：

```markdown
## 测试矩阵（F × N/S/E/P）

| Fxx | N | S | E | P |
|-----|---|---|---|---|
| F04 | SS-N-01 | SS-S-01 | SS-E-01 | — |
```

单元格填对应用例 ID（多条用 `<br>` 或逗号）；无覆盖写 `—`。

## 覆盖自检（落盘前必做 · README + HTML 同文）

写在「测试矩阵」之后、「测试用例」之前。有缺口先补用例；补不了的写入「测试待确认」，自检表结果填 `缺口` 并写原因。

```markdown
## 覆盖自检

| 检查项 | 结果 | 缺口 / 说明 |
|--------|------|-------------|
| ITEM 对齐现有 Fxx，POINT 对齐独立操作路径 | 通过 | F04=打包购买；POINT=单买后打包 / 直接打包 |
| 每个有范围的字段覆盖有效代表值、边界值、越界值 | 通过 | goods 限购：1 / Limit / Limit+1 → SS-N-01 / SS-E-02 / SS-E-03 |
| README 已有状态机时，E/S 覆盖非法迁移 | 通过 | 未解锁点入口 → SS-S-02 |
| 每个服务端 Fxx 至少 1 条用例（Fxx ↔ 用例缺口） | 通过 | 追溯矩阵已填 |
```

结果只允许 `通过` / `缺口` / `不适用`。`不适用` 须写原因（如无状态机、字段无范围）。

## HTML 测试报告（默认）

- 路径：`doc/<大模块>/<小模块>/test-<REQ-ID>-<reqSlug>-<YYYYMMDD>.html`（与 README **同次**、**同目录**；命名见 `doc/_registry/README.md`）
- 使用 `doc/_report/checkup.html`，按 `doc/_report/CHECKUP.md` 填写。依次加载 `report-moduleboard.css`、`report-checkup.css`，保留模板编号高亮脚本。宽表用 `table-scroll` + `table.data.dense`
- **禁止节选/摘要**：行数与 README 一致；**单元格正文一致**（Req/Res/日志/预期/自动化状态逐字同步，不得缩短成要点）
- **禁止**用「完整表见 README」充当 §05–§08 或 §11 正文
- **章节**（`board` · 与 README 测试节一一对应）：
  - §00 相关文件（链 README / plan / requirements-source）
  - §01 风险执行清单（**全表**）
  - §02 覆盖地图（C01–C14 **全表** + `.coverage` 色块）
  - §03 测试矩阵（F × N/S/E/P）+ **覆盖自检**全表
  - §04 追溯矩阵（F ↔ 用例 ID，与 README 同步）
  - §05–§08 **正常 / 安全 / 极值 / 性能** 用例（列：ID、Fxx、场景、Req、Res预期、日志、预期、自动化状态）
  - §09 测试待确认（T*）
  - §10 推荐执行（`gw_test-run` 参数 + bash 命令）
  - §11 **TDD 生成指引**（红绿顺序、建议 Test 名、mod_test Case、日志 seam）
  - §12 **测试用例原文附录**（README「测试用例」四类 Markdown 原表，逐字）
  - §02 覆盖地图须 **用例设计 + 自动化覆盖** 两列（gw_test 阶段自动化列均为待 gw_code）
  - **每节 `mod-b` 开头**写用途 / 含义（这段给谁看、列怎么读、读完能判断什么）
  - 侧栏 TOC 的 `<a>` **只允许纯文本标题**；禁止把表格或 §11 正文放进目录链接
- meta-row 必填；**产出人** = `git config user.name`（空则 `%an`），禁止 `Cursor gw_*`；KPI：用例总数、N/S/E/P、**待 gw_code 条数**（勿写「已覆盖%」误导为已有测试）
- **覆盖度摘要**：gw_test 只落表头/占位；**禁止**填非零自动化率
- README 元信息链到 `test-*.html`
