# 增补用例（2026-12-16）

来源：`@goalflow-test-case-generator` 四类表、`@goalflow-mobile-layout` 溢出清单、`/qa-only` 只核对选择器与页面结构、不改产品代码。

需求依据：`docs/spec/requirements.md` FR-11 / FR-23 / FR-24，`docs/spec/flows.md` §2、§6 以外的周节奏，`openFull` 不涉及。函数：`openWeekPlan`、`openWeekReview`、`offerPullForwardAfterEarlyFinish`。

**待确认：1 条**（GF-MOB-BOUND-001）。

| 编号 | 测试场景 | 需求依据 | 依据置信度 | 前置条件 | 测试步骤 | 预期结果 | 优先级 | 自动化建议 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| GF-WEEK-NORMAL-001 | 勾选本周重点并承诺 | FR-23 · `renderWeekPlanPanel` `#ccCommit` | 明确 | 日程夹具，存在 im≥4 叶子 | 今日 → 侧栏「周计划」→ 勾选 1 件 → 下一步 → 我承诺 | `meta.weekPlans[本周].rocks` 至少 1 条；面板收起 | P0 | Story `story-journey-week-plan-commit` |
| GF-WEEK-ERROR-001 | 没有合格叶子 | FR-23 · `weekPlanCandidates` 要 im≥4 且非习惯 | 明确 | 只有根节点的单项目 | 打开周计划 | 面板可见，提示暂无候选；不写入 rocks | P0 | Story `story-journey-week-plan-empty` |
| GF-WEEK-BOUND-001 | 超过 5 件 | `wpSave`：`picks.length > 5` 则 toast 返回 | 明确 | 至少 6 个 im≥4 叶子 | 全选后点下一步 | toast「最多 5 件」；不进入承诺卡 | P1 | unit（夹具造 6 叶）；本次不写 Story |
| GF-WEEK-DATA-001 | 承诺失败不报成功 | FR-31 · `ccCommit` 里 `saveMeta()` 失败则 return | 明确 | 承诺卡已打开，存储拒写 | 点我承诺 | 不 toast 成功；rocks 不落盘 | P1 | flow（已有拒写旅程可复用）；本次不写 Story |
| GF-REVIEW-NORMAL-001 | 侧栏进入周回顾 | FR-24 · `openWeekReview` → `#/review` | 明确 | 已进入今日 | 抽屉（移动）→「周回顾」 | `#view-review` 为活动视图，可见保存按钮 | P0 | Story `story-journey-review-week-open` |
| GF-REVIEW-ERROR-001 | 取消不写回顾 | `wrCancel` 离开页且不 `saveMeta` 回顾稿 | 明确 | 回顾页已开，改了复盘文字 | 点取消 | 回到进入前的视图；回顾存档不变 | P1 | 待下一条 Story；本次只锁打开 |
| GF-PULL-NORMAL-001 | 提前完成点「保持原排期」 | FR-11 · `offerPullForwardAfterEarlyFinish` 取消 | 明确 | 一项已完成且计划结束比现在早 ≥10 分钟，后面还有更晚的任务 | 弹出确认后点「保持原排期」 | 确认框关闭；后续 `time` 不被重排 | P0 | Story `story-journey-pull-forward-cancel` |
| GF-PULL-BOUND-001 | 早不足 10 分钟不询问 | 函数 `early < 10` 直接 return | 明确 | 计划结束只比现在早 5 分钟 | 完成该项 | 不出现确认框 | P1 | unit |
| GF-PULL-DATA-001 | 确认前移时后续已被改过 | 函数比对 `e.node.time !== e.time` | 明确 | 确认框开着时另一处改了后续时刻 | 点「调整后续」 | toast「后续任务已变化」；不重排 | P1 | unit |
| GF-MOB-NORMAL-001 | 今日页无整页横滚 | mobile-layout 清单 §1 · 视口 1280 与 390 | 明确 | 日程夹具今日页 | 读 `scrollWidth` 与 `clientWidth` | 差值 ≤ 2px | P0 | Story `story-journey-mobile-no-hscroll` |
| GF-MOB-BOUND-001 | 约 360px 同样无横滚、主按钮可点 | mobile-layout 清单要求约 360 与 900 | **待确认** | 宽度 360 | 今日、周计划脚栏、回顾保存 | **待产品确认**：自动化视口维持 390 是否够，还是门禁必须含 360 | P1 | manual-only |
| GF-MOB-ERROR-001 | 弹窗主按钮不被遮罩挡住 | qa-only：`confirmModal` 须叠在 `#workflowMetaModal` 之上 | 明确 | 项目设置里点删除 | 点确认框「取消」 | 能点到；取消不删项目 | P0 | 已有 `story-journey-delete-project-confirm-cancel`（若仍失败是产品缺陷，本批不改产品） |

自检：四类齐全；编号与依据齐全；步骤可在 Story 或 node 测试执行；自动化只指向本仓 Story/unit/flow；边界含空候选、不足 10 分钟、5 件上限、360 宽度。待确认 1 条。
