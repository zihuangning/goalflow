# GoalFlow 产品文档索引

当前功能口径以本目录为准（基线约 **v9.11**）。其它文档各管一段，冲突时按下表取舍。

| 你要找 | 读这篇 | 不要当成当前规格的 |
|--------|--------|-------------------|
| 用户能做什么、验收是什么 | [requirements.md](./requirements.md) | `PRODUCT-FLOW.md` 第 3 节仍标 v6.2，后半是版本史 |
| 模块、数据、入口函数 | [modules.md](./modules.md) | `openmemory.md` 是实现流水账，不是需求 |
| 用户流程与写入边界 | [flows.md](./flows.md) | `six-stage-workflow.md` 是**开发**六阶段，不是用户流程 |
| 需求对应哪层测试 | [test-map.md](./test-map.md) | `STORY-CATALOG.md` 只列 UI Story，不含 unit/flow |

## 配套文档（仍有效）

| 文档 | 角色 |
|------|------|
| [`../preflight/goalflow.md`](../preflight/goalflow.md) | 技术边界、不做清单、发版门禁 |
| [`../PRODUCT-FLOW.md`](../PRODUCT-FLOW.md) | 行为科学依据与已落地的产品动机；功能清单以本目录为准 |
| [`../DESIGN-SYSTEM.md`](../DESIGN-SYSTEM.md) | `gf-` 视觉与弹窗壳。主题下拉已在 v8.49 移除，现仅 **peach** + 明暗 |
| [`../PROGRESS-ROLLUP.md`](../PROGRESS-ROLLUP.md) | 进度只计叶子 |
| [`../dev/business-data-audit.md`](../dev/business-data-audit.md) | 跨页数据一致性的事故与修复记录 |
| [`../TEST-CASES.md`](../TEST-CASES.md) | 双视口矩阵 T-01–T-14 与历史覆盖表 |
| [`../qa/STORY-CATALOG.md`](../qa/STORY-CATALOG.md) | 72 条 UI Story 目录 |
| [`../TESTING.md`](../TESTING.md) | 测试分层与命令 |

## 维护

改用户可见行为时：先改 `requirements.md` 对应条目（或新增 FR），再在 `test-map.md` 挂上至少一层测试，并同步 `TEST-CASES.md` 里被触及的 T-xx。UI 旅程先出可评审用例，人审后按 `@goalflow-ui-explore` 探索并固化 Story。实现细节进 `openmemory.md`，不要把版本号流水写回需求正文。
