# 模块

纯前端 SPA。逻辑在 `assets/js/gf-model.js`（状态与规则）、`gf-ui.js`（渲染）、`app.js`（启动接线）。加载顺序以 `scripts/app-scripts.cjs` 为准。视觉组件见 [`../DESIGN-SYSTEM.md`](../DESIGN-SYSTEM.md)。

## 信息架构

```text
壳
├─ 今日 #view-today
│   ├─ 执行（默认）  MIT · 执行清单 · 习惯 · 已完成
│   ├─ 汇总 #todayHubPanel          全项目排期（FR-12）
│   └─ 周计划 #weekPlanPanel        本周重点（FR-23）
├─ 规划 #view-plan                  文本 / 树 / SMART
├─ 洞察 #view-insights              回顾｜精力图｜四象限
├─ 历史 #view-history               晨晚周与周期记录
├─ 回顾 #/review                    周回顾工作区（FR-24）
└─ AI  #view-ai                     枢纽、历史、Key、SMART
```

暖桃（`data-theme=peach`，≤900px 为移动）：左栏项目卡、中栏执行、右栏能量 / 时间流 / 关注。移动用底栏 `mtab` 与 `#todayMobileStream`，不用桌面三栏。

## 模块对照

| 模块 | 用户看到的 | 主要入口 | 持久化 |
|------|------------|----------|--------|
| 项目 | 左栏卡片、设置弹窗 `#workflowMetaModal` | `ensureWorkflows`、`deleteWorkflow`、`applyWorkflowTodayOrderMove` | `goalfocus.workflows.v2` |
| 目标树 | 规划树、行内重要/费力 | `parseText`、`newNode`、`setNodeDeadline`、三级 `purge*` | 各项目 `nodes` |
| 今日池 | 执行清单 | `todayExecutionPoolFor`、`packTodayExecSchedule`、`sortTodayExecEntries` | 节点 `time` / `timeDk` / `planDate` |
| MIT | 今日主任务标记 | `syncTop`、`setGlobalMitPin` | `state.topId` + `state.topWfId` |
| 时间流 | 右栏 / 移动时间流卡 | `todaySchedulePoolAll`、`todayMergedScheduleEntries`、`renderTodayAside` | 只读投影，改时走同一写入 |
| 汇总 | `#todayHubPanel` | `openTodayScheduleHub`、`setTodaySubview` | 过滤键 `goalflow.todayWfFilter`（只影响执行清单） |
| 关注 | 右栏预览 + `#smartModal` | `openFullAttentionPanel`、`attentionStaleOverdue`、`inboxPending` | `meta.inbox`、节点停滞/暂停字段 |
| 收件箱 | 捕捉、澄清、稍后 | `openQuickCaptureModal`、`clarifyInbox`、`addInbox` | `meta.inbox[]` |
| 番茄 | `#pomoBar` | `startPomo({nodeId,wfId})`、`finishPomo` | `meta` 内番茄状态 + `scoreLog` |
| 完成账 | 勾选、已完成区、表现分 | `setNodeDoneInWorkflow`、`scoreDoneItem`、`todayScore` | `meta.executionLog`、`meta.scoreLog`、`dailyCompletions` |
| 晨晚 | `#ritualModal` | `openRitualModal`、`tickRitualAlarms` | `meta.ritual`、`morningPlans`、`eveningDispo`、`goodThings`、`dayNotes`、明日 MIT 预选 |
| 周计划 / 周回顾 | `#weekPlanPanel`、`#/review` | `openWeekPlan`、`computePeriodStats` | `meta.weekPlans[wk].rocks`、回顾存档 |
| 洞察 | 桑基、四象限、完成历史 | `buildView`、`sankeyLayout`、`setInsightsSubTab` | 当前项目树 + 完成日志（展示不另写一份完成） |
| AI | AI 页、新建项目分解 | `autoDecomposeGoal`、`insertAITasks`、`resolveLLMChatUrl` | `gf_llm_key` / `gf_llm_base` / `gf_llm_model`（勿写入仓库） |
| 设置 / 备份 | `#settingsModal` | `openSettingsModal`、导入导出 | `goalfocus.meta.v1`；UI 偏好 `goalflow.*` |
| 可选云同步 | 设置内开关，默认关 | `flushCloudPush`、冲突层 `#cloudConflictModal` | `meta.sync`（`revision`、`serverRevision`、`pending`） |

## 状态怎么分

- `state.workflows[]`：全部项目。`state.activeWorkflowId`：规划/洞察正在看的项目。
- `state.nodes`：活动项目的树镜像，不是第二份数据。写入后必须回到所属项目。
- `state.meta`：评分、仪式、收件箱、容量、同步版本等。
- `goalflow.todayWfFilter`：执行清单「只看某项目」，与活动项目可以不同。

## 规则收口（改模块时必须走现有入口）

| 规则 | 唯一入口 |
|------|----------|
| 新节点 | `newNode(partial)` |
| 期限五字段 | `setNodeDeadline` |
| 删节点 / 删项目 / 换整棵树 | `purgeNodeRefs` / `purgeWorkflowRefs` / `purgeCurrentTreeRefs` |
| 用户确认 | `confirmModal`（确认框叠在其它遮罩之上） |
| 弹窗 | `buildModalHtml` + `openModalMask`；脚栏靠右，主按钮在最右 |
| 进度百分比 | 只计叶子，见 [`../PROGRESS-ROLLUP.md`](../PROGRESS-ROLLUP.md) |

## 代码落点

| 层 | 文件 |
|----|------|
| 规则与存储 | `assets/js/gf-model.js` |
| 今日/暖桃/弹窗渲染 | `assets/js/gf-ui.js` |
| 启动、主题落地后的刷新 | `assets/js/app.js` |
| 主题色 | `assets/js/gf-tokens.js`（仅 peach） |
| 示例数据 | `assets/js/gf-demos.js` |
| 可选同步 API | `server/`，说明见 [`../dev/goalflow-api.md`](../dev/goalflow-api.md) |

`openmemory.md` 的 Components 节是这些入口的变更记录。新行为先写进 [requirements.md](./requirements.md)，再补实现注记。
