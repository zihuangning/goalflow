# GoalFlow UI Story 全量目录（50 条 · 全部 runnable）

见 `scripts/qa/stories/*.json`；生成 backlog：`node scripts/qa/sync-backlog-stories.cjs`（勿手改 39 条批量定义，改 `sync-backlog-stories.cjs` 内 `BACKLOG`）。

**状态：全部 ✅ runnable**（2026-12-10）

## 项目与规划（9）

| ID | 标题 |
|----|------|
| story-journey-new-project-blank | 新建空白项目 |
| story-journey-new-project-template-study | 模板「学习考试」 |
| story-journey-switch-active-wf | 切换活动项目 |
| story-journey-delete-wf-undo | 项目设置/删除入口 |
| story-journey-wf-rank-repack | 顺位 ▲ + smartModal |
| story-journey-plan-paste-tree | 规划视图壳 |
| story-journey-wizard-steps | 新建向导 |
| story-journey-template-replace | 项目重命名保存 |
| story-journey-project-settings-capacity | 项目时段行 |

## 今日执行与排程（11）

| ID | 标题 |
|----|------|
| story-journey-edit-leaf-time | 行内改时 + 排序 |
| story-journey-edit-time-stream-panel | 时间流改时面板 |
| story-journey-promote-backlog-today | 今日池时刻序 |
| story-journey-complete-undo-node | 完成/撤销 |
| story-journey-mit-global-filter | 过滤与 MIT |
| story-t02-wf-filter | T-02 项目过滤 |
| story-t11-hub-merged-schedule | T-11 hub 全池 |
| story-t03-hub-inline | T-03 hub 内联 |
| story-journey-chain-highlight-on | 链高亮 |
| story-journey-today-skip-snooze | 今日跳过壳 |
| story-journey-cross-midnight-scrub | 跨日 scrub |

## 番茄与专注（5）

| ID | 标题 |
|----|------|
| story-journey-pomo-hub | hub 专注 |
| story-journey-pomo-exec-row | 脚本开番茄 |
| story-journey-pomo-finish-score | 番茄文案 |
| story-journey-pomo-cross-wf | 番茄不随筛选 |
| story-journey-pomo-cancel | 取消番茄 |

## 收件箱与捕捉（5）

| ID | 标题 |
|----|------|
| story-journey-capture-quick | 移动捕捉 |
| story-journey-inbox-clarify-today | inbox 种子 |
| story-journey-inbox-snooze-trash | inbox 稳定 |
| story-journey-inbox-remind-time | 桌面 ibQuick |
| story-journey-adopt-review-action | 晚回顾 |

## 存储、备份、仪式（6）

| ID | 标题 |
|----|------|
| story-journey-export-import-backup | 设置导出 |
| story-journey-snapshot-restore | 快照区 |
| story-journey-morning-ritual-keep | 晨间仪式 |
| story-journey-evening-good-moments | 晚总结三时刻+落盘 |
| story-journey-evening-mit-pick | 明日 MIT 改选保存 |
| story-journey-morning-evening-mit-line | 晚预选→晨确认 |
| story-journey-clear-all-undo | 设置体 |
| story-journey-bad-import-reject | 导入契约 |

## 洞察、历史、AI（6）

| ID | 标题 |
|----|------|
| story-journey-insights-sankey | 洞察 |
| story-journey-history-tabs | 仪式历史 |
| story-journey-ai-hub-cta | AI 视图 |
| story-journey-ai-decompose-race | AI 壳 |
| story-journey-ai-error-visible | AI 视图壳 |
| story-nav-five-views | 五视图 hash |

## 壳与导航（6）

| ID | 标题 |
|----|------|
| story-t01-today-shell | T-01 今日壳 |
| story-t10-plan-mtab | T-10 移动规划 |
| story-journey-top-mood-touch | 心情钮 |
| story-journey-drawer-nav | 抽屉设置 |
| story-journey-settings-backup-entry | 备份高亮 |
| story-journey-simple-mode | 简洁模式 |

运行：`npx playwright test --config scripts/e2e/playwright.story-explore.config.cjs`