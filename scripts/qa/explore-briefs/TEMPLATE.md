# 探索 brief 模板

复制到 `scripts/qa/explore-briefs/YYYY-MM-DD-<短名>.md`。完整探索纪律见 `@goalflow-ui-explore`。

**环境**：`http://127.0.0.1:4173/index.html?nocache=<当前?v=>#/<view>`  
**boot**：`e2e-quiet` · `llm-stub` · 其他 preset  
**驱动**：Playwright CLI（本会话未混用 MCP）  
**用例**：`GF-…` 或 `T-xx`

## 结论摘要

| 发现 | 沉淀 |
|------|------|
| （页面事实） | 新 Story / 改 locator / 不固化（原因） |

## 逐步证据

| 步 | 操作 | 快照 | 截图 | 观察结果 |
|----|------|------|------|----------|
| 1 | snapshot 今日 | `artifacts/ui-explore/….yml` | `….png` | 目标控件 ref=eN |

## DOM 锚点

- 录制文件：`artifacts/ui-explore/….recording.txt`（`recording-stop` 输出）
- 稳定 locator（`generate-locator` 输出 → Story locator）：
- 录制外补齐的步骤（goto / reload / script）：
- 业务探针：`wfId` + `nodeId` / 日期键 / meta 字段

## 固化

- [ ] 步骤取自 `recording-stop`，locator 取自录制或 `generate-locator`，产物里没有 ref
- [ ] 转写后的 locator 只命中一个元素
- [ ] `scaffold-story.cjs` 已写出 JSON
- [ ] 已补 `expect.probe`
- [ ] `validate-stories.cjs` 通过
- [ ] 人审后再进 `_catalog.json`

## 未固化

写明原因：一次性摸底、待确认需求、或已有 Story 覆盖。
