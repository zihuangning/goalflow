# 增删改清单（GoalFlow 默认门禁）

> 新功能 / 改业务逻辑前对照本表；自动化：`scripts/checks/verify-crud-gate.cjs`（随 `checks/run.cjs`）。  
> 权威细节见 `openmemory.md` Patterns · `AGENTS.md` 硬约束。

## 1. 创建节点

| 规则 | 说明 |
|------|------|
| **只经 `newNode(partial)`** | 禁止散落字面量漏字段（`source`/`anchor`/`conf`/`habitKr*` 等） |
| 来源标记 | `source`: parse / wizard / inbox / review / insert / habit / template… |
| 插入后 | `recomputeSchedule` → `save`（工作流）→ 视场景 `afterChange` |

## 2. 期限字段

| 规则 | 说明 |
|------|------|
| **只经 `setNodeDeadline(node, val, anchor?)`** | 写入口唯一：`deadline` / `deadlineText` / `deadlineDate` / `daysLeft` / `overdue` / `deadlineAnchor` |
| 允许例外 | `applySuggestions` / `normalizeNode` / `parseText` 解析路径（推断期）；**业务写路径**（晚总结改期、滚存、提到今天）必须走 `setNodeDeadline` |
| 派生值 | `daysLeft`/`overdue` 由排期重算；勿手搓后当权威 |

## 3. 删除 / 整树替换

| 场景 | 必须调用 |
|------|----------|
| 删节点（含子树） | `purgeNodeRefs(wfId, droppedIds, backup?)`；undo 用 `restoreNodeRefs` |
| 删项目 | `purgeWorkflowRefs(wfId)` |
| 整树替换（`doParse` / AI 分解 / 模板） | **先** `purgeCurrentTreeRefs()` 再 `state.nodes = …` |
| 今日行删 | `deleteTodayNode` → 临时切流 + `deleteNode`（禁止自写 `w.nodes=` 过滤） |

## 4. Meta 变更与 `saveMeta`

| 模式 | 例子 |
|------|------|
| **助手内自 `saveMeta`** | `setNodeDone`、`purgeCurrentTreeRefs`、`trimLogs`、部分 inbox/streak 写路径 |
| **调用方必须 `saveMeta`** | 改 `prefs`/`capacity`/`ritual`/`weekPlans`/`pendingActions`/回顾保存/`habitKr` 仅改节点字段时仍靠 `save()`；改 meta 映射必须显式 `saveMeta` |
| 缓存注意 | 设置保存前可 `_lastMetaJson=null` 强制落盘（见 v8.51） |
| 恢复后 | `importBackupText` / `restoreSnapshot` → `saveMeta` + `reconcileRefsAfterRestore` |

## 5. 今日池 / 容量 / 口径

| 触点 | 口径 |
|------|------|
| 执行清单 / MIT 候选 | `todayAggregatedPool` / `todayExecutionPoolFor`（全局预算递减 `dayCapGlobal`） |
| 容量条「今日可做完性」 | **全局**，不随 `_wfOnly` / `todayWfFilter` |
| 周预算 | 有全局配置才显示「本周总预算」；否则勿用全局 est vs 单项目 cap |
| 「→今天」/ 滚存 | `promoteNodeToToday`（可撤回）；批量滚存超日容须警告 |
| Focus / MIT 邻域 | Soft warn：**今日焦点集合 > 3** 提示，默认不硬拦 |

## 6. 确认与弹窗

| 规则 | 说明 |
|------|------|
| 用户确认 | **`confirmModal`**（Promise）；禁止把原生 `confirm()` 当唯一路径（WebView 会吞） |
| 新弹窗 | `buildModalHtml` + `openModalMask`；脚栏 `.modal-foot` 主操作最右 |
| 失败可见 | toast / 弹窗；禁止静默当成功 |

## 7. 发版前自检（Agent）

1. 本清单各项有触点则已遵守  
2. `node scripts/checks/run.cjs`（含 **verify-crud-gate**）  
3. 逻辑变更至少一层 unit/flow/smoke/verify  
4. 改静态资源：六处 `?v=` 同号 bump  
5. 更新 `openmemory.md` / 必要时 `docs/TEST-CASES.md`

---

**接线**：`AGENTS.md` · `docs/dev/agent-scenario-workflows.md` §0/§1 · 本文件。
