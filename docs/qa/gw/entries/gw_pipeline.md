---
name: gw_pipeline
description: GoalFlow /gw_pipeline · 交付管线、断点续跑。仅针对 GoalFlow 仓库。
---

# 交付管线、断点续跑

完整交付时按 README 调用 gw_run。默认全量 Node 回归，涉及 UI 交互追加浏览器验证，发版直接使用 release。仅生成用例时不触发执行。

从 GoalFlow 仓库根目录读取 docs/qa/gw/README.md，再按需读取 docs/qa/gw/reference/gw_pipeline/SKILL.md。原项目命令和业务约束以适配表为准。

按 plan → test（含 test_scenario）→ code → review → run 编排，先核对历史缺口，只执行授权范围。仅设计时止于用例评审。逐阶段记录结论、证据、未完成项与下次入口，汇总不掩盖失败。

按需读取 reference/ 下的配套资料（目录取 SKILL.md）：PIPELINE_CHECKLIST.md、STAGE_CONTRACTS.md、RESUME_RULES.md。
报告章节取 docs/qa/gw/reference/gw_pipeline/PIPELINE_REPORT_TEMPLATE.md，输出按适配表生成。
