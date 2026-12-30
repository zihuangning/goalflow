# GW 管线 × Codegraph（强制优先 · 预算制）

与仓库 `.cursor/rules/codegraph.mdc`、`projectrule.mdc` 一致。

## 硬规则

1. **第一条仓库调查** = MCP **`codegraph_explore`**（有 `.codegraph/` 时）。
2. **`projectPath`**：含 `go.mod` 的仓库根（Windows / Linux 见 `gw_dsh`）。
3. explore 返回的源码视为已 **Read**；**禁止**对同一符号再 Grep 凑步骤（除非 stale / 未索引）。
4. **无** `.codegraph/`：Grep/Read，各阶段记一句「无 Codegraph 索引」。
5. **OpenMemory** 不顶替结构摸底；**pipeline 改码**时记忆检索 **≤2 次/阶段**（决策+事实各最多 1），不重复同一 query。

## 基于证据的调查范围

plan 先查入口和已有能力，§4b 留下符号、路径和已验证事实。test/code/review 复用当前摘要；涉及间接锁、批量查询、全表复制、跨 Actor 写、集群槽位、协议注册或代码变化时，继续追到实际实现。索引陈旧或未覆盖的未跟踪文件直接核实源码。以能够解释调用代价、状态归属和失败路径为停止条件，不按调用次数截断。禁止重复全量扫描。run 和编排通常只读已有证据，若需诊断代码仍遵守索引优先。新增发现回填 §4b/§4c。

## DSH / Skills

- Linux 常无索引 → Grep，pipeline §05 备注。
- 分阶段 skill 闭包：`scripts/dsh/gw-skills-by-stage.list`（**勿**整包读 18 项）。
- Git 真源：`.cursor/skills/` → 容器 `/skills`。
