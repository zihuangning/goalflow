---
name: gw_code
description: GoalFlow /gw_code · 测试驱动实现。仅针对 GoalFlow 仓库。
---

# 测试驱动实现

对已授权的实现自动补充回归测试。缺陷先红后绿，规则组合落 unit，跨视图、撤销与刷新落 flow，交互落 Story probe 或 E2E。先运行 node scripts/gw.cjs 加模块名，交付前运行 node scripts/gw.cjs；UI 变化追加 e2e。

从 GoalFlow 仓库根目录读取 docs/qa/gw/README.md，再按需读取 docs/qa/gw/reference/gw_code/SKILL.md。原项目命令和业务约束以适配表为准。

按 F-ID 分类复用、缺测、缺实现、阻塞。先复现失败，再最小实现、跑绿、复查，记录实际命令和差异。遵循 goalflow-engineering，UI 探索用 goalflow-ui-explore。只在涉及 server 时考虑 Go 专项。

按需读取 reference/ 下的配套资料（目录取 SKILL.md）：tdd、golang-patterns、golang-testing、golang-refactoring、golang-troubleshooting。

