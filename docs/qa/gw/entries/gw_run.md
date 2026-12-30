---
name: gw_run
description: GoalFlow /gw_run · 执行验证与证据回填。仅针对 GoalFlow 仓库。
---

# 执行验证与证据回填

用户要求跑测时直接执行。默认 node scripts/gw.cjs，按 README 的模块表将中文范围映射为可组合参数。快速用 quick，浏览器用 e2e，发版用 release。失败后给出最小复跑命令，明确是否仅选测。

从 GoalFlow 仓库根目录读取 docs/qa/gw/README.md，再按需读取 docs/qa/gw/reference/gw_run/SKILL.md。原项目命令和业务约束以适配表为准。

按用例映射选测试层，记录时间、命令、退出码、实际断言与日志。区分跳过、超时、环境阻塞、失败和成功。只回填已实跑的结果。

按需读取 reference/ 下的配套资料（目录取 SKILL.md）：gw_pipeline/EVIDENCE_RULES.md。
报告章节取 docs/qa/gw/reference/gw_run/RUN_TEMPLATE.md，输出按适配表生成。
