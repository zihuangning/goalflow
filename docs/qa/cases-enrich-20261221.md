# 增补用例（2026-12-21）

来源：`@goalflow-test-case-generator`（正常 / 异常 / 边界 / 数据安全）、v9.25 UX 审计落地、`docs/dev/agent-test-guardrails.md` 与 qa-skills 路由（流程类）。

需求依据：`openmemory.md` v9.25 时段文案与 a11y、`docs/DESIGN-SYSTEM.md` 弹窗脚栏、`docs/dev/agent-test-guardrails.md`；函数：`daypartCopy`、`proposedStartLabel`、`refreshDaypartChrome`、`syncModalBackgroundInert`。

**待确认：1 条**（GF-A11Y-BOUND-002）。

| 编号 | 测试场景 | 需求依据 | 依据置信度 | 前置条件 | 测试步骤 | 预期结果 | 优先级 | 自动化建议 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| GF-A11Y-NORMAL-001 | 11 点前晨计划标题与保持按钮为早安文案 | v9.25 · `daypartCopy(8)` | 明确 | 本地时钟 &lt;11:00（或单测小时入参） | 侧栏打开晨计划 | 标题「早安 · 制订今日计划」；主保持按钮「保持计划，开始一天」；`#rtOk`/`#rtAdjust` id 仍存在 | P0 | unit-v925-daypart + Story day-boundary |
| GF-A11Y-NORMAL-002 | 18 点后问候与晨计划标题为晚上 | v9.25 · `daypartCopy(18)` | 明确 | 时钟 ≥18:00 | 打开今日顶栏问候；手动打开晨计划 | 问候「晚上好」；标题「晚上好 · 确认今日计划」；保持「保持计划，按这个做」 | P0 | unit-v925-daypart + Story `a11y-v925-evening` |
| GF-A11Y-NORMAL-003 | 页面过夜后已开晨计划标题随时段刷新 | v9.25 · `refreshDaypartChrome` + `wakeCheck` 30s | 明确 | 晨计划在 17:59 打开并保持 | 等到 18:00 后一轮 `wakeCheck`（或调时间） | 弹窗 `.mh-tt` 与 `#rtOk` 文案变为晚上档，无需关掉重开 | P1 | Story `a11y-v925-ritual`（advanceClock + `triggerDaypartRefresh`） |
| GF-A11Y-NORMAL-004 | 未写入建议时刻 MIT 与预览文案一致 | v9.25 · `proposedStartLabel` | 明确 | 有无 `time` 但有晨计划建议 `to` 的 MIT | 打开晨计划看 MIT 行与预览列表 | 均显示「尚未写入，确认后排到 HH:MM」；已有 `time` 显示「🕐 HH:MM」 | P0 | unit-v925-daypart |
| GF-A11Y-NORMAL-005 | 晨计划打开焦点在「去调整」 | v9.25 · `openRitualModal` focus `#rtAdjust` | 明确 | 今日页 | 打开晨计划 | 初始焦点在 `#rtAdjust`，非仅关闭钮 | P1 | Story `a11y-v925-ritual` / `a11y-v925-evening` |
| GF-A11Y-NORMAL-006 | 晚总结打开焦点在备注 | v9.25 · `ritualFocus = '#rtNote'` | 明确 | 打开晚总结 | Tab 一次 | 焦点在 `#rtNote` 或可见备注区 | P2 | Story `a11y-v925-evening` |
| GF-A11Y-ERROR-001 | 无建议且无已存时刻 | `proposedStartLabel('', '')` | 明确 | 节点无 time、无 proposal | 晨计划展示该节点 | 显示「⚠ 未排开始」 | P1 | unit |
| GF-A11Y-BOUND-001 | 中午档 11–13 点文案 | v9.25 · `daypartCopy(12)` | 明确 | 单测 hour=12 | 读 `ritualTitle` / `keepLabel` | 「中午 · 确认今日计划」「保持计划，继续今天」 | P2 | unit-v925-daypart |
| GF-A11Y-BOUND-002 | 视口 390 晨计划脚栏按钮高度 | DESIGN-SYSTEM + mobile.css | **待确认** | 宽度 390，`#ritualModal.show` | 量 `.modal-foot .gf-btn` 计算样式 | min-height ≥44px；**待产品确认**：桌面是否保持 auto 即可 | P2 | Story `a11y-v925-evening`（mobile 步） |
| GF-A11Y-DATA-001 | 弹窗打开时壳层 inert | v9.25 · `syncModalBackgroundInert` | 明确 | 任意遮罩 `.modal-mask.show` | 打开晨计划后查 DOM | `.app-shell` 与 `.mtab` 有 `inert`；关闭后移除 | P0 | Story `a11y-v925-ritual` |
| GF-A11Y-DATA-002 | 主 landmark 与视觉隐藏 h1 | v9.25 · `<main>` + clip `.app-title` | 明确 | 今日 peach 移动/桌面 | a11y 树读 `#appTitleText` | 存在 `main`；h1 非 `display:none`（clip 1px） | P1 | verify-v925 + Story `a11y-v925-ritual` |
| GF-A11Y-DATA-003 | 心情钮可读名称含时段与分数 | v9.25 · `peachTopTodayStripHtml` aria-label | 明确 | 晚上档今日顶栏 | 读 `.peach-top-mood` 的 aria-label | 如「🌙 晚上 3 分」，非仅 emoji | P1 | Story `a11y-v925-evening` |
| GF-META-NORMAL-001 | Agent PR 删 flow 套件应被拦 | agent-test-guardrails §1 | 明确 | git 工作区 | 模拟删除 `flow-day-rollover.cjs` 后跑 `check-test-tampering.cjs` | exit 1，提示删除测试 | P1 | verify-v925（脚本存在）+ 手测脚本 |
| GF-META-NORMAL-002 | 映射自动化后四层之一变绿 | TESTING.md · qa-skills 边界 | 明确 | 仅 Markdown 用例无 .cjs | 合并前跑 `node scripts/tests/run.cjs` | 新行为至少有 unit/flow/verify/Story 之一；否则不算完成 | P0 | 流程（人审） |
| GF-META-ERROR-001 | 新增 `test.skip` 在 diff 被拦 | check-test-tampering | 明确 | 在 unit 文件加 `test.skip` | 跑 check-test-tampering | exit 1 | P2 | 手测脚本 |
| GF-META-DATA-001 | 改动 `run.cjs` 无 CODEOWNERS 审 | CODEOWNERS + guardrails | 明确 | PR 改 `scripts/checks/run.cjs` | GitHub Review | 需维护者批准 | P1 | verify-v925 + 流程 |
| GF-RITUAL-NORMAL-001 | 保持计划仍走 `packTodayExecSchedule` | FR-21 · v8.59 | 明确 | 晨计划有建议时刻 | 点「保持计划…」确认 | localStorage 写入排期；非仅关弹窗 | P0 | Story `morning-keep-plan` |
| GF-RITUAL-ERROR-001 | 跨日晨晚拒交 | FR-21 · v9.19 | 明确 | 弹窗过夜到次日 | 点确认 | toast 拒写；存档日期键不变 | P0 | Story `ritual-cross-day-reject` · suite day-boundary |

自检：四类齐全（A11Y + META + RITUAL）；步骤可执行；自动化指向本仓 unit/verify/Story；**待确认 1 条**（GF-A11Y-BOUND-002）。

## 与自动化映射（评审后）

| 编号 | 已落盘 |
|------|--------|
| GF-A11Y-NORMAL-001/002/004 | `unit-v925-daypart.cjs` |
| GF-A11Y-BOUND-001 | `unit-v925-daypart.cjs`（扩展中午/下午） |
| GF-A11Y-NORMAL-003/005/006、DATA-001/002/003、BOUND-002（mobile） | Story `a11y-v925-ritual` + `a11y-v925-evening` |
| GF-A11Y-* 结构 | `verify-v925.cjs` |
| GF-META-* | `check-test-tampering.cjs` + `agent-test-guardrails.md`（META-ERROR-001 建议手测 git diff） |
| GF-RITUAL-* | Story day-boundary（已有） |

未落盘：无（A11Y 行为已 unit/verify/Story 覆盖）。**待确认**：BOUND-002 桌面是否需 44px。