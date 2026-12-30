# Agent 场景工作流（GoalFlow）

> 改编自 wechat_fitness `docs/dev/agent-scenario-workflows.md`。  
> **栈**：纯前端 SPA · **Skill 索引**：[`project-skills-guide.md`](./project-skills-guide.md) · **权威**：[`AGENTS.md`](../../AGENTS.md) → `00-project-core.mdc` → preflight

规则（`.cursor/rules/*.mdc`）始终生效；Skill 需 `@名` 触发。

---

## 0. 改代码共通底座

### 0.1 冲突裁决（高 → 低）

`docs/preflight/goalflow.md` → `00-project-core.mdc` → `10-frontend.mdc`（命中 UI 时）→ `AGENTS.md` / `openmemory.md` → on-demand skills

### 0.2 始终遵守

| 规则 / 索引 | 作用 |
|------|------|
| `openmemory.mdc` | 改码前读本地 `openmemory.md`；结束后更新。不要尝试云端。本地索引只补决策、偏好、复盘 |
| `05-memory-and-codegraph.mdc` | 查符号、调用链、影响面：有 `.codegraph/` 用 Codegraph，没有索引才 Read / Grep。不要自己建索引 |
| `00-project-core.mdc` | 栈边界、验证命令、版本 bump、工厂/级联 |
| `10-frontend.mdc` | 设计系统、弹窗、移动端（改 UI 时） |

改业务代码时，读本地 `openmemory.md` 和 Codegraph 都要走，两边不互相代替。不要尝试 OpenMemory 云端。纯文档、skill 盘点、概念问答可以不查图。

### 0.3 改码三阶段

1. **前**：读本地 `openmemory.md`；用 `codegraph_explore` 查将改符号、调用链和影响面（无索引再 Read / Grep）。不要尝试 OpenMemory 云端  
2. **中**：新建/写函数/决策/报错前再读本地 Patterns；改动面扩大时再查一次 Codegraph  
3. **后**：跑验证；更新 `openmemory.md`；非 trivial 记 Patterns  

### 0.4 默认验证

```powershell
node --check assets/js/app.js
node scripts/checks/run.cjs
node scripts/tests/run.cjs
# 发版/大改：
node scripts/tests/run.cjs --with-checks
```

**命令执行限制：** 单条命令默认上限 120 秒（`GF_STEP_TIMEOUT_MS` 可调）；上面三个入口自带 `▶ [i/N] 名称` 进度与耗时，卡死会中断并写明「卡在哪 + 最后一行输出」。其它可能慢的命令用 `node scripts/dev/run-observed.cjs --timeout=120 -- <命令>`（心跳 + 超时定位 + `.tmp/run-observed/*.log`）；e2e / Story Pack 放后台跑并定时查输出。超时汇报见根目录 [`AGENTS.md`](../../AGENTS.md)「命令执行限制」。

### 0.5 提交前可选

- [`agent-test-guardrails.md`](./agent-test-guardrails.md)：**三件套** + 外置 qa-skills 边界 — `check-test-tampering.cjs`、`CODEOWNERS`、「return null 会红吗」；qa-skills 写用例须映射自动化（见 `project-skills-guide.md` §2.6）  
- `.cursor/hooks/RULES_CHECKLIST.md`（关键词：`前端检查` / `测试检查`）  
- `@goalflow-test-case-generator` 用例评审  
- 本机 `/review` 或 `@chinese-code-review`（若已装）  

---

## 1. 新功能

### 1.1 大功能（跨视图 / 新 meta 字段 / 多模块）

走 [`six-stage-workflow.md`](../preflight/six-stage-workflow.md)。

| 步骤 | 动作 |
|------|------|
| 边界 | 读 preflight；确认不做清单 |
| 规格 | what/why + 失败态 |
| 方案 | Codegraph 列出函数、调用链、存储键、测试层 |
| 实现 | `@goalflow-engineering`；改前再查影响面 |
| 用例 | `@goalflow-test-case-generator` → 人审后再写 unit/flow/verify |
| 验证 | `--with-checks` + bump `?v=` |

**示例**：「基础设置每周天数×每天小时，超支警告」

1. Preflight：本地 capacity 存 `meta.capacity`，无云端  
2. 方案：`dayCap`/`weekCap`/`warnIfOverCapacity`；今日条 + 设置弹窗  
3. 接线：doParse / 规划向导 / insertChildren  
4. 测试：unit 容量计算 + verify 结构 + 手动打开设置  

### 1.2 小功能（单函数、无 schema）

1. `@goalflow-engineering` + Codegraph 查同类实现与 caller  
2. 补一层测试  
3. bump `?v=` + `checks/run.cjs`  

---

## 2. 修 Bug

| 步骤 | 动作 |
|------|------|
| 1 | 复现（浏览器或写红测试） |
| 2 | 查 `openmemory.md` Patterns 是否已知坑 |
| 3 | Codegraph 查根因符号与全部 caller；无索引再 Grep。根因在一处修 |
| 4 | 最小 diff + 复现测试变绿 |
| 5 | 行为变更 → 重定向旧 verify 断言 |

**高频根因清单**（本仓）：原生 confirm 被吞；删除未级联；全局/单项目口径错配；`planDate` 与 `deadlineDate` 语义混用；渲染单点抛错中断整组；跨午夜 `TODAY` 未刷。

---

## 3. 测试

### 3.1 四层（真源 `docs/TESTING.md`）

| 层 | 何时 |
|----|------|
| verify | 结构/关键调用点防误删 |
| smoke | 版本修复场景实跑 |
| unit | 纯函数（require app.js） |
| flow | 跨函数用户旅程 |

### 3.2 用例设计门

1. `@goalflow-test-case-generator` 出表（**需求依据 / 待确认** / 可观察预期）  
2. 人审  
3. 再改 `TEST-CASES.md` 与自动化套件  

### 3.3 手工 / 浏览器

- 渲染层、真实 LLM、Notification 权限：手工 + smoke 兜底  
- UI 旅程：人审后 `@goalflow-ui-explore` 用 Playwright CLI 探路 → brief → Story / 可选 E2E；短摸底才用 MCP  
- 回归只跑 Story Pack 与既有脚本，不调模型重探  
- 可选本机 `/qa`；勿另建平行驾驶舱  

### 3.4 发版 QA 流水线（自 wechat_fitness 迁移）

| 步骤 | 动作 |
|------|------|
| 1 | `@goalflow-test-case-generator` → 人审 `TEST-CASES.md` |
| 2 | `node scripts/tests/run.cjs --with-checks`（日常 PR） |
| 3 | 大改 / 发版：`.\scripts\goalflow-qa-run.ps1`（可选 `-E2e`） |
| 4 | 读 `artifacts/goalflow-qa/<runId>/qa-report.md`，补 H 手测 |

真源：[`qa-pipeline.md`](./qa-pipeline.md)

---

## 4. UI / 视觉

1. 读 `docs/DESIGN-SYSTEM.md` + `10-frontend.mdc`  
2. 改渲染函数前用 Codegraph 查调用链；App 内改动走现有 token/`gf-`；`demos/` 可用 `@hallmark` / `@frontend-design` 做实验室  
3. **移动端排版 / 错位 / 孤行 / 溢出**：`@goalflow-mobile-layout` + `references/checklist.md`（约 360 与 900 自检）  

---

## 5. 闭环出口

| 出口 | 真源 |
|------|------|
| 范围可读 | preflight + 任务说明 |
| 用例可审 | `@goalflow-test-case-generator` |
| 实现可验 | `scripts/tests` + `scripts/checks` |
| 交付可签 | `?v=` 同步 + `--with-checks` 绿 |
| 知识可传 | `openmemory.md` 更新 |

**勿整包引入**第二套 Spec/测试平台索引；思想对齐即可（见 project-skills-guide §闭环）。
