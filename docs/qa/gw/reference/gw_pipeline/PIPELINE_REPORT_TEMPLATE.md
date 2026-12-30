# GW Pipeline 总报告体例

§01 分列报告是否生成、实际交付结论、未验证范围。§06 对照 §4c 计划与实测、审查未关项和本轮证据链接。评分不改变阻塞结论。


**两层域**（强制）：`doc/<大模块>/<小模块>/`，禁止单层 `doc/<slug>/`。

**需求编号**（仅含 `requirements-source.*` 的域）：

- 全仓库递增 **`REQ-0001`** …，真源 **`doc/_registry/requirements.yaml`**（登记规则见 `doc/_registry/README.md`）。
- 无 `requirements-source` → **不分配 REQ**、**不落 pipeline 总报告**（先 intake + gw_plan 登记）。

**成对落盘**（md 与 html 同目录、**同基名**、同轮更新）：

```text
doc/<大模块>/<小模块>/pipeline-<REQ-ID>-<reqSlug>-<YYYYMMDD>.md
doc/<大模块>/<小模块>/pipeline-<REQ-ID>-<reqSlug>-<YYYYMMDD>.html
```

- `<reqSlug>`：registry 里该需求的 `title` 按 `doc/_registry/README.md` 规则生成（含策划原始需求名，可中文）。
- 示例：`doc/season/shop_bundle/pipeline-REQ-0001-每日-周礼包打包购买-20261224.md`

**同一需求复跑**：resume **覆盖更新同一对**（同 REQ-ID + reqSlug + 当日 YYYYMMDD）；跨日可新开日期并在 §00 互链上一份。

**MD 为真源**（UTF-8、LF；`## §05` …）。HTML 使用 `doc/_report/checkup.html` 与 `report-checkup.css`，按 `doc/_report/CHECKUP.md` 填充仪表、结论、四张数字卡、优先事项和正文。**由 md 填入** §01–§07；**每个 `section.mod` 含 `gw-user-note`**（`data-gw-report=pipeline`，见 `HTML_USER_NOTES.md`）。CSS/meta/§00 链 registry、README、同名 md、plan/test/review/run html；`nav-mini` 与 footer 须一跳打开子报告。**产出人** = `git config user.name`。

§07 **禁止**粘贴 `git diff` 正文；仅 `--stat` + 文件路径列表。

## 章节

| § | 标题 | 内容 |
|---|------|------|
| §00 | 相关文件 | **域** `<module>/<feature>`、**REQ-ID**、需求标题；registry 链；README、plan/test/review/run；**本对 md↔html**；模式 / 轮次 |
| §01 | 总览 KPI | **综合分** 0–100；交付结论；各阶段迷你分 |
| §02 | 阶段记分卡 | 阶段 / 状态 / 分数 / 权重 / 摘要 / 产物链接 |
| §03 | 阶段摘要 | 每阶段 3–6 行：完成项、门禁、F/票关系；**plan** 须写明 §4b **实现态**与「已有模块与文件」；**code** 须对齐复用/扩写 vs 新建 |
| §03a | **管线异常公示**（条件必填） | 若存在 **INVALID SKIP**、**first_run 未跑满 code**、**resume 仅单票/未闭环 P-001**、**plan 全功能 vs 代码大面积缺口** → 本节 **必填**（md 引用块 + html `.pipe-alert`）：写清 **异常类型**、**影响**（如黑名单/推荐未做）、**下一动作**（连续 gw_code 票号） |
| §04 | 待解决清单 | **二次执行主入口**；P-ID / 严重度 / 来源 / 描述 / 责任阶段 / 建议 skill |
| §05 | **管线执行记录** | **每轮、每 skill 一行**（见下表）；首跑与 resume 均追加，勿删历史行 |
| §06 | 门禁明细 | [PIPELINE_CHECKLIST.md](PIPELINE_CHECKLIST.md) PASS/FAIL/DRIFT |
| §07 | **改动总结** | **本轮管线触及的代码与文档**（见下表）；与 git 可核对 |

### §05 管线执行记录（必填列）

| 列 | 说明 |
|----|------|
| 序号 | 全局递增 `E-001`… |
| 时间 | 落盘时刻 (UTC+8) |
| 轮次 | `first_run#1` / `resume#2` … |
| skill | gw_plan / gw_test / gw_code / gw_review / gw_run / gw_pipeline |
| 范围 | 票号、Fxx、since/uncommitted、或「全域」 |
| 结果 | PASS / APPROVE / REQUEST_CHANGES / PARTIAL / FAIL / **BLOCKED(env)** / N/A（用户明文提前停某一阶段）。**禁止**编排者对 code/review/run 写 SKIP。**BLOCKED(env)**：环境/工具链跑不起来，登记 §04，**不阻断** review 与 pipeline 收口。 |
| 产物 | 本轮新增或更新的文件（相对 `server/projectbreak`） |
| 备注 | 门禁失败；explore；例外关键词；**digest-user-notes**（条数、U-id）；摘要缺口 |

resume 时在 §05 **追加**新块，并在同表或段末记：**关闭的 P-ID**、**§02 分数 delta**（原「§05 二次执行」内容并入此处，不再单开节）。

### §07 改动总结（必填）

1. **Git 范围**（二选一或并存）  
   - since：`base..HEAD`  commit 列表 + `git diff --stat base...HEAD -- <域相关路径>`  
   - 工作区：`git status --porcelain -- .` 中与本轮相关的项  
2. **按阶段汇总表**

| 阶段 | 类型 | 路径（可多行） | 说明 |
|------|------|----------------|------|
| plan | doc | … | README / plan html |
| test | doc | … | 用例、test html |
| code | code+doc | servives/…、cmd/…、test 回填 | 实现与自动化 |
| review | doc | review-*.md\|html、daily | 审查产出 |
| run | doc | run-*.html | 命令与结果摘要 |
| pipeline | doc | pipeline-*.md\|html、README 管线行 | 本报告 |

3. **域内影响**：3–5 条 bullet（业务/协议/测试可见变化）；无代码改动时写明「仅文档」。

编排者在每个子 skill **结束后**先写 §05 一行 + §07 增量，最后在 **gw_pipeline** 收口时写综合分并核对 md/html 一致。

## 记分规则（编排者填写，须可核对）

| 阶段 | 满分 | 扣分示例 |
|------|------|----------|
| plan | 100 | 缺 F/协议 -20；plan HTML drift -10 |
| test | 100 | 无 gw_test-run -30；S0 无对应用例 -15 |
| code | 100 | S0 仍待 gw_code -25；无实现记录 -20 |
| review | 100 | 域内 High 未修 -15/条；§10 未跟进 -10 |
| run | 100 | FAIL 退出 -30；未跑而标 run✅ -50 |

**综合分** = 加权平均（默认 plan 15% / test 15% / code 25% / review 25% / run 20%）。**run 仅在 review 无阻塞 High 后执行**；若跳过 run，综合分旁注「run N/A」。

## 待解决 P-ID

- 格式：`P-01`、`P-02`… 稳定 ID；resume **关闭**项加删除线，勿删行。
- 严重度：S0 阻塞 / S1 合入前必修 / S2 可跟进。
- 来源必须可点击到 `review-*.html` § 或 `run-*.html` §03。

## README 同步

元信息 **管线** 行示例：

`| **需求 ID** | REQ-0001 |`
`| **报告** | plan/test/review/run/pipeline 均带 REQ-ID 前缀（见 doc/_registry/README.md） |`

二次执行后更新该行与 **pipeline 成对 md+html** 的 §01–§07。

## MD 骨架（复制后替换占位）

```markdown
# GW Pipeline — <域>

## §00 相关文件与元信息
- 域：`<大模块>/<小模块>`
- 需求 ID：REQ-xxxx · 标题：…（[registry](../../_registry/requirements.yaml)）
- 模式 / 轮次：
- [HTML 版](pipeline-REQ-xxxx-<reqSlug>-YYYYMMDD.html)
- 子报告链：…

## §01 总览
…

## §05 管线执行记录
| 序号 | 时间 | 轮次 | skill | 范围 | 结果 | 产物 | 备注 |
|------|------|------|-------|------|------|------|------|

## §07 改动总结
### Git 范围
…
### 按阶段
| 阶段 | 类型 | 路径 | 说明 |
…
### 域内影响
- …
```