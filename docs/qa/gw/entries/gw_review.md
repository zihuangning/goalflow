---
name: gw_review
description: GoalFlow /gw_review · 只读审查和覆盖审计。仅针对 GoalFlow 仓库。
---

# 只读审查和覆盖审计

从 GoalFlow 仓库根目录读取 docs/qa/gw/README.md，再按需读取 docs/qa/gw/reference/gw_review/SKILL.md。原项目命令和业务约束以适配表为准。

独立核对需求、实现和测试的双向追溯，检查历史 R-ID、回归、数据隔离和证据。按严重程度给出文件行号、触发步骤、影响和建议。仅审查不修复。

按需读取 reference/ 下的配套资料（目录取 SKILL.md）：code-review、chinese-code-review、code-explorer。
报告章节取 docs/qa/gw/reference/gw_review/REVIEW_TEMPLATE.md，输出按适配表生成。
