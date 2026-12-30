# GW 报告 HTML · 模块审阅补充

浏览器编辑不会自动保存源 HTML。优先用导出按钮将 notes-*.json 放入本域 .gw/，也可在 .gw/notes.md 每行写 “- test F15 补重复拉黑”。对话中确认的变更写入同一记录并关联决策。历史 HTML 按下列格式兼容。

## HTML 结构（每个 `section.mod` 必填）

紧接 `</div><!-- mod-b -->` 之后、`</section>` 之前插入（见 `doc/_report/gw-user-note-snippet.html`）：

```html
<aside class="gw-user-note" data-gw-report="plan" data-gw-skill="gw_plan" data-gw-section="c3" aria-label="审阅补充">
  <p class="gw-user-note-hint">审阅补充：…</p>
  <div class="gw-user-note-body"></div>
</aside>
```

| 属性 | 取值 |
|------|------|
| `data-gw-report` | `plan` / `test` / `review` / `run` / `pipeline` |
| `data-gw-skill` | 消化该条的 skill：`gw_plan` / `gw_test` / `gw_code` / `gw_review` / `gw_run` / `gw_pipeline` |
| `data-gw-section` | 与 `section#id` 一致（如 `c3`） |

用户在 **`gw-user-note-body`** 内写纯文本或多行（可含 `F05`、`SM-E-03`、列表）。保存 HTML 文件即可。

## 抽取（resume 第 0 步）

```bash
bash scripts/gw/extract-html-user-notes.sh doc/<大模块>/<小模块>
# Windows
# powershell -File scripts/gw/extract-html-user-notes.ps1 -Domain doc/season/mission_play
```

`note_count > 0` → 编排者按 `data-gw-skill` 分组，写入 pipeline **§04 或 §05**（`用户补充 N-ID`），并 **先执行对应 skill** 再跑其余缺口。

## 消化规则（按 skill）

| skill | 典型补充 | 写入 README/MD |
|-------|----------|----------------|
| **gw_plan** | 漏功能点、协议、配表、**特别注意** | 功能点 / §4c / 待确认 / 协议；§4b 摘要增量 |
| **gw_test** | 缺场景、缺 N/S/E/P 用例 | 测试用例表新行 + 风险/矩阵；`gw_test-run` 如需则改 |
| **gw_code** | 实现遗漏、要补测试 | 实现记录 / 票；触发补码 |
| **gw_review** | 审阅意见 | review md §10 或 §04 |
| **gw_run** | 要补跑哪些用例 | run 范围；再 gw_run |
| **gw_pipeline** | 跨阶段 | §04 P-ID |

## 归档与跨轮去重

1. 用 resolve_resume.py 域 verify --json 汇总原文与 N-ID。resume 在重新生成前归档 notes，保留原文与责任阶段。HTML 提取脚本只用于旧格式，是否待处理以清单 resolved 为准。
2. 完成修改、复核并写入对应 README 或报告后，执行 resolve_resume.py 域 resolve --note N-编号 --proof "R7 对应 FR-S-07，修改位置和验证结果"。已有 N-ID 不重复执行。
3. 重生成只清理已归档且验证过的输入框。未完成、转交、验证受阻的意见继续保留。§05 记录关联 P-ID 或 D-ID，不得丢弃用户原文。

### 逐节补充与选中反馈

当前视图的每个业务章节末尾保留可直接填写的补充框，展开条目还可使用“补充此条”。底部仅承担跨章节补充和归档。任一导出按钮收集本页所有非空补充，保留 report、section、label、skill、item（有条目时）和 text。相同内容在不同条目上分别保留。导出的 notes-*.json 放入域内 .gw/ 后再续跑，未导出前勿刷新。

验收时检查指标卡、表格行和可展开条目的悬停底色，移走指针后展开项仍有选中底色。至少同时填写两个章节和一个用例并验证导出位置。修改报告结构或 CSS 后运行 scripts/gw/check_report_ui.py，需本机 Playwright 和 Chromium。
