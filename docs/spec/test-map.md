# 需求 → 测试

分层与命令见 [`../TESTING.md`](../TESTING.md)。双视口矩阵全文在 [`../TEST-CASES.md`](../TEST-CASES.md)。UI 旅程目录在 [`../qa/STORY-CATALOG.md`](../qa/STORY-CATALOG.md)（与 `_catalog.json` 同为 **82** 条）。新 UI 路径：用例人审 → `@goalflow-ui-explore` 探索 → Story 固化 → 套件回归。

符号：U 单元 · F 流程 · V 结构守卫 · S 冒烟 · E Playwright spec · Story 浏览器旅程。

| 需求 | 测什么 | 主要用例 |
|------|--------|----------|
| FR-00 / FR-00b | 默认同步关；409 与 pending 不冲掉本机 | U `unit-v907-cloud-sync` · V `verify-v907` |
| FR-00c / FR-27 / FR-18 | AI 失败可见、过期响应不落错项目、习惯不被文案误标 | F `flow-ai-project-race` · U `unit-v906-ai-habit-guard` · V `verify-v906` · Story 套件 **ai** |
| FR-01 / FR-16 | 双键完成、撤销、同 ID 不串项目 | F `flow-audit-completion-review` · E `today-global-mit.spec.cjs` · E `storage-and-undo.spec.cjs` |
| FR-02 / FR-05 | 解析、期限、换父防环 | U `unit-parse` · U `unit-schedule` · F `flow-webview-feedback` |
| FR-03 / FR-04 / FR-32 | 删空、级联、坏导入、快照只换树 | F `flow-goal-lifecycle` · F `flow-storage-boundaries` · S/V v8.8–v8.10 · Story `zero-workflows` `bad-import-reject` |
| FR-06 / FR-07 / FR-08 | 全局 MIT、过滤 vs 全量池、时间流时刻序 | U `unit-today-global-mit` · U `unit-v884-hub-full-pool` · U `unit-v881-schedule-sort` · F `flow-v881-schedule-persist` · E `today-schedule-order` `today-hub-full-pool` · S `smoke-t05-mit-exec` · 矩阵 **T-02 T-05 T-11** |
| FR-09 / FR-10 / FR-11 | 顺排、冲突纠偏、提前完成前移 | U `unit-v847-pack-schedule` · U `unit-pull-forward-bounds` · V `verify-v847` · U 时间冲突 11 例 |
| FR-12 / FR-13 | 汇总 toggle、返回执行、顶栏 | U `unit-v901-hub-toggle` · E `today-viewport` · V `verify-v901` · 矩阵 **T-01 T-03 T-04** · Story `story-t03-*` `story-t04-hub-top-back-exec` |
| FR-14 / FR-15 / FR-20 | 关注弹窗含空态与收件箱 | V `verify-v901` · 矩阵 **T-09** · Story `attention-full` `attention-inbox-seeded` `simple-mode-attention` `capture-then-attention` `peach-inbox-preview-click` |
| FR-17 | 番茄跨项目、取消、完成计分 | E 汇总专注见 `today-global-mit` · Story 套件 **pomo** |
| FR-19 | 捕捉、澄清、稍后 | F `flow-inbox` · S `smoke-t08-quick-capture` · 矩阵 **T-08** · Story `capture-quick` / 套件 **fill-enrich** |
| FR-21 / FR-22 | 晨保持计划、晚处置、三件好事、明日 MIT | U `unit-history` · U `unit-v925-daypart` · V `verify-v925` · Story `morning-keep-plan` `morning-go-adjust` `ritual-cross-day-reject` `morning-ritual-keep` `evening-*` · 套件 **day-boundary** · 矩阵 **T-15 T-16** · 增补 [`cases-enrich-20261221.md`](../qa/cases-enrich-20261221.md) |
| Agent 测试治理 | 删测/改门禁/qa-skills 边界 | 文档 `agent-test-guardrails.md` · `check-test-tampering.cjs` · V `verify-v925` · 增补表 GF-META-* |
| FR-11 | 提前完成可保持原排期 | Story `story-journey-pull-forward-cancel` |
| FR-23 / FR-24 | 周计划页内承诺、周回顾页、跨项目口径 | U `unit-v836-week-review` · V `verify-v904` `verify-v905` · Story `week-plan-commit` `week-plan-empty` `review-week-open` |
| T-01 窄屏 | 今日页无整页横滚（1280 / 390） | Story `story-journey-mobile-no-hscroll` · 360px 仍为手测 |
| FR-25 | 五视图与移动规划高亮 | E `hash-nav-regression` · S `smoke-v853` · Story `story-nav-five-views` `story-t10-plan-mtab` · 矩阵 **T-10** |
| FR-26 | 进度只计叶子；完成不三账相加 | U 进度族 · F `flow-audit-completion-review` · [`../PROGRESS-ROLLUP.md`](../PROGRESS-ROLLUP.md) |
| FR-28 | 链高亮默认关 | F `flow-v873-chain-highlight` · 矩阵 **T-07** |
| FR-29 / FR-30 | 设置称呼与时段、备份只在设置 | V `verify-v851` · 矩阵 **T-12** · Story `clear-all-undo` `settings-backup-entry` `settings-ai-config` |
| FR-31 | 多标签拒写、撤销不覆盖后写、草稿保留 | U `unit-v886-sync-revision` · F `flow-v888-import-sync-meta` · E `storage-and-undo.spec.cjs` |
| 顺位重排 | 仅改顺序 vs 重排；窗口不足保留原时刻 | U `unit-v852` · S `smoke-v852` · E `today-wf-rank-repack` · 矩阵 **T-06** |
| 项目设置弹窗 | 保存/取消关闭；重分解；删除可取消 | V `verify-v903` · 矩阵 **T-14** · Story `project-edit-*` `project-ai-redo-*` `delete-project-confirm-cancel` |
| 桑基布局 / ICS 导出 | 列坐标与叶高；日历事件过滤 | U `unit-sankey-layout` · U `unit-export-ics` |

## Story 套件（日常不必跑满 82 条）

| 套件 | 何时跑 | 命令 |
|------|--------|------|
| smoke | 壳、汇总、关注、五视图 | `.\scripts\goalflow-story-pack-run.ps1 -DesktopOnly -Suite smoke` |
| day-boundary | 晨去调整/保持计划、跨日拒交 | `--suite=day-boundary` |
| rhythm | 周计划、周回顾、提前完成取消、无横滚 | `.\scripts\goalflow-story-pack-run.ps1 -DesktopOnly -Suite rhythm` |
| fill-enrich | 捕捉、晨晚、设置、项目弹窗 | `--suite=fill-enrich` |
| ai | AI 页与重分解 | `--suite=ai` |
| pomo | 番茄 | `--suite=pomo` |

定义在 `scripts/qa/story-suites.json`。全量 catalog 跑完仍可能有失败步骤；发版门禁用 `node scripts/tests/run.cjs --with-checks`，Story 作为 UI 回归而不是「0 失败才算规格通过」，除非当次改动就在对应套件里。

## 写新用例时挂到哪里

| 改动 | 至少一层 |
|------|----------|
| 纯函数（排序、评分、期限、MIT） | `scripts/tests/unit/` |
| 跨函数且带保存/撤销 | `scripts/tests/flow/` |
| 版本结构或文案守卫 | `scripts/checks/verify-v*.cjs` |
| 弹窗分支、确认框 | `scripts/checks/smoke-v*.cjs` |
| 双视口点击、表单、截图 | `scripts/qa/stories/*.json`，并写入 `_catalog.json` |
| 已有矩阵场景回归 | `scripts/e2e/*.spec.cjs` |

改 bug 先加一条能变红的用例，再改产品代码。
