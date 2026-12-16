---
name: lemon-checklists
description: Lemon Checkpoints 别名（开发/测试协同用的可勾选测试执行清单）。把需求、原型、截图转成按风险排序的测试点与 Excel 五表（执行看板、测试清单、待确认、规则证据、覆盖地图）。触发：测试点清单、协同自测清单、lemon-checkpoints。不替代逐步用例或 GoalFlow 自动化。
---

# Lemon Checklists（开发协同自测清单 · 别名）

对应已安装技能 **Lemon Checkpoints**；执行时必须先完整读取：

`.cursor/skills/lemon-checkpoints/SKILL.md`

及 `references/`、`assets/`、`scripts/`。

**来源**：`summerliu90/lemon_skills@lemon-checkpoints`（柠檬班测试点编写 skill 的公开镜像）。

**与 GoalFlow 分工**：

| 场景 | 用 |
|------|-----|
| GoalFlow 业务用例矩阵、Story Pack | `@goalflow-test-case-generator` + `scripts/qa/` |
| 通用需求材料 → 风险排序测试点 / Excel 清单 | `@lemon-checklists` 或 `@lemon-checkpoints` |
| 需求架构 + 给开发的测试点 Checklist 模板 | `@qa-requirement-specialist` |

若你指的是**其他**名为「Lemon Checklists」的 GitHub 仓库，请提供完整 URL，可再 `npx skills add` 安装并替换本别名指向。