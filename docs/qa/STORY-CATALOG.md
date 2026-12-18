# UI Story 目录（82）

机器清单：`scripts/qa/stories/_catalog.json` 的 `runnableStoryFiles`。需求对照：[spec/test-map.md](../spec/test-map.md)。套件：`scripts/qa/story-suites.json`。

直接维护 Story JSON，勿运行会覆盖现有定义的旧 `sync-backlog-stories.cjs`。字段说明见 `scripts/qa/stories/README.md`。`-Suite journeys` 仅跑带业务结果的场景；默认全量包含辅助检查。

## 项目与规划

| Story | 标题 | 需求 |
|-------|------|------|
| story-journey-new-project-blank | 新建空白项目（无 AI） | FR-02 |
| story-journey-new-project-template-study | 模板「学习考试」 | FR-02 |
| story-journey-wizard-steps | 规划向导入口 | FR-02 |
| story-journey-plan-paste-tree | 粘贴多层目标，核对树和另一个项目 | FR-02 FR-25 |
| story-journey-switch-active-wf | 规划页切换活动项目 | FR-01 |
| story-journey-template-replace | 项目设置改名保存 | FR-29 |
| story-journey-project-settings-capacity | 收窄时段后，新任务排进该窗口 | FR-09 |
| story-journey-project-edit-save-close | 保存后关闭设置弹窗 | T-14 |
| story-journey-project-edit-cancel-close | 取消关闭设置弹窗 | T-14 |
| story-journey-delete-wf-undo | 确认删除当前项目，切换并刷新核对剩余任务（删除不可撤销） | FR-03 |
| story-journey-delete-project-confirm-cancel | 删除确认可取消 | FR-03 T-14 |
| story-journey-zero-workflows | 零项目只剩新建 | FR-03 |
| story-journey-wf-rank-repack | 调整项目顺位，不改时间，刷新保留 | T-06 |
| story-journey-lock-preview-repack | 跨项目锁定时间、预览、取消、确认重排与刷新 | T-06 |

## 今日执行与时刻

| Story | 标题 | 需求 |
|-------|------|------|
| story-t01-today-shell | 今日壳 | T-01 |
| story-t02-wf-filter | 点项目过滤 | T-02 FR-07 |
| story-journey-mit-global-filter | 今日只看仍保留全局 MIT | FR-06 |
| story-journey-edit-leaf-time | 改叶子时刻，清单与时间流一致 | FR-08 T-05 |
| story-journey-edit-time-stream-panel | 时间流试填取消、重开保存，核对另一项目 | FR-08 |
| story-journey-promote-backlog-today | 搜索未排任务并排进今天 | FR-08 |
| story-journey-complete-undo-node | 清单完成、规划树撤销，核对执行日志与评分 | FR-16 |
| story-journey-chain-highlight-on | 开启链高亮 | FR-28 |
| story-journey-today-skip-snooze | 次日晨计划放弃预选；不等同于今日换一批 | FR-21 |
| story-journey-cross-midnight-scrub | 跨日清掉过期 time（清单仍单调） | FR-09 |

## 今日汇总

| Story | 标题 | 需求 |
|-------|------|------|
| story-t03-hub-inline | 汇总内联 ↔ 执行 | T-03 |
| story-t03-hub-toggle | 再点汇总退回，过滤不变 | FR-12 |
| story-t03-side-hub-double-click | 侧栏汇总连点 | FR-12 |
| story-t03-nav-today-hub-exit | 汇总态再点「今日」 | FR-12 |
| story-t03-hub-drawer-stays-open | 点汇总收起抽屉，返回后保留筛选 | FR-12 |
| story-t03-hub-mobile-summary-toggle | 移动汇总后底栏今日退回 | FR-12 |
| story-t04-hub-top-back-exec | 顶栏返回执行 | FR-13 |
| story-t11-hub-merged-schedule | 过滤时汇总仍见全池 | FR-07 |
| story-t11-hub-thub-filter-exit | 汇总内「今日只看」退出并收窄 | FR-07 |
| story-journey-journey-hub-link | 桌面旅程条或移动时间流进入汇总，页内返回执行清单 | FR-12 |

## 关注与收件箱

| Story | 标题 | 需求 |
|-------|------|------|
| story-journey-attention-full | 查看全部关注（含空态） | FR-14 |
| story-journey-attention-inbox-seeded | 弹窗含待澄清 | FR-14 |
| story-journey-simple-mode-attention | 简洁模式仍能开关注 | FR-15 |
| story-journey-capture-quick | 移动快速捕捉 | FR-19 |
| story-journey-inbox-remind-time | 桌面常驻捕捉 | FR-19 |
| story-journey-capture-then-attention | 捕捉后关注弹窗有收件箱 | FR-20 |
| story-journey-peach-inbox-preview-click | 预览卡进收件箱 | FR-20 |
| story-journey-inbox-clarify-today | 澄清为今日任务 | FR-19 |
| story-journey-inbox-snooze-trash | 稍后、待澄清清空 | FR-19 |

## 番茄

| Story | 标题 | 需求 |
|-------|------|------|
| story-journey-pomo-hub | 汇总里对 MIT 开始专注 | FR-17 |
| story-journey-pomo-exec-row | 执行行启动番茄 | FR-17 |
| story-journey-pomo-finish-score | 番茄到期计时、计分与刷新防重复 | FR-17 |
| story-journey-pomo-cross-wf | 过滤别的项目时番茄仍绑原项目 | FR-17 |
| story-journey-pomo-cancel | 取消番茄 | FR-17 |

## 晨晚与周节奏

| Story | 标题 | 需求 |
|-------|------|------|
| story-journey-morning-ritual-keep | 晨间 MIT 障碍预案 | FR-21 |
| story-journey-morning-keep-plan | 晨计划「保持计划」顺排并开始一天 | FR-21 |
| story-journey-morning-go-adjust | 晨计划「去调整」进执行清单 | FR-21 |
| story-journey-evening-good-moments | 三个时刻 + 一句话 | FR-22 |
| story-journey-evening-wrap-idle-mobile | 清单清空 + 晚总结后移动「今夜已收工」 | FR-22 T-09 |
| story-journey-evening-mit-pick | 明日 MIT 改选落盘 | FR-22 |
| story-journey-evening-dispo-defer | 未完成改期 | FR-22 |
| story-journey-morning-evening-mit-line | 晚预选到晨确认 | FR-21 FR-22 |
| story-journey-ritual-cross-day-reject | 跨日仍开仪式时拒交晚总结与晨计划 | FR-21 FR-22 |
| story-journey-adopt-review-action | 晚回顾弹窗 | FR-22 |
| story-journey-history-tabs | 仪式历史视图 | FR-24 |
| story-journey-week-plan-commit | 周计划勾选并承诺 | FR-23 |
| story-journey-week-plan-empty | 无候选时周计划空态 | FR-23 |
| story-journey-review-week-open | 周回顾保存调整行动、改派项目并刷新 | FR-24 |
| story-journey-pull-forward-cancel | 提前完成保持原排期 | FR-11 |
| story-journey-mobile-no-hscroll | 今日页无整页横滚 | T-01 |

## 洞察、AI、导航、设置

| Story | 标题 | 需求 |
|-------|------|------|
| story-nav-five-views | 五视图 hash | FR-25 |
| story-t10-plan-mtab | 移动底栏进规划 | T-10 |
| story-journey-insights-sankey | 洞察壳 | FR-26 |
| story-journey-ai-hub-cta | 从指南进入配置说明 | FR-00c |
| story-journey-ai-error-visible | 无密钥时保留新项目，继续手动规划 | FR-00c |
| story-journey-ai-decompose-race | 本地模拟分解并核对生成的任务树，不覆盖竞态 | FR-27 |
| story-journey-project-ai-redo-cancel | 重分解确认取消 | T-14 |
| story-journey-project-ai-redo-closes-modal | 确认后关项目弹窗 | FR-27 |
| story-journey-project-ai-redo-no-key | 无 Key 走配置弹层 | FR-00c |
| story-journey-drawer-nav | 移动抽屉 + 设置 | FR-29 |
| story-journey-simple-mode | 简洁模式切换 | FR-15 |
| story-journey-top-mood-touch | 心情打卡落盘 | T-04 |
| story-journey-clear-all-undo | 称呼保存 | FR-29 |
| story-journey-settings-ai-config | AI 地址 / 模型 / Key | FR-00c |
| story-journey-settings-backup-entry | 设置内备份高亮 | FR-30 |
| story-journey-export-import-backup | 下载真实备份、改时、上传恢复、刷新对账 | FR-30 |
| story-journey-snapshot-restore | 改期后从快照恢复两个项目 | FR-32 |
| story-journey-bad-import-reject | 拒绝无效活动项目，原始存档与排期不变 | FR-32 |

运行：

```powershell
.\scripts\goalflow-story-pack-run.ps1 -DesktopOnly -Suite smoke
```
