# ProjectBreak（Go 服务端）— code-review 适配

- **仓库根**：每个工作区下的 `server/projectbreak`（`go.mod` 所在目录）。
- **Standards**：`.cursor/rules/projectrule.mdc`、`openmemory.mdc`；改 `.go` 时对照仓内 C#/Go 相关规则（若存在）。子代理优先 **`go-reviewer`**。
- **Spec**：本仓无 `docs/agents/issue-tracker.md`。用户在消息里给：PR 描述、需求要点、或 `openmemory.md` 里相关条目；否则 Spec 轴仅标注「无外部 spec」。
- **Diff**：`git diff <fixed-point>...HEAD`（三点点），`projectPath` 给当前工作区 `server/projectbreak` 绝对路径。