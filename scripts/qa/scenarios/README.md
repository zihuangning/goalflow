# Flow 场景 JSON（对标 apitest YAML）

与 `scripts/tests/flow/*.cjs` **一一对应**：每套件一个 `flow-<name>.json`，供文档化步骤、QA 对账与 `verify-v890` 守卫。

## 字段

| 字段 | 必填 | 说明 |
|------|------|------|
| `schemaVersion` | ✓ | 当前为 `1` |
| `id` | ✓ | 与文件名一致（无 `.json`） |
| `title` | ✓ | 中文短标题 |
| `flowSuite` | ✓ | 相对仓库根的 `.cjs` 路径 |
| `steps` | ✓ | 非空数组 |
| `matrixIds` | | `TEST-CASES.md` 双视口矩阵 T-xx（若有） |
| `riskAreas` | | 高风险缺口 / 叙事段落的简短标签 |
| `related` | | `unit` / `smoke` / `verify` / `e2e` 套件名片段 |

### `steps[]`

| 子字段 | 说明 |
|--------|------|
| `id` | 步骤编号（字符串） |
| `phase` | 可选分组（A/B/C 或主题名） |
| `action` | 构造状态或调用什么 |
| `expect` | 断言口径（与人读 TEST-CASES 明细一致） |
| `refs` | 可选：函数名、存储键 |

## 维护

1. 新增 `scripts/tests/flow/flow-*.cjs` → 同步新增同名 JSON + 更新 `_catalog.json`。
2. 校验：`node scripts/qa/validate-scenarios.cjs`（`run-pipeline` 与 `verify-v890` 会调用）。
3. 真源断言仍在 `.cjs`；JSON 不得与实现冲突，改 flow 时先改测试再改 JSON。