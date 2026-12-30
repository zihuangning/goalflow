# GoalFlow 测试用例清单

| 编号 | 操作与风险 | 断言 | 入口 |
|---|---|---|---|
| GF-SYNC-DATA-301 | 8 组本地/远端版本 × 是否待传 | 待传优先，无正基线禁止覆盖，只拉更新版本 | gw.cjs data |
| GF-INBOX-ERROR-301 | 已丢弃、已澄清再次转任务 | 返回 false，整份状态不变 | gw.cjs inbox |
| GF-INBOX-DATA-302 | 随机恢复、暂缓、丢弃、失效 ID、保存失败 | 每步状态与独立模型一致，失败回滚 | gw.cjs property |
| GF-AI-DATA-301 | 两项目同节点 ID，切换与回包交错 | 只将有效响应写入原项目 | gw.cjs property |
| GF-SYNC-DATA-302 | 双 Owner 连续正确、过期、未来及强制写入 | 逐步核对两个快照，冲突不推进版本 | gw.cjs property |
| GF-CONFIG-BOUND-301 | 生产配置允许短信降级，检查空、15、空格填充和 16 字符密钥 | 去空格后至少 16 字符 | go -C server test ./internal/platform/config |

v9.42 新增分钟精度测试（工作日 59/60/61/120 × 周末 30/60/90，核对周容量与排期），以及收件箱失效 ID 和重复失败不改变任务树。运行 `node scripts/gw.cjs inbox plan`。

用例总览：模块 × 覆盖层。生成于 2026-11-25（测试基建落地），随套件增删手动同步。
运行方式见 [TESTING.md](TESTING.md)。需求到用例的对照见 [spec/test-map.md](spec/test-map.md)；82 条 UI Story 见 [qa/STORY-CATALOG.md](qa/STORY-CATALOG.md)。

**总量**：随套件增减；默认门禁 `node scripts/tests/run.cjs` 约 66 套件。运行见 [TESTING.md](TESTING.md)。

### v9.25 时段文案与 a11y（晨计划 / inert / landmark）

- `unit-v925-daypart.cjs`：`daypartCopy` 分档（含 &lt;11 早安、`#rtOk` 文案）、`proposedStartLabel`（🕐 / 尚未写入 / ⚠ 未排开始）。
- `verify-v925.cjs`：`refreshDaypartChrome`、`syncModalBackgroundInert`、`main.main`、弹窗 ghost `--ink-2`、移动脚栏 44px、`agent-test-guardrails` + `check-test-tampering.cjs`。
- 可评审增补表：[`qa/cases-enrich-20261221.md`](qa/cases-enrich-20261221.md)（矩阵 **T-15 / T-16**）。
- Story：时段 UI 仍走 suite **day-boundary**；inert/焦点/心情名称为手测或后续 Story。

### v9.29 覆盖补齐（桑基 / ICS / 提前完成 / T-05·T-08）

- `unit-sankey-layout`：空视图、列坐标、叶高下限、父子包络。
- `unit-export-ics`：无事件 toast、定时/期限/循环叶子、完成与父节点排除、跨项目 UID。
- `unit-pull-forward-bounds`：提前不足 10′ 不询问；确认后后续时刻已变则 toast 且不重排。
- `smoke-t05-mit-exec`：实跑 `peach-hero` / `peach-section--exec` / `#peachExecAll` 折叠。
- `smoke-t08-quick-capture`：实跑 `openQuickCaptureModal` 空输入、捕获关层、打开失败。
- Story 套件 `day-boundary`（去调整 / 保持计划 / 跨日拒交）2026-12-21 桌面+移动 0 失败。

### v9.19 跨日执行与晨晚记录

- `flow-day-rollover.cjs`：模拟本地时钟跨年、页面挂起与重开、零点轮询前完成、主树或 meta 拒写与重试。核对跨项目同 ID、习惯复位与连续打卡、过期时刻、固定期限、预选失效和确认来源、跨日弹窗拒写、晚总结保留明日已有排程。

### v9.18 全项目周计划、周期回顾与晨晚提醒

- `weekly-rhythm.spec.cjs`：桌面和手机验证从汇总经晨计划跳转、周一提醒顺序、晚总结保存关闭、承诺改选和拒写重试、跨项目同编号重点、失效确认、周预算、回顾改派和草稿隔离。360px 长清单实际点击最后一行、总结末项和保存按钮。
- `unit-v836-week-review.cjs`：跨项目普通任务不被分数或前 12 名截掉；排除未来、归档、等待和阻塞；甲项目逾期不应消掉乙项目同编号停滞。`flow-audit-completion-review.cjs` 验证行内补行动不被整份回顾覆盖。

### v9.17 全项目顶栏、分区和弹窗可达性

- `section-layout.spec.cjs`：双项目含同 ID 叶子、另有归档项目，切换后今日、规划、洞察统计不变；手机展开顶栏核对全叶。明暗主题检查底色和侧边线，1024px 检查右栏收起后的时间流；长树展开末行后无内部滚动，能操作同步按钮。
- `dialog-reachability.spec.cjs`：桌面、手机及横屏在任务操作、晚总结、晨计划、基础设置和项目设置中将正文滚到底，检查最后一项实际命中、横向溢出、总结框高度及脚栏按钮可操作性。

### v9.13 移动交互与布局

- `mobile-execution.spec.cjs`：展开清单和新增习惯、只看项目与全局时间流、跨断点切换、捕捉后澄清到另一项目并刷新、汇总隔离、清空/收工/恢复待办互斥。360、390、900 宽及 360×420、844×390 短屏检查日期、晚总结及脚栏；长名称检查内部滚动宽度和操作热区。
- `today-viewport.spec.cjs`：直接点按底栏所在位置的抽屉「周回顾」，验证实际命中；连点汇总不切换项目，退场后能操作汇总。
- `archive-restore.spec.cjs`：抽屉与切换器归档只读、拒写回退、重试后刷新仍恢复，活动树与筛选不变。
- `mobile-settings.spec.cjs`：设置分组、首周备份提示与显式定位、折叠后校验失败保留草稿，桌面仍平铺。

### v9.24 旅程三处

- `verify-v924`：示例条只留「去规划」；桌面 MIT 行与移动时间流头露出「换一批」；跨日晨/晚说明停留到手动关闭。

### v9.12 项目管理与排期

- `unit-planning-boundaries`：跨日旧时刻、明确午夜与仅日期、工作日/周末及 AI 补排、分钟排序、前后 10 分钟间隔、自动与手动提醒、恢复归档和提到今天拒写、过期撤回。验证预览不提交、确认只提交一次、跨项目同 ID 避让、锁过期及项目负荷。
- `verify-v910` / `verify-v912`：入口版本和脚本顺序、排期纯计算边界、项目命令与页面接线。`flow-today-execution`、`flow-today-pool`、`flow-goal-lifecycle` 覆盖今日执行与项目生命周期。
- `today-wf-rank-repack.spec.cjs`：360 / 900 px 检查改时按钮、预览无横向溢出、Esc 取消、确认调整与刷新保留锁定；结合 `today-schedule-order`、`today-global-mit`、`today-hub-full-pool` 和 `storage-and-undo` 检查全局排序、筛选和存档拒写。

### v9.11 跨页面数据一致性

- `storage-and-undo.spec.cjs`（桌面 / 移动）：删除末项目与完整备份、空档解析、清空后撤销、另一标签页切换、拒写保留草稿及重试刷新。覆盖项目与时段、习惯、提醒、最小动作、自动顺排、晨计划预选、晚总结处置和整单、回顾清单。
- 同一组任务比对项目筛选前后顶栏、执行清单、时间流、汇总容量；对照日历热力与明细、晚回顾、周重点及履约快照。验证部分旧日志、50 分钟番茄、不同项目同 ID、失效历史定位与固定失败。
- `flow-audit-completion-review`、`flow-time-travel`：重复完成或取消、跨天习惯、KR 增量回退、循环任务和已复位习惯按日期与双键对账。`flow-storage-boundaries`、`flow-goal-lifecycle`：显式空档与孤立节点边界，拒写不新增待同步状态。
- `today-global-mit`、`today-hub-full-pool`、`today-viewport`：移动侧栏保留连续切换行为，单次进入汇总后先关闭抽屉，再实际点击专注、完成和返回。
- `today-wf-rank-repack`：固定 08:00 验证新第一项目优先占用 08:05、第二项排在 09:15；指定 18:30 只够一项时，保留两项原时刻和提醒；顺位拒写时不继续重排。

**暖桃今日 · 双视口（≤900px，2026-12-01）**：断口与 `isPeachMobile()` / `isMobileLayout()` 一致（900px）。自动化分层：

| 符号 | 含义 |
|------|------|
| U | `scripts/tests/unit/*` |
| S | `scripts/checks/smoke-*` |
| V | `scripts/checks/verify-*` |
| E | `GF_E2E=1 node scripts/e2e/run.cjs`（1280 / 390） |
| H | 手测（窄屏 360px + 桌面 1280px，见 `@goalflow-mobile-layout`） |

### 双视口用例矩阵（今日页 · 暖桃）

| ID | 场景 | 桌面（>900px）预期 | 移动（≤900px）预期 | U | S | V | E | H |
|----|------|-------------------|-------------------|---|---|---|---|---|
| T-01 | 默认进入今日 | 三栏 `peach-body`：项目栏 + 中栏执行 + 右时间流；`peach-nav` 四 Tab 可见；`mtab` 隐藏 | 单顶栏 + 底栏 `mtab`；`peach-nav` 隐藏；无页级横向滚动 | | | v837–842,853 | 壳/导航 | H |
| T-02 | 点项目卡片过滤 | 左栏 `data-peach-wf`：仅过滤今日行动，不进 hub；`activeWorkflowId` 不因过滤改变 | 同逻辑；不误触 ▲▼；过滤后列表刷新 | unit-v848 | | v850 | | H |
| T-03 | 今日汇总（内联 hub） | `sideTodayHub` / 汇总入口 → `body.today-sub-hub`；`#todayHubPanel` 显示；`.today-exec-only` 隐藏；**再点汇总入口 toggle 回执行且 `todayWfFilter` 不变**（v9.01） | 先 ☰ 开抽屉再点汇总；hub 不溢出；`thub-page` 可滚；`#thubBackExec` 回执行；连点汇总不误触项目过滤 | unit-v901 | | v851,853,901 | `story-t03-hub-toggle` · `today-viewport` | H |
| T-04 | 顶栏总览（`peach-top-today` / `#peachTodayHead`） | 顶栏槽全项目进度/心情；hub 时 `#pthBackExec` 在 `peachTopTodayStripHtml` | 移动 `peach-top-mood` ≥44px；中部 `#peachTodayHead` 藏（v8.64） | | | v851,853 | `today-hub-full-pool` | H |
| T-05 | MIT / 执行清单 | 桌面 MIT 色条 `peach-hero`；分区 `peach-section--exec` | `peach-mit-off` 折叠规则；窄行文案不叠、无横滚 | | smoke-t05-mit-exec | v839,841,843 | | H |
| T-06 | 项目 ▲▼ 顺位 | `applyWorkflowTodayOrderMove` → 确认「重新排程 / 仅改顺序」；顺位影响预算与逾期名额 | 同逻辑；`confirmModal` 脚栏钉底可点、不挡键盘区 | unit-v852 | smoke-v852 | v852 | `today-wf-rank-repack` | H |
| T-07 | 链高亮（默认关） | `prefsChainHighlight` 默认关；开启后仅同项目 `chain-on` / `chain-dim` | 长文案行、chip 折行不错位 | flow-v873 | | v850 | | H |
| T-08 | 快速捕捉 | 弹层 `openQuickCaptureModal` + 默认时间字段 | 移动全屏/脚栏；`cap-fields` 不溢出 | | smoke-t08-quick-capture | v844 | `story-journey-capture-quick` | H |
| T-09 | 侧栏时间流 / 收工 | 右栏 `renderTodayAside`、完成记录进流；**`#peachExpandAttn` → `#smartModal` 全量关注（空态也有反馈，v9.01）** | 能量卡 `peach-m-card--energy`；收工文案「今夜已收工」；移动关注卡同逻辑 | | | v843,844,901 | `story-journey-attention-full` | H |
| T-10 | 底栏进规划 | 顶栏/壳/`data-nav="plan"` 直达规划 | 底栏点 **规划** 高亮 **规划**（`switchView` → `navOn=name`，v8.64+） | | smoke-v853 | v833 | 规划高亮 | H |
| T-11 | 汇总全量池 vs 过滤 | hub / `openTodayScheduleHub` 用 `respectFilter:false`；合并排期含 `thub-wf-tag` | 与桌面同一数据口径；移动 hub 内「今日只看」跳过滤执行 | unit-v848、unit-v884 | | v850 | `today-hub-full-pool` | H |
| T-12 | 顶栏总览 / 设置持久 | `.peach-top-today` / 桌面 `#peachTodayHead`；问候与称呼 | 移动藏冗余 `tb-more`/搜索；设置仅存基础设置内备份 | unit-v851 | | v851 | 顶栏总览 | H |
| T-14 | 项目设置 / AI 重分解 | `#workflowMetaModal` 保存/取消关弹窗；`#wfmAiRedo` 确认后关项目弹窗；无 Key 走 `#smartModal #apiKeySave`；删除二次确认可取消 | 同左；`confirmModal` 脚栏可点 | | | v903 | `story-journey-project-*` · suite **ai** | H |
| T-15 | 晨计划时段与 MIT 建议口径 | &lt;11 仍「早安」/`#rtOk`；≥18 晚上标题与保持文案；MIT 与预览共 `proposedStartLabel` | 同左；390 脚栏 btn min-height 44px | unit-v925 | `a11y-v925-ritual` / `a11y-v925-evening` | v925 | day-boundary | H |
| T-16 | 仪式弹窗 a11y | 打开晨计划 `.app-shell`+`.mtab` 带 `inert`；关后移除；焦点 `#rtAdjust`；`main`+clip h1 | 心情 `aria-label` 含时段+分；晚总结焦点 `#rtNote` | verify-v925 | `a11y-v925-ritual` / `a11y-v925-evening` | v861,v925 | day-boundary | H |

\* **E2E**：`today-viewport.spec.cjs`（壳、**移动规划 Tab 高亮**、hub↔执行、**汇总连点 toggle**、`.peach-top-today` vs `#peachTodayHead`、心情）；`today-hub-full-pool.spec.cjs`（T-03/T-11）；`GF_E2E=1 node scripts/e2e/run.cjs` 发版前手跑。

### 高风险缺口追踪（暖桃今日 · v8.50+）

| 缺口 | 风险 | 桌面守护 | 移动守护 | 建议补齐 | 优先 |
|------|------|----------|----------|----------|------|
| hub **多入口 toggle**（侧栏/旅程条/导航/顶栏返回） | 连点误触项目过滤或卡在 hub | `story-t03-hub-toggle` 等 | 移动 `summary`+`drawer-stays` | ✅ smoke 套件（v9.02） | P0 |
| Peach **关注区** 非经典 `#zoneAttention` | 点「查看全部」无反馈 | `story-journey-attention-*` | 同左 | ✅ smoke 含 inbox-seeded | P0 |
| **项目设置** 重 AI 分解不关弹窗 / 无 Key 埋在工作流层 | 用户卡在 `#workflowMetaModal` 或静默失败 | `story-journey-project-ai-redo-*` | 同左 | ✅ ai 套件 + `verify-v903` | P0 |
| **侧栏汇总** 真实双击 toggle | 只测一次点击漏回归 | `story-t03-side-hub-double-click` | — | ✅ smoke | P1 |
| 捕捉 → **全量关注** 链路 | 移动收件箱入口与关注弹窗脱节 | `story-journey-capture-then-attention` | 同左 | ✅ fill-enrich | P1 |
| hub 模式 × 窄屏布局 | 汇总页横滚/折行异常 | `verify-v851` + layout `today-sub-hub` | `verify-v853` + mobile hub/pth | ✅ `today-hub-full-pool`；360px 手测 | P0 |
| 顶栏 hub 态 `#pthBackExec` | hub 内无法回执行 | `verify-v853` → `peachTopTodayStripHtml` | 同左 | ✅ `today-hub-full-pool` 桌面+移动 | P0 |
| v8.50+ 能力未成对 verify | 只守一侧 CSS 回退 | v850 偏逻辑串 | v853 补移动规则 | 新能力：**layout + mobile 各 1 条** verify | P1 |
| 项目 ▲▼ × `confirmModal` | 移动脚栏点不到/误触 | unit-v852 + smoke-v852 | v843 脚栏；v852 绑定 | ✅ `today-wf-rank-repack` 双分支 | P1 |
| `isPeachMobile` 分支 vs hub | hub 下仍走移动隐藏脉搏等 | 少 | v841 脉搏并入 head | 手测：hub + 390 宽「心情/执行」同屏 | P1 |
| 链高亮 × 窄行 | 压暗 + 长文案叠字 | v850 + **flow-v873-chain-highlight** | 手测折行 | E2E 开链 DOM（可选） | P2 ✓flow |
| **改时后真实行序** | 单测绿了但 DOM 仍 9/10 字符串序或 MIT 位首 | `unit-v881`+`compareHm` | `flow-v881` | **`GF_E2E` `today-schedule-order.spec.cjs`** desktop+mobile | **P0** |
| 双视口无行覆盖率 | 渲染回归靠目测 | unit 不覆盖 DOM | verify 字符串 | 维持：**V+S+E+H 四件套**；不引入 jest 行覆盖 | — |
| `TEST-CASES` 与 v837–846 脱节 | 评审漏测旧 peach 守卫 | verify-v837–846 仍在 checks | 同左 | 大改今日时 grep 上表 ID 全勾 | P1 |

**缺口闭合顺序（推荐）**：① 跑通 `GF_E2E=1` hub 用例（T-03/T-11）→ ② 发版勾选 T-01–T-06 手测 → ③ 新 PR 默认带 verify 双 CSS。

## 业务与存档一致性（v8.82）

- `unit-today-global-mit`：跨项目最早排期、固定优先、同 ID 按所属项目解析、无排期优先级兜底，以及项目筛选不改变全局 MIT。
- `today-global-mit.spec.cjs`（桌面 1280 / 移动 390）：项目切换后汇总和时间流口径保持一致；异项目 MIT 不插入本项目清单；点汇总专注显示计时，点完成刷新 MIT 并回读所属项目存档；晚总结同 ID 预选落到正确项目。
- `flow-audit-completion-review`：跨项目完成/撤销、番茄评分与回顾补行动；验证日期窗口、重名节点、放弃不计为完成、计数不叠加，以及完成写入失败撤回并可重试。
- `flow-storage-boundaries`：坏导入不覆盖；旧档报告异常且无关合法编辑不覆盖原始异常；快照只替换目标树；完整文件备份保留 meta。
- `flow-ai-project-race`：响应返回前切项目或改目标时不应用旧结果；目标不变仍可拆解。
- `flow-v881-schedule-persist` / `today-schedule-order.spec.cjs`：行内和时间流改时确实落盘，刷新及翻页不改变既有排期，时间流不调用浏览器原生弹窗。
- `flow-goal-lifecycle`：清空未成功保存时保留内存和本机键；成功清空后仍可撤销。
- `today-viewport.spec.cjs`：移动顶栏心情钮在 360 / 390 / 900px 均可触控且无页面横向溢出；桌面当前项目进度与全项目总览分开；移动点底栏规划高亮 `#view-plan`；**侧栏今日汇总连点 toggle 且 `todayWfFilter` 不变**（v9.01）。
- `unit-v901-hub-toggle` / `story-t03-hub-toggle` / `story-journey-attention-full` / `verify-v901`（v9.01）：汇总入口 toggle；Peach「查看全部关注区」→ `#smartModal`（含空态）。
- `flow-v873-chain-highlight`：`prefsChainHighlight` 默认关；开启后 `chainFocusIdSet` 与 `rowChainOpts` 同口径 `chainOn` / `chainDim`。
- `smoke-v852`：`confirmModal` stub true/false → 重排 vs 仅改顺序（补 unit-v852 UI 链）。
- `unit-v884-hub-full-pool` / `today-hub-full-pool.spec.cjs`（v8.84）：执行区「今日只看」时 hub 合并排期仍含其它项目时刻；`thubBackExec` / `#pthBackExec` 返回执行且过滤键不变。
- `today-wf-rank-repack.spec.cjs`（v8.84）：侧栏 ▲ 触发 `smartModal`，「仅改顺序」保留原时刻、「重新排程」清空并重算各项目开始时间且顺位写入 `todayWfOrder`。

## 页内反馈与 AI 超时（v8.83）

- `flow-webview-feedback`：拖拽防环（含等待确认时树发生变化）、合法移动与保存失败回退、通知权限失败时的页内提示、项目与全局超预算横幅、到点桌面通知不变、拆解结果不重复提示、仅统计今日已排叶子、AI 响应体超时取消及 HTTP 错误分类。不调用真实 AI 服务，不等同原生 WebView 实机测试。

## 浏览器存档失败与恢复（v8.85）

- `storage-and-undo.spec.cjs`（桌面 / 移动 Chromium）：旧标签页不能覆盖新存档；删任务后另做编辑再撤销，已保存的新编辑不丢失；跨项目收件箱澄清、采纳回顾行动、换 MIT 写入失败都会回退。快速捕捉、手工解析、设置和周回顾拒写后仍保留草稿，周回顾取消恢复焦点。AI 用模拟响应验证替换树失败后原树、活跃引用和存档不变；另验归档后清单恢复，以及实际触发 `focus` 后补发、重设和去重。
- `storage-and-undo.spec.cjs` 补充：搜索打开不同项目同编号任务，以项目和节点判断今日归属；设置的半填时段不得丢失或关窗，补齐后可保存；旧回顾只移除来源可匹配的待确认项，保留歧义、其他项目和已采纳项，拒写时回退回顾与待确认队列。
- `unit-v886-sync-revision.cjs`：只读初始化不写设备 ID；旧档无 `meta.sync` 时 `setStoredMeta` 补齐 revision=0 且不落 deviceId；联合提交拒写回滚；重试只递增一次，相同内容不递增。
- `flow-v888-import-sync-meta.cjs`：完整备份带 `sync.revision` 恢复后递增并落盘；无 sync 字段备份首笔提交 revision=1。
- `flow-reminder-ai-archive`：归档写入失败后不庆祝、未开始或已归档项目不提醒、同日补发和跨日不补、AI 整批验证与失败回退。
- `hash-nav-regression.spec.cjs`：用无存档的桌面 / 移动 Chromium 验证五视图冷启动、同页 hash 路由、未知片段，以及带日期日历 / 尺度的 URL 和控件同步。

逐功能的数据来源、写入入口和边界见 [业务与数据一致性审计](dev/business-data-audit.md)。

## 覆盖矩阵

| 模块 | 关键行为 | unit | flow | smoke | verify |
|---|---|---|---|---|---|
| 竞品 P0（v8.31） | Skip 换一批/清轮、祖先链、日时间轴投影、休息分钟、收件箱保鲜、`searchAll` | ✅ unit-v831-features 31 | | | ✅ v8.31 |
| 暖桃今日双视口（v8.53–54） | hub 内联/顶栏总览；`verify-v853` 双 CSS；`smoke-v853` matchMedia 六场景；`GF_E2E` Playwright 1280/390 | | | ✅ smoke-v853 | ✅ v8.53–54 |
| 项目顺位确认重排（v8.52） | `applyWorkflowTodayOrderMove`：仅改顺序 vs 清空 time 后 `packTodayExecSchedule`；`smoke-v852` confirmModal 双分支 | ✅ unit-v852 | | ✅ smoke-v852 | ✅ v8.52 |
| 今日汇总内联（v8.51） | `#todayHubPanel` + `setTodaySubview`；`#peachTodayHead` 合并进度/心情 | | | | ✅ v8.51 |
| 今日过滤与全量汇总（v8.50） | 点项目过滤 / 汇总 `respectFilter:false` / 链默认关 | | ✅ flow-v873-chain-highlight | | ✅ v8.50 |
| 移动 UX（v8.32） | 进度落今日底、更多区提醒/开始字段、弹窗脚栏钉底可滚 | | | | ✅ v8.32 |
| 洞察/导航（v8.33→8.64） | canvas 禁嵌套滚+fit；图例「?」；v8.55 **mtab 五键含规划**；v8.64 `navOn=name` 与视图一一对应 | | | ✅ smoke-v853 | ✅ v8.33+855 |
| 入口收敛（v8.35） | 侧栏无四视图；顶栏无回顾/设置；规划无备份/去AI；AI无aiOpenPlan；闹钟菜单仅通知；无progressChipFoot | | | | ✅ v8.35 |
| 周计划/回顾口径（v8.36） | 跨流 `computePeriodStats`、`timeAuditBetween` 同窗 Q2、履约 `rocksDoneSnapshot`、purge 双键、候选排除 habit/recur | ✅ unit-v836-week-review 23 | | | ✅ v8.36（v8.12 履约断言同步） |
| 时间预算/容量（v8.23） | `globalCapacityHours` 无/有 wins、旧小时回落、`weekPlanFeasibility.global` 守卫、`setNodeDeadline` 五字段 | ✅ unit-capacity 20 | | | ✅ v8.23 |
| 确认门闩（v8.23） | 树删/换父/新建跳规划/Skill 重置 → `confirmModal`；设置弹窗 `buildModalHtml`+`openModalMask` | | | | ✅ v8.23 |
| 期限解析 `parseDeadline` | 今天/明天/后天、YYYY-MM-DD、X月X日跨年回落、下周三=下自然周、N天后、两周内、第N周锚点、逾期、无期限 | ✅ 15 例 | | | |
| 尺度/重复/估时推断 | `inferScale` 日周月年、`inferRecur` 每天/每周N次、`parseEstimateMinutes` 小时/分钟/半天 | ✅ 11 例 | | | |
| 文本→树 `parseText` | 树形/id 序列/缩进挂父/单根收敛/分支尺度重推/空输入 | ✅ 7 例 | | ✅ v8.9 | |
| VE 价值精力 `ensureVE` | 默认/紧急≥4/「只需5分钟」/「深度重构」/clamp 1-5 | ✅ 6 例 | | | |
| 四象限 `category` | now/core/distract/noise 互斥 | ✅ 5 例 | | | |
| 树构建 `computeTree`/`treeOrder` | _children/depth/孤儿不挂/DFS 序 | ✅ 4 例 | ✅ 生命周期 | | |
| 进度 `subtreeProgress`/`metricProgress`/`paceStatus` | 50%/100%、超额 pct 封顶+pctReal、无 target、节奏结构、无期限 null | ✅ 7 例 | | | |
| 序列化 `serializeNodes` | 时间戳化/不含 daysLeft/tags 兜底 | ✅ 3 例 | | | |
| 停放谓词 | waiting/blocked/parked | ✅ 3 例 | | | |
| 焦点分 `focusScore(Parts)` | 完成 -1000/im×10/逾期+30/daysLeft 阶梯/阻塞 -60/等待 -45/长期主线加分/钉槽无数据 +0 | ✅ 13 例 | | | |
| 优先级 `pickRanked` | Top2 排序/limit=1 单对象/完成退出/阻塞退出/回落根/根完成 null | ✅ 6 例 | | | |
| 完成分 `scoreDoneItem` | 基础/期限内/逾期/时长达标三档/习惯+5 | ✅ 7 例 | | | |
| 番茄分 `scorePomoItem` | 25′=20/im5 90′=34/深潜标记/长专注标记 | ✅ 4 例 | | | |
| 等级 `scoreGrade` | S/A/B/C/— + 边界 119/79/39 | ✅ 3 例 | | | |
| 时间键 `weekKey`/`periodKey` | 周三→周一/周日同一周一/周一当天、月/季/周 | ✅ 6 例 | | | |
| 停滞 `stagnantDays` | 999/0/3 | ✅ 3 例 | | | |
| 习惯强度 `habitStrength` | 连打/封顶/samples 上限/漏打净+3%/低频 freqDecay/空记录 | ✅ 6 例 | ✅ 30 天之旅 | | |
| 精力时段 `energyBucketNow` | am/pm/eve 三桶 | ✅ 1 例 | | | |
| SMART `smartEval`/`smartQuestions` | 模糊 3gap/完整 smart=true/AI 优先 fromAI/提问必含指标+期限+拆解 | ✅ 10 例 | | | |
| 拆解建议 `decomposeSuggestions` | 读书/销售/运动/默认关键词路由 | ✅ 4 例 | | | |
| 项目生命周期 | doParse→加引用→模板整树替换清引用→deleteNode 级联+撤销→deleteWorkflow 重建→clearAll+撤销 | | ✅ 7 例 | ✅ v8.8/v8.9 | ✅ v8.8/v8.9 |
| 今日执行 | promoteNodeToToday 自动排时/撤回还原/clarifyInbox 入树/撤回/adoptPendingAction 同流刷新/跨流往返 | | ✅ 6 例 | ✅ v8.8/v8.9 | ✅ v8.8 |
| 收件箱 | captureInboxFromText 时间词→提醒/过去时间不设提醒/澄清五分支/目标流不存在容错 | | ✅ 10 例 | | |
| AI 排期回填 | 多窗口/顺排 bump/窗口满换次日/recur 补窗口/anchor 容忍 | | | ✅ v8.2 15 例 | ✅ v8.2 |
| 提醒系统 | 默认回填/换天重置/手动关不回填/三通道告警 | | ✅ 时间旅行 | | ✅ v8.3/v8.10 |
| 跨天 streak | 连续/中断/防重/取消回退 cur-1（v8.10 修复） | | ✅ 时间旅行 | | ✅ v8.10 |
| 跨天分桶 | executionLog/打卡 log/dailyCompletions 按 dk 隔离、取消·只动当天桶 | | ✅ 时间旅行 | ✅ v8.10 | ✅ v8.10 |
| 期限重算 | recomputeSchedule 跨天自适应/「第2周」锚定不漂移/setNodeDeadline 五字段 | ✅ unit-schedule | | | ✅ v8.10 |
| 排期过夜 | planDate 到期转 time/未来不动/已完成不动/已有 time 不覆盖 | ✅ unit-schedule | ✅ 时间旅行 | ✅ v8.10 | ✅ v8.10 |
| 周期判定 | habitDueToday 七型/interval 锚点推算/recurringTask 当天完成不再到期 | ✅ unit-schedule | | | |
| 今日池 | planDate 排除规则/planDate=今天不排除/逾期补救/快赢未来排除 | | | ✅ v8.7 10 例 | ✅ v8.7 |
| 今日池预算 | budgetCap 截断/默认 dayCap/保底首任务/习惯不占预算/聚合层全局递减 | | ✅ 7 例 | | ✅ v8.11 |
| 时间冲突纠偏 | 两个 9:00 顺开/链式/缓冲带/出日界保持/{node} 包装/backfill 全局避让+本批纠偏 | ✅ 11 例 | ✅ 7 例 | | ✅ v8.11 |
| 仪式历史聚合 | morningPlans 打开快照/晚回顾 key 并集/周计划 committedAt 回落/回顾三存储合并/dkWeekLabel/openHistory 四 tab 入口 | ✅ 34 例 | | | ✅ v8.12 |
| 英雄卡去重 ② 次重要 | pickNextTopId 排除 MIT/done/溢出/并列取先/阻塞让位；renderHero 移除 + topId 归一 syncTop；MIT 区承接番茄时长/取消固定/得分折叠 | ✅ 14 例 | | | ✅ v8.13 |
| 今日页三连修 | metricsStrip 迁 zoneStatus/heroWrap 空闲零高度；② 行算法分可见；已完成区完成时刻+单项得分（scoreOfDoneEntry 倒序取最新/pomo 不算/脏数据安全）；❓ 帮助按钮化可点击 | ✅ 13 例 | | | ✅ v8.14 |
| 数字口径澄清 + 关注计数修正 | 三种「分」改名互指（优先级/表现/单项加分）；需要关注角标数条目而非非空区块（onboard 不计/someday-only 不计）；角标 title 构成公式；全清空空态；悬停说明链 | | | | ✅ v8.15 |
| 周预算口径/备选入今日/逾期并入 | 周预算 wk.global 分支（无配置不错配假超支）+ 弹窗同根守卫；备选区 Top3/四象限全有「→今天」+ 已在今日显示标记；overdueLeaves + splitStaleOverdue 逾期优先去重（渲染与角标同口径）；metricsStrip 去叶子% + 口径 title | ✅ 16 例 | | | ✅ v8.16 |
| 指标迁出今日/番茄中文/移动溢出 | projectKrNodes 仅 role===KR（排除文案分数/habit/已完成）；今日 metrics 只留本周完成；项目总览承接 KR；启动 reconcile 清孤儿；番茄/动作图标+中文；mobile §46 溢出 | ✅ 10 例 | | | ✅ v8.17 |
| 自动排时 `nextFreeTimeToday` | 跨项目占用/10 分钟缓冲/不排过去/窗口满 null | | | ✅ v8.8 | ✅ v8.8 |
| 项目删除级联 | rocks/pendingActions/tomorrowMit/planShare/capacity/habitStreaks/topWfId/番茄钟 | | ✅ 生命周期 | ✅ v8.8/v8.9 | ✅ v8.8/v8.9 |
| 节点删除级联 | 子树删除/topId/topPin/番茄钟解绑/引用备份还原 | | ✅ 生命周期 | ✅ v8.9 35 例 | ✅ v8.9 |
| 引用清理三级体系 | purgeNodeRefs/purgeCurrentTreeRefs/purgeWorkflowRefs | | ✅ 生命周期 | ✅ v8.9 | ✅ v8.9 |
| 弹窗/通知 | confirmModal/sysNotify/AI 结果弹窗/失败弹窗 | | | | ✅ v8.4-v8.8/v8.10 |
| 勾选对称回滚 | setNodeDone 取消 → executionLog/计数/习惯回滚 + 出口统一 saveMeta | | | ✅ v8.10 17 例 | ✅ v8.10 |
| 跨午夜自愈 | refreshTodayIfNeeded 换天刷 TODAY/全流 planDate 转 time/同一天不动 | | | ✅ v8.10 | ✅ v8.10 |
| 恢复后引用清理 | reconcileRefsAfterRestore 清孤儿 rocks/tomorrowMit/habitStreaks；快照/备份确认+取消路径 | | | ✅ v8.10 | ✅ v8.10 |
| 今日删除级联 | deleteTodayNode 统一走 deleteNode（跨流临时切换/根保护） | | | ✅ v8.10 | ✅ v8.10 |
| 晚总结期限 | 明天继续/改期走 setNodeDeadline 唯一写入口 | | | | ✅ v8.10 |
| 版本号一致性 | index.html 4 处 ?v= 同步 | | | | ✅ run.cjs |

## 单元测试明细（268 例）

### unit-project-kr.cjs · 真 KR 筛选（10，v8.17）
projectKrNodes：空/null/undefined→[]；只收未完成 role===KR；排除已完成 KR、纯 targetNum 普通任务（文案分数）、habit、无 parent 根。

### unit-overdue.cjs · 逾期停滞去重（16，v8.16）
splitStaleOverdue：双空/无重叠各保留、重叠时 od 全保留+stale 去重（逾期优先）、全重叠 stale 清空、去重后总数=去重节点数、null/undefined 双参安全、alerts 含缺 node/null 不炸且安全侧保留（只删确定重复）、od 含缺 node 不误删。

### unit-done-score.cjs · 已完成区单项得分（13，v8.14）
scoreOfDoneEntry：命中唯一 done/多条取最新/reason 随最新/pomo 不参与/无匹配 null；dayScoreLog null/undefined/entries 非数组/空 entries 安全；entry null/缺 nodeId 安全；reason 缺省空串；null 条目跳过。

### unit-nexttop.cjs · ② 次重要（14，v8.13）
pickNextTopId：空/null/undefined 池→null、单条当选、多条取 focusScore 最高、排除 MIT 自身后取次高、排除不存在 id 不影响、done 跳过、溢出跳过（分再高不当 ②）、全 done/全溢出→null、并列取先出现者、ent 缺 node 安全、阻塞 -60 压分后让位。

### unit-schedule.cjs · 时间安排与期限族（55）
recomputeSchedule 跨天重算：相对标签「明天」恒 daysLeft=1、昨天绝对日期逾期、仅日期无标签刷新+补 label、无期限 null 三件套、「第2周」锚定不漂移。
setNodeDeadline：「明天」五字段同步、清空六字段、「第2周」留锚=今天、绝对日期不留锚、Date 对象输入。
convertDuePlanDate：昨天/今天到期转 time、明天不动、已完成不动、无时间部分清 planDate 不塞 time、已有 time 不覆盖。
habitDueToday/habitTarget：daily、weekdays（一✓六✗，目标 5）、weekends（六日✓）、weekly 一三五（目标 3）、monthly 15 号、interval 每 3 天锚点推算、timesPerWeek 每天可打（目标 N）、旧 recur/timesPerWeek 兼容。
isRecurringTask/recurringTaskDueToday：recurrence 非习惯✓、recur/role=habit✗、今天已完成不再到期、昨天完成仍到期、从未完成到期。
resolveTimeConflicts（v8.11）：两个 9:00→09:00/09:40、链式三个、不重叠不动、缓冲带内也算撞、done/无 time 跳过、顺延出日界保持原样、自定义 gap、缺省估时 30′、{node} 包装也认。

### unit-history.cjs · 仪式历史聚合族（34）
聚合总分/完成数（pomo 不算）/番茄数/专注时长/92 分 A 与 todayScore 同口径/空与 null 安全。
dkWeekLabel：周一/周日/垃圾输入原样/空输入。
晨计划历史：倒序/字段携带/dk 注入/空 null 安全。晚回顾：key 并集倒序/聚合评分/三件好事过滤/总结携带/处置计数/仅处置也入列/空串返空。
周计划：倒序/rocks 携带/committedAt 回落 savedAt/intent 缺省/空安全。
回顾合并：三存储合并/savedAt 倒序/cycle 标记/字段保留/null 安全。

### unit-parse.cjs · 解析族（33）
期限：今天 0 天、明天 1 天、后天 2 天、label 归一、不逾期、YYYY-MM-DD label+daysLeft、12月31日跨年到未来最近一次、下周三=下自然周周三、3天后、两周内 14 天、第2周=锚点+13 天、过去日期逾期、无期限 null 三件套。
推断：尺度 每天/每周/每月/目标→day/week/month/year，recur 每天/每周N次/普通任务 false，估时 2小时=120/45分钟/半天=240/无信息 null。
parseText：节点数、id 序列、首行为根、缩进挂父、第二顶级行收敛到根、有子分支按文本重推尺度、空输入 []。

### unit-node.cjs · 节点族（30）
ensureVE：默认 val=im/eff=3、紧急≥4→eff4、「只需/5分钟」→eff2、「深度/重构/体系」→eff4、clamp 1-5。
category：四象限互不相同+四种组合归位。isQuickWin：val4eff2 是/eff3 否。
computeTree：_children 数量/depth/孤儿不挂树。treeOrder：DFS 序。
进度：子树 1/2=50%、1/1=100%、指标 5/10、超额 pct=100+pctReal=150+over、无 target null、paceStatus 结构+无期限 null。
serializeNodes：时间戳化/不含 daysLeft/tags 兜底 []。停放：waiting/blocked/正常否。

### unit-score.cjs · 评分族（33）
focusScoreParts：完成 -1000、im4 无期限 42（40+2 长期主线）、im3=30、逾期+30、daysLeft ≤1/3/7/14/远期 阶梯 +26/20/13/7/3、阻塞 -60、等待 -45、钉槽无精力数据高峰 +0、focusScore 同源。
pickRanked：Top2=im5+im4 叶子（分支不竞选）、limit=1 单对象、完成退出、阻塞退出、空池回落根（单/多）、根完成 null。
scoreDoneItem：im3 基础 30、期限内+12、逾期 -8、时长达标+15/略超+6/超较多+0、习惯+5。
scorePomoItem：无节点 25′=20、im5 90′=34、90′ 深潜、50′ 长专注。
scoreGrade：S/A/B/C/— + 边界 119/79/39。

### unit-time.cjs · 时间与习惯族（30）
weekKey：周三→本周一/周日→同一周一/周一→当天。periodKey：月/季/周=weekKey。
stagnantDays：999/0/3。
habitStrength：连打 10 天 50、连打 30 天 100 封顶、samples 上限 30、5 打 5 漏 40、低频 freqDecay=0.012→44、空/null→0。
energyBucketNow：5-12=am/12-18=pm/其余 eve。
smartEval：模糊 smart=false+s1m1+3gap 规则来源、完整 smart=true+s3m3r3t3、AI 路径优先 fromAI、AI s=1 不具体 gap。
smartQuestions：含衡量指标/完成时间/必追拆解。decomposeSuggestions：读书/销售/运动/默认。

## 流程测试明细（75 例）

### flow-today-pool.cjs · 今日池容量与时间纠偏（7，v8.11）
A 池预算：budget=60 两任务各 60′→一进一溢出、不传默认 dayCap(240) 全进、budget=0 首个保底进、习惯不占预算。
B backfill 全局避让：旧任务占今日 09:00+60′→新批缺省任务顺到 10:10、旧任务占「明天」→今天顺排不受影响。
C backfill 本批纠偏：AI 直给两个 9:00→写库前纠成 09:00/09:40。

### flow-time-travel.cjs · 时间旅行·跨天（39）
可控时钟 `__now` 模拟跨午夜。A 习惯 streak：d0 打卡→d1 连打 cur=2→重复勾防重→**d1 取消 cur 回退 1/lastDate 回昨天（v8.10 bug 修复验证：原实现直接清零）**→再勾恢复→断 2 天打卡重置 cur=1/best 保留→cur=1 取消归零+重复取消 no-op。B 打卡日志跨天分桶+d4/d5 各自独立、计数型 targetDone 跨天累积+同日防重+取消对称回退、低频 freqDecay=0.012。C _remindOff：当天关不回填→换天重置+自动回填开始前 5 分钟、00:03 边界（前 5 分钟是昨天不设置）、已有提醒不覆盖、已完成不回填。D 执行日志跨天：取消昨天勾的任务只查当天桶——昨天历史保留不建空桶、节点状态仍复位、换天重勾两天计数各自独立。E 排期任务过夜：明天排期今天不转换→过夜自动转 time 进今日。

### flow-goal-lifecycle.cjs · 项目全生命周期（7）
① doParse 树就位 → ② 手工加引用（石头/打卡/置顶）→ ③ applyWorkflowTemplate 整树替换旧引用全清 → ④ deleteNode 级联清石头+undo 一并还原 → ⑤ deleteWorkflow 最后项目重建空白默认+石头清空 → ⑥ clearAll 清空+引用全清+undo 全量还原。

### flow-today-execution.cjs · 今日执行（6）
① promoteNodeToToday→scale=day+自动排 19:00+planDate 清 → ② 撤回字段全还原 → ③ clarifyInbox 叶子入树+排时+clarified → ④ 撤回澄清回 inbox → ⑤ adoptPendingAction 同流 adopted+afterChange 不切流 → ⑥ 采纳到 wf2 切流往返回原流。

### flow-inbox.cjs · 收件箱（10）
① 捕获「明天下午3点」→ 明天 15:00 提醒+入箱 → ②「今天上午8点」过去时间不设提醒 → ③ 澄清为任务入树+排 19:00 → ④ 撤回回 inbox → ⑤ someday/restore/snooze 24h/trash 四分支 → ⑥ 目标项目不存在提示+条目不动。

### flow-habit-strength.cjs · 习惯强度 30 天（6）
① 连打 10 天→50% → ② +5 天漏打→65%（净+3% 不清零）→ ③ 再加更早 5 连→90%（历史贡献在）→ ④ 低频 freqDecay=0.012→94% → ⑤ 未记录日不参与 samples=10 → ⑥ 30 天全勤 100 封顶。

## checks 明细（493 项）

| 套件 | 项数 | 守什么 |
|---|---|---|
| verify-v8.2 | 19 | AI 排期回填/提醒默认值/英雄卡候选/多窗口 |
| verify-v8.3 | 12 | 收集防重/字号迁移/提醒三通道 |
| verify-v8.4 | 30 | AI 历史/失败原因/删空重建/模板区 |
| verify-v8.5 | 13 | dataset.tpl 清理/AI 结果弹窗 |
| verify-v8.6 | 22 | 模板走 AI/错误弹窗/面板精简 |
| verify-v8.7 | 20 | 模板时间检测/今日池过滤/顶栏全局池 |
| verify-v8.8 | 37 | 自动排时/项目删除级联/confirmModal/通知/容错链 |
| verify-v8.9 | 33 | 三级引用清理/删除级联/整树替换/clearAll |
| verify-v8.10 | 47 | 勾选回滚/跨午夜/恢复清理/精力全链/删除统一/期限入口/streak 回退/滚动版本守卫 |
| verify-v8.11 | 32 | 时间冲突纠偏/backfill 全局避让/池预算全局口径/溢出留池沉底/顺排提示条/文案说人话 |
| verify-v8.12 | 37 | 仪式历史：快照/聚合纯函数/openHistory 整页（v8.34）/入口/样式/导出 |
| verify-v8.13 | 38 | 英雄卡移除/topId 归一 syncTop/MIT 区承接番茄时长+取消固定+得分折叠/② 次重要高亮/版本号 |
| verify-v8.14 | 25 | metricsStrip 迁位/heroWrap 空态/② 行分数/已完成时刻+得分/❓ 按钮化/滚动版本守卫 |
| verify-v8.15 | 26 | 角标数条目（停滞+暂停+待澄清+提示/onboard 不计）/title 构成公式/全清空空态/三种「分」改名互指/attn chip 口径+「等」/滚动版本守卫 |
| verify-v8.16 | 31 | 周预算 global 分支+弹窗守卫/备选区三区按钮+在今日标记/metricsStrip 去重（v8.17 重定向：KR 折叠负向断言）/逾期并入/滚动版本守卫 |
| verify-v8.17 | 34 | 指标迁出今日+projectKrNodes/项目总览承接/reconcile 孤儿/番茄与动作中文/mobile §46 溢出/滚动版本守卫 |
| verify-v8.18 | 28 | 今日已完成默认折叠/body data-view+mobile §47/侧栏--wf-color/remindAtFromTime+MIT并入/滚动版本守卫 |
| verify-v8.19 | 25 | 移动端降级（v8.33 重定向：底栏无独立规划+ai-plan-subnav） |
| verify-v8.20 | 23 | 弹窗mh-x按钮/侧栏基础设置+displayName/底栏四键+规划入AI（v8.33 重定向）/滚动版本守卫 |
| verify-v8.21 | 32 | 去 todayBrief/设置扩充/全局多段空闲/滚动版本守卫 |
| verify-v8.22 | 30 | 公共 modal/fold/empty 壳 + 高频弹窗接入 + require 冒烟 |
| verify-v8.23 | 22 | 跨日 scrub timeDk + 今日置顶排序 + require 冒烟 |
| verify-v8.24 | 42 | 弹窗壳铺完 + gf-model/ui/app 拆分接线 + DESIGN 对账 |
| verify-v8.26 | 16 | rowChrome + 洞察空态 + zone 默认折 |
| verify-v8.28 | 21 | simpleMode / tokens / a11y / 动效 |
| verify-v8.29 | 30+ | 简洁模式不藏番茄&捕捉 / 项目时段单轨 / 六处 ?v= / 今日脉搏 / 洞察默认折 / AI 枢纽 |
| verify-v8.30 | 17 | gfIcon 导航 / 石头 rowChrome / 树 aria-expanded / svgDim* 浅色 / MIT 去 emoji |
| verify-v8.32 | — | 进度落底 / 更多字段 / 弹窗脚栏钉底 |
| verify-v8.33 | — | 洞察禁嵌套纵滚+fit / 图例?弹层 / 规划入AI子导航 / mtab无plan |
| verify-v8.34 | — | 仪式历史整页 view-history |
| verify-v8.35 | — | 冗余入口收敛（侧栏/顶栏/规划/AI/闹钟/进度） |
| verify-v8.36 | 21 | 跨流统计 / 日历周审计 / 履约快照 / purge 双键 / 候选排除习惯 |
| verify-v8.50 | — | 今日过滤 vs 汇总全量池 / 链开关 / 捕捉默认字段 |
| verify-v8.51 | — | 内联 todayHubPanel / peachTodayHead / today-sub-hub |
| verify-v8.52 | — | applyWorkflowTodayOrderMove + 暖桃 rank 绑定 |
| verify-v8.53 | — | 今日双视口：layout+mobile hub/pth + 900px 断点与 JS 对账 |
| verify-v8.54 | — | smoke-v853 + e2e 套件 + TESTING GF_E2E 文档 |
| smoke-v853 | 6 | isPeachMobile/isMobileLayout 四象限 + matchMedia 异常 + switchView 移动规划 |
| e2e today-viewport | 5×2 视口 | 桃主题/hub 切换/顶栏总览/移动心情钮（`GF_E2E=1`） |
| unit-v852-today-wf-order-repack | 8 | 顺位移动 / 可选重排 / confirmRepack 钩 / 边界 |
| unit-clip-wins | 8 | clipWinsToGlobal 项目窗 ⊆ 全局 |
| unit-today-sort | 14 | scrubStaleTodayTimes / sortTodayExecEntries（含 9:00 vs 10:00） |
| unit-v881-schedule-sort | 12 | compareHm；执行=时间流时刻序；MIT 仅标；skipMitLead |
| flow-v881-schedule-persist | 4 | 改时排序；wf 过滤键；跨日 scrub |
| unit-v871-mit-exec-order | 6 | MIT 与同伴同池时间升序；ensureMitLeadsSchedule 前移/不改；全池单调（补 v8.71 UI 拆池漏测） |
| smoke-v8.2 | 15 | 排期回填 5 场景实跑 |
| smoke-v8.7 | 10 | 今日池 6 场景实跑 |
| smoke-v8.8 | 17 | 自动排时 5 场景+删除级联实跑 |
| smoke-v8.9 | 35 | 删除级联/undo/整树替换/clearAll/采纳实跑 |
| smoke-v8.10 | 49 | 勾选对称/换天/删除统一/清孤儿/快照与备份取消确认实跑 |
| node --check | 1 | app.js 语法 |
| 版本号一致 | 1 | index.html ?v= 同步 |
