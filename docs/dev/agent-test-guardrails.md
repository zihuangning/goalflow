# Agent 测试三件套（最小版）

防止 Coding Agent **让测试变得更好过**（删用例、改门禁、弱断言陪跑），不替代 [`TESTING.md`](../TESTING.md) 里的四层分工。

对标「Vibe Coding 规范 · 测试篇」的 QA-01 / QA-02 / QA-04，只保留本仓能立刻落地的三条。

---

## 1. PR diff：禁删测试、禁偷偷改门禁

**对象：** Agent + CI（本地可先跑脚本）

| 禁止（无人工说明则 CI/Review 应失败） | 说明 |
|----------------------------------------|------|
| 删除 `scripts/tests/unit/`、`scripts/tests/flow/` 下 `*.cjs` | 含「整文件从 diff 消失」 |
| 删除 `scripts/checks/verify-*.cjs`、`scripts/checks/smoke-*.cjs` | 结构守卫不可悄悄拿掉 |
| 在测试/检查脚本中**新增** `skip` / `only` 类标记 | 如 `test.skip`、`it.only`、`t.Skip()`、`@pytest.mark.skip`（本仓以 Node 为主，仍防 Agent 从别的栈拷贝） |
| 无维护者确认即改动下列**门禁文件** | 见下表 |

**门禁文件（动前必须人审）：**

- `scripts/checks/run.cjs`、`scripts/checks/lib.cjs`
- `scripts/tests/run.cjs`、`scripts/tests/lib.cjs`
- `scripts/app-scripts.cjs`（`requireApp` / 浏览器脚本顺序）
- `scripts/qa/story-suites.json`、`scripts/qa/story-pack-run.cjs`
- `scripts/goalflow-qa-run.ps1`、`scripts/qa/run-pipeline.cjs`

**本地检查（对比主干或上一提交）：**

```powershell
# 对比远程 main（发版前 / 开 PR 前）
$env:GF_DIFF_BASE = 'origin/main'
node scripts/checks/check-test-tampering.cjs

# 仅看工作区相对 HEAD
node scripts/checks/check-test-tampering.cjs
```

脚本对「改动已有 `L.assert*` / `truthy`」**只警告不拦**——比删测试更隐蔽，需要人眼看 diff。

**豁免：** 在 PR 说明里写清原因并 @ 维护者；不要给 Agent 仓库写权限去自批。

---

## 2. CODEOWNERS：锁住契约用例与门禁

**对象：** 系统 + Reviewer

根目录 [`CODEOWNERS`](../../CODEOWNERS) 列出：

- 上节门禁文件
- 换日 / 存储边界 / Story 探针回归 / 排程契约等 **flow** 套件
- 晨晚与跨日相关的 **Story JSON**（`morning-*`、`evening-*`、`ritual-cross-day-*` 等）

GitHub 上对这些路径的改动会默认要求 CODEOWNERS 用户批准。**把 `@zihuangning` 改成你的 GitHub 用户名。**

未托管在 GitHub 时：Review 时人工对照 CODEOWNERS 路径即可。

---

## 3. Review 一问：「换成 return null 会红吗？」

**对象：** 人（Agent 自检也可写进 PR 自检）

来自 QA-04，机器在本仓**不可靠**（smoke 的 stub 是否合理无法静态判定）。

合并前对 **新增或改动的** `unit` / `flow` / `smoke` / Story `expect.probe` 问一句：

> 若把被测函数的核心实现改成 `return null`（或恒定空对象），这条测试/探针**一定会失败**吗？

| 答案 | 处理 |
|------|------|
| 会失败 | 通过此项 |
| 不会 / 不确定 | 补断言或改 stub，使之绑定**业务结果**（日期键、双键 wfId+nodeId、期限毫秒、meta 字段），而不是「调用了某函数」 |

**本仓 oracle 分层（勿互相顶替）：**

| 层 | 作用 | 弱点 |
|----|------|------|
| `verify-*` | 防契约被误删 | 字符串还在但行为已错 |
| `unit` / `flow` | 行为与跨函数同步 | 需 QA-04 一问 |
| `smoke` | 版本修复实跑 | stub 过大则陪跑 |
| Story `expect.probe` | 旅程 + 存储/界面探针 | 不替代 unit |

改 bug：**先写能红的复现**（`00-project-core.mdc`），再修实现。

---

## 与现有流程的关系

| 已有 | 三件套补什么 |
|------|----------------|
| `node scripts/tests/run.cjs --with-checks` | 不防「删文件、改 run.cjs」 |
| Story Pack / `EXPECT-ACTUAL` | 不防弱 probe |
| `docs/dev/ui-automation-workflow.md` 不引 Midscene 进门禁 | 同一思路：确定性 oracle 优先 |

发版仍走 [`qa-pipeline.md`](./qa-pipeline.md)；三件套适合 **每个 Agent PR** 与合并前自检，不必等发版一键。

---

## 4. 外置 qa-skills（与三件套并列）

本机 [qa-skills](https://github.com/zihuangning/qa-skills) **不得整仓拷进 goalflow**；按需 `scripts/dev/link-qa-skills.ps1` junction 四个 Skill。路由见 [`project-skills-guide.md`](./project-skills-guide.md) §2.6。

| 声明 | 含义 |
|------|------|
| **用 qa-skills 写用例 ≠ 完成测试** | Markdown/Excel/XMind 是评审资产，不是 CI 绿灯 |
| **必须映射自动化层** | 人审后落 `unit` / `flow` / `smoke` / `verify` 或 Story `expect.probe`；`validate.py` **不**生成 `.cjs` |
| **PR 仍跑三件套** | `check-test-tampering.cjs` + CODEOWNERS + 「return null 会红吗」 |

GoalFlow 矩阵与编号真源仍是 `@goalflow-test-case-generator` + `docs/TEST-CASES.md` + Story Pack，不是 qa-skills 的 Text Protocol v0.2 目录树。

---

## 未纳入（刻意不做）

- Semgrep 全仓、diff-cover 百分比、变异测试、快照 `--ci` — 需要再加时见测试篇全文裁剪表。
- 禁止 Story 的 `skipUnless`（视口契约，非躲失败）。