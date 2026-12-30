# GoalFlow · 项目 Skill 用法指南

显式 GW 命令见 [八个入口与报告模板](../qa/gw/README.md)。Go 资料仅在可选 server 范围按需读取。

> 只收录**本仓会用到的** Skill / 规则；Flutter、Go、商店、Firebase 等栈外技能一律勿用。  
> 真源：本仓 `.cursor/skills/*/SKILL.md` · 摘要 [`AGENTS.md`](../../AGENTS.md) · 场景 [`agent-scenario-workflows.md`](./agent-scenario-workflows.md)

Skill **不会**自动全量加载。本仓桥接是 [`.cursor/rules/28-goalflow-skills-always.mdc`](../../.cursor/rules/28-goalflow-skills-always.mdc)（`alwaysApply: true`）：每轮只带路由和 `gf-` 硬约束摘要；动手改相关路径前 **必须 Read** 对应 `goalflow-*` 的 `SKILL.md` 或 `docs/DESIGN-SYSTEM.md`。`@` 可选，无 @ 时规则仍强制 Read。`speckit-*` 不在此规则内。

---

## 0. 文档权威（冲突时）

`docs/preflight/goalflow.md` → `00-project-core.mdc` → `AGENTS.md` / `openmemory.md` → **本指南** → 单个 Skill。

| 任务 | 先读 / 先用 |
|------|-------------|
| 改业务 / 存储 / 今日池 | `@goalflow-engineering` + `openmemory.md` + Codegraph 查符号 / 调用链 / 影响面 |
| 改 UI / CSS / 弹窗 | `10-frontend.mdc` + `docs/DESIGN-SYSTEM.md`，然后才是 `@modern-web-guidance`；改渲染函数同样先查 Codegraph |
| 无障碍 / 表单 / 性能 / 旧写法 | `@modern-web-guidance` 的 `search` / `retrieve` / `legacy-scan`；Baseline **Widely available** |
| 移动排版 / 错位 / 孤行 | `@goalflow-mobile-layout` + `mobile.css` |
| 测 / 补覆盖 | **本仓矩阵与自动化**：`docs/TESTING.md` + `@goalflow-test-case-generator` + Story Pack；UI 探路固化 `@goalflow-ui-explore`；**需求/Excel/XMind 用例稿**：本机 [qa-skills](https://github.com/zihuangning/qa-skills)（§2.7，勿整仓拷入 goalflow）；发版 `goalflow-qa-run.ps1`（见 `qa-pipeline.md`） |
| 大功能流程 | `docs/preflight/six-stage-workflow.md` |
| 勿误用 | Flutter / Go / Firebase / uni-app；第二套 QA 驾驶舱 |

---

## 1. 怎么触发

| 方式 | 示例 | 说明 |
|------|------|------|
| **@ 引用** | `@goalflow-engineering 修周预算口径` | Cursor 对话里最常用 |
| **斜杠** | `/review` `/qa` `/investigate` | 本机已装 **gstack** 时 |
| **自然语言** | 「按测试用例生成 skill 出表」 | Agent 应去读对应 `SKILL.md` |
| **规则** | （无需操作） | `28-goalflow-skills-always.mdc` 每轮注入摘要；命中后再 Read `SKILL.md` |

**习惯**：大改先 @ 本仓工程 / 测试 skill，再补本机通用 skill（调试、评审、gstack）。

---

## 2. 本仓专用 Skill（必会）

路径均在 `.cursor/skills/`。

### 2.1 `@goalflow-engineering`

| 项 | 内容 |
|----|------|
| **何时** | 改 `assets/js/{gf-model,gf-ui,app}.js`、localStorage schema、今日执行、项目生命周期、容量/排期、删除级联 |
| **先读** | `AGENTS.md` → `openmemory.md` → `00-project-core.mdc`；（动 UI 再读 `10-frontend.mdc` + `DESIGN-SYSTEM.md`） |
| **硬约束** | `newNode` · `setNodeDeadline` · `purge*` · `confirmModal` · `buildModalHtml`/`openModalMask` · 六处 `?v=` 同号 bump |
| **验证** | `node --check` 三业务文件 → `checks/run.cjs` → `tests/run.cjs`（大改加 `--with-checks`） |
| **禁止** | 引入构建链/框架主路径；静默吞错；拆 `afterChange` 容错；密钥进仓/进记忆 |

**示例话术**

```text
@goalflow-engineering
今日池预算截断后溢出项要沉底显示，并补 unit + verify，bump ?v=
```

```text
@goalflow-engineering
删除项目时 purgeWorkflowRefs 漏清习惯 streak，先写红测再修
```

### 2.2 `@goalflow-mobile-layout`

| 项 | 内容 |
|----|------|
| **何时** | ≤900px 布局、修错位 / 横向溢出 / 尺寸失调 / 单独成行、peach 移动时间轴、工具条重构 |
| **真源** | `.cursor/skills/goalflow-mobile-layout/SKILL.md` + `references/checklist.md` |
| **硬门禁** | 独立手机态；`min-width:0`；勿 `overflow:hidden` 裁内容；触控约 40–44px；短标签勿尴尬折行；末项勿独占一行 |
| **验证** | 约 360 与 900 宽自检；改 CSS 后 bump 六处 `?v=` |
| **勿用** | 勿把 `@mobile-app-design-standards` 原生套路直接套网页 |

**示例话术**

```text
@goalflow-mobile-layout
今日工具条 360px 末按钮单独成行，按 checklist 重构
```

### 2.3 `@goalflow-test-case-generator`

| 项 | 内容 |
|----|------|
| **何时** | 「生成测试用例」「补矩阵」「用例评审」；新功能规格已定、自动化落地之前 |
| **产出** | 可评审表格：正常 / 异常 / 边界 / **数据安全**；每条含**需求依据** + **明确\|待确认** |
| **编号** | `GF-{模块}-{NORMAL\|ERROR\|BOUND\|DATA}-{序号}` |
| **与四层关系** | 表内 `automation: unit\|flow\|smoke\|verify\|story\|e2e\|manual-only`；**人审通过前禁止**直接改套件 |
| **参考** | `references/test-case-template.md` · `goalflow-domain-rules.md` · `scoring-checklist.md` |

### 2.3b `@goalflow-ui-explore`

| 项 | 内容 |
|----|------|
| **何时** | 人审用例之后探本仓页面；Story / spec 因定位漂移失败；要把探索结论固化 |
| **默认驱动** | Playwright CLI。短摸底才用 MCP。同一会话不混用 |
| **前置** | `serve-once` · `?nocache=<当前?v=>` · boot 与 Story 一致 |
| **产出** | `scripts/qa/explore-briefs/` + 快照/截图；值得回归的再 `scaffold-story.cjs` |
| **回归** | Story Pack / 既有脚本，0 Token。失败走 heal，不让模型每次重探 |

**与 qa-skills 分工**（本机可选；`prd-to-xmind-testcases` 已于 2026-12-22 从中央库删除）

| Skill | 产出 |
|-------|------|
| `doc-requirements-extractor` | PRD/Excel/PDF → 结构化需求条目 |
| `goalflow-test-case-generator` | 可评审 **表格** → 再落 TEST-CASES / scripts |
| `goalflow-ui-explore` | 人审后 CLI 探路 → brief → Story |

**示例话术**

```text
@goalflow-test-case-generator
仪式历史整页（#view-history）生成评审用例，含 DATA 类跨天串桶与空态
```

```text
@goalflow-test-case-generator
对齐 docs/TEST-CASES.md：周预算全局口径，只补缺的 BOUND/DATA
```

### 2.4 发版 QA 流水线（脚本，非 Skill）

对标 wechat_fitness `flutter-qa-run` + 矩阵对账，**不**引入 Flutter/Go apitest。

```powershell
.\scripts\goalflow-qa-run.ps1        # 语法 + tests --with-checks + qa-report.md
.\scripts\goalflow-qa-run.ps1 -E2e  # 再加 GF_E2E Playwright
```

产物：`artifacts/goalflow-qa/<runId>/`（已 gitignore）。说明见 [`qa-pipeline.md`](./qa-pipeline.md)。

### 2.5 外部 QA Skill（已装入本仓 `.agents/skills`）

通过 `npx skills add … -y` 安装；真源在 `.agents/skills/`，Cursor 经 `.cursor/skills/` 发现（含下方别名目录）。

| @ 名 | 来源 | 何时用 | 与 GoalFlow 边界 |
|------|------|--------|------------------|
| `@qa-architect-requirement-specialist` | [autotest-skills](https://github.com/ruhedanghaoyigexuesheng/autotest-skills/tree/master/qa-architect-requirement-specialist) | PRD/截图需求解构、状态机、风险、**开发用测试点 Checklist** | 人审后再改 `scripts/`；不替代 Story Pack |
| `@lemon-checkpoints` | [lemon_skills](https://github.com/summerliu90/lemon_skills/tree/main/lemon_checkpoints) | 需求/原型 → 风险排序测试点、Excel 五表 | 通用测试分析，非 `gf-` 业务专用矩阵 |

> 2026-12-22 库瘦身：同名别名 `qa-requirement-specialist` / `lemon-checklists` 已删，只留上面两个主名。

安装/恢复：

```powershell
cd E:\selfwork\goalflow
npx skills add ruhedanghaoyigexuesheng/autotest-skills@qa-architect-requirement-specialist -y
npx skills add summerliu90/lemon_skills@lemon-checkpoints -y
powershell -File scripts/dev/link-cursor-ui-skills.ps1
```

### 2.6 100x engineer skill（已装入本仓）

来源：[DeadInternetStudios/100x-engineer-skill](https://github.com/DeadInternetStudios/100x-engineer-skill)（v0.1.9）。计划→实现→自测→二模型评审的长跑流水线；CLI `100x` + 多模式 skill。

| 调用 | 用途 |
|------|------|
| `/100x-setup` | 首次：选计划档位与评审模型 |
| `/100x` · `@100x` | 正常构建（含 polish / review） |
| `/100x-mockup` | ~15 分钟快看（无独立评审，标 UNREVIEWED） |
| `/100x-overnight` · `/100x-continue` · `/100x-status` · `/100x-report` | 过夜 / 续跑 / 状态 / 报告 |

路径：`.agents/skills/100x*`（+ `unslop-text`）· `.cursor/skills/` junction。运行态 `.100x/` 已 gitignore。

```powershell
.\scripts\dev\install-100x-skill.ps1          # CLI + 本仓副本 + Cursor junction（可装 Playwright）
.\scripts\dev\install-100x-skill.ps1 -SkipBrowsers
```

**边界**：不替代 `@goalflow-engineering`；主 SPA 仍走 `gf-` / `confirmModal` / `?v=` / 四层测试；勿借 100x 引入 React/打包主路径。

### 2.7 外部 qa-skills（本机克隆，不进驻 goalflow 仓）

真源：[zihuangning/qa-skills](https://github.com/zihuangning/qa-skills)（Python + Playwright，**不进** `node scripts/tests/run.cjs` 门禁）。

| 路由 | 用谁 | 产出 |
|------|------|------|
| PRD/Excel/PDF → 结构化需求 | `@doc-requirements-extractor` | 需求条目、依赖 |
| **GoalFlow 可评审矩阵 + 四层映射** | `@goalflow-test-case-generator` | `GF-*-*` 表 → `TEST-CASES` / unit\|flow\|verify |
| **人审后 UI 探路与固化** | `@goalflow-ui-explore` | brief + Story JSON；回归跑 Story Pack |
| 外站或非 Story 的 Playwright 草稿 | `@webapp-testing` | `with_server.py` + 自写 `test.py` |
| **本 SPA 发版 UI 旅程** | Story Pack | `goalflow-story-pack-run.ps1`（见 `ui-automation-workflow.md`） |

> 2026-12-22：`testcase-planner` / `testcase-generator` 已从中央库删除（`link-qa-skills.ps1` 名单同步），需求→用例改走 `doc-requirements-extractor` + `@goalflow-test-case-generator`。

**硬边界（与 [`agent-test-guardrails.md`](./agent-test-guardrails.md) 并列）：**

- 用 qa-skills **写出用例 ≠ 完成测试**；人审后须映射到 **unit / flow / smoke / verify / Story probe**，且 Agent PR 跑 `node scripts/checks/check-test-tampering.cjs`。
- `validate.py` 只验 **Markdown 格式与重复**，**不会**生成 `flow-*.cjs` 或 Story JSON。

**安装（junction 两个目录到 Cursor 发现目录 `~/.cursor/skills`；库真源 `E:\selfwork\skills-library\skills`）：**

```powershell
powershell -File scripts/dev/link-qa-skills.ps1
# 或指定已有克隆：-QaSkillsRoot D:\src\qa-skills
```

可选只读参考：qa-skills 克隆仓内 `testcase-generator/references/format-standard.md`（只引文档，不再安装该 skill）。

**衔接到本仓自动化（人工评审后）：**

1. qa-skills 产出 `test-case/*.md` → 人审（引导错误/占位符/模糊预期）  
2. 对照 `@goalflow-test-case-generator` 转成 `GF-*-*` 行，写入或对齐 `docs/TEST-CASES.md`  
3. UI 旅程先 `@goalflow-ui-explore` 探路并写 brief，再 `node scripts/qa/scaffold-story.cjs`；逻辑层新建 `scripts/tests/unit/unit-v*.cjs` / `flow-*.cjs`、必要时 `verify-v*.cjs`
4. 验证：`node scripts/tests/run.cjs --with-checks`；UI 旅程加 Story Pack suite。回归不调模型

Python 依赖见 qa-skills `README.md`（`pandas`、`openpyxl`、`playwright` 等）；与 GoalFlow「零 npm 逻辑测试」**分开维护**。

---

## 3. 始终生效的规则（不是 Skill，但算「必用」）

| 规则 | 路径 | 作用 |
|------|------|------|
| OpenMemory | `.cursor/rules/openmemory.mdc` | 改码三阶段：读本地 `openmemory.md` → 做中再读 → 写回。不要尝试云端。补决策和复盘，不代替读代码 |
| Codegraph | `.cursor/rules/05-memory-and-codegraph.mdc` | 查符号、调用链、影响面。本仓已有 `.codegraph/` 时用 `codegraph_explore`；没有索引才 Read / Grep。不要自己建索引 |
| 项目核心 | `.cursor/rules/00-project-core.mdc` | 栈边界、验证、工厂/级联、六处 `?v=` |
| 前端 | `.cursor/rules/10-frontend.mdc` | 改 HTML/CSS/渲染时；`gf-`、弹窗、移动端 |

编程对话默认顺序：规则判定域 → 命中则 Read skill → 读本地 `openmemory.md` → Codegraph 查将改代码 → 最小 diff → 测试。

自检清单：`.cursor/hooks/RULES_CHECKLIST.md`（对话里说「前端检查」「测试检查」）。

---

## 4. 本机可选 · 强烈推荐（与栈兼容）

技能本体在 SkillManager 库 `E:\selfwork\skills-library\skills`。本机只保留 Cursor 与 Qoder：Cursor 读 `~/.cursor/skills`，Qoder 读 `~/.qoder/skills`。这些目录里应是指向库的 junction，由 SkillManager 部署。**未部署则跳过**，勿为此再装一套平行流程。

### 4.1 工程节奏

| Skill | 何时用 | 本仓注意 |
|-------|--------|----------|
| `@systematic-debugging` | 难复现 Bug、怀疑根因多处 | 修完仍要落本仓 unit/smoke；先红测再修 |
| `@test-driven-development` / `@verification-before-completion` | 宣称完成前 | 以 `tests/run.cjs --with-checks` 为准，勿只目测 |
| `@brainstorming` / `@writing-plans` | 大功能开干前 | 方案要对齐 preflight「不做清单」 |
| `@executing-plans` / `@subagent-driven-development` | 多步骤落地 | 子任务仍走 `@goalflow-engineering` 硬约束 |
| `@dispatching-parallel-agents` | 可并行独立调查 | 同仓改文件前 Grep/Read，版本取高勿回滚 |

### 4.2 评审与文档

| Skill | 何时用 | 本仓注意 |
|-------|--------|----------|
| `@chinese-code-review` | 中文可读的代码评审 | 对照 `00-project-core`，别推 React/打包器 |
| `@chinese-commit-conventions` / `@chinese-git-workflow` | 写 commit / 分支 | 仅用户明确要求才 commit |
| `@chinese-documentation` | 写/改中文 MD | 中英数字空格；本仓 docs UTF-8 无 BOM |
| `@receiving-code-review` / `@requesting-code-review` | 收/发评审意见 | 行为变更要改 verify 断言，勿硬保旧期望 |
| `@ai-quality-governance` | 大 diff 影响面、测试分层 | 自动化真源仍是本仓 node scripts |

### 4.3 UI / 产品（慎用边界）

| Skill | 何时用 | 本仓注意 |
|-------|--------|----------|
| **`@huashu-design`** | 高保真原型 / PPT / 动画 / 信息图 / 小红书 / App Store 图 / 小程序稿 | **先三方向再深化**；详 [`huashu-design-skill.md`](./huashu-design-skill.md)。**勿**用它重写主 SPA `gf-` 壳 |
| `@frontend-design` / `@hallmark` | **仅** `demos/`、营销/实验 HTML | App 壳必须映射到现有 `gf-` token，勿另起一套视觉系统 |
| `@bmad-ux` / `@improve-ui` | 信息架构、交互降噪评审 | 真源仍是 `PRODUCT-FLOW` + 多视图；勿改成账号云同步产品 |
| `@baseline-ui` | 核对控件基线 | 以 `DESIGN-SYSTEM.md` 为准 |
| 用户规则「前端设计」 | 落地页/品牌页 | **例外**：已有设计系统时保持 Linear 工作台气质 |
| `@create-design-md` | 从零抽设计文档 | 已有 `DESIGN-SYSTEM.md` 时优先增量，勿平行第二份 |

#### 开源 UI 生成 Skills（已装入本仓 · 2026-12）

**完整「用法 × 使用范围 × 禁止」**见 [`ui-open-skills.md`](./ui-open-skills.md)（逐 skill 表 + 场景速查）。摘要：

| 用途 | 优先 @ |
|------|--------|
| 素材库 / 风格检索 | `@ui-ux-pro-max` |
| 多方案迭代 | `@oil-ui` |
| 反模板品牌站 | `@design-taste-frontend` |
| 审美质检 / 打磨 | `@craft` `@critique` `@harden` 或 `@better-interface` |
| 设计词汇 / 规范 | `@impeccable` · `@premium-frontend-director` |
| 场景路由 | `@ui-skills-root`（再 `npx ui-skills get`） |
| 产品 UI 审计 | `@webapp-ui-skill` `@ux-audit-skill` |

**一律勿**用它们替换主 App `gf-` / peach token。Open Design（文章 #10）体量大，**未**装进仓库。

### 4.4 测试辅助（可选）

| Skill | 何时用 | 本仓注意 |
|-------|--------|----------|
| gstack `/qa` `/qa-only` | 浏览器狗粮、截图取证 | 打开 `index.html` 或本地静态服；**不替代** unit/verify |
| gstack `/browse` | 网页调研、竞品页 | 调研结论可进 `docs/research/`，实现仍走工程 skill |
| `@lemon-checkpoints` | PRD → 风险排序测试点清单 | 产出 Excel/Markdown，人工审后落 TEST-CASES |

---

## 5. gstack（本机全局）

库路径 `E:\selfwork\skills-library\skills\gstack`。Cursor / Qoder 发现目录只挂顶层视图 `E:\selfwork\skills-library\discover\gstack`，避免 293 份嵌套 `SKILL.md` 被递归扫进上下文。`/qa`、`/browse` 等阶段命令仍按库内路径读取：`E:/selfwork/skills-library/skills/gstack/<command>/SKILL.md`。SkillManager 重新 deploy 后跑 `scripts/dev/prune-skill-discovery.ps1 -Apply`。网页浏览优先 `/browse`。

| 阶段 | 命令 | 本仓怎么接 |
|------|------|------------|
| Think | `/office-hours` `/plan-ceo-review` `/plan-eng-review` `/plan-design-review` | 结论要对齐 preflight 边界 |
| Build | `/autoplan` `/investigate` | 实现阶段切回 `@goalflow-engineering` |
| Review | `/review` `/cso` `/design-review` | 设计评审勿推框架化改造 |
| Test | `/qa` `/qa-only` | 手工/视觉；脚本绿才算交付 |
| Ship | `/ship` `/retro` | Ship 前 bump 六处 `?v=`；Retro 更新 `openmemory.md` |

脚本级验证**永远以本仓为准**：

```powershell
node --check assets/js/gf-model.js
node --check assets/js/gf-ui.js
node --check assets/js/app.js
node scripts/checks/run.cjs
node scripts/tests/run.cjs --with-checks
```

---

## 6. 场景 → Skill 速查

| 场景 | 推荐组合 |
|------|----------|
| 新功能（跨视图 / 新 meta） | preflight → `@writing-plans` → `@goalflow-test-case-generator` → `@goalflow-engineering` → `--with-checks` |
| 小功能 / 文案 CSS | `@goalflow-engineering`（或仅 frontend 规则）+ bump `?v=` + 相关 verify |
| Bug | `@systematic-debugging` + 红测 + `@goalflow-engineering` |
| 补测试矩阵 | 外置 qa-skills 出稿（可选）→ `@goalflow-test-case-generator` 对齐矩阵 → 人审 → UI 走 `@goalflow-ui-explore` 再改 `TEST-CASES` / unit\|flow\|verify / Story |
| Agent PR 合入前 | `check-test-tampering.cjs` + 三件套（`agent-test-guardrails.md`） |
| 长跑工程流水线（计划→实现→自测→二模型评审） | `/100x` 或 `@100x`（先 `/100x-setup`）；安装 `scripts/dev/install-100x-skill.ps1`；**主 SPA 仍须** `@goalflow-engineering` / `gf-` 边界 |
| demos / 对外原型 / PPT / 信息图 | `@huashu-design`（优先）或 `@design-taste-frontend` / `@oil-ui` / `@ui-ux-pro-max`；**勿**直接改主 App 视觉语言 |
| demo 丑、要质检打磨 | `@craft` `@critique` `@better-interface`；主 App 落地仍映射 `gf-` |
| 移动错位 / 孤行 / 溢出 / 尺寸失调 | `@goalflow-mobile-layout`（可并用 engineering） |
| 发版前 | `--with-checks` + `/qa`（可选）+ 更新 `openmemory.md` / PRODUCT-FLOW 版本行 |
| 竞品调研 | `/browse` 或 Exa；结论写 `docs/research/`，落地仍走工程 skill |

详细步骤见 [`agent-scenario-workflows.md`](./agent-scenario-workflows.md)。

---

## 7. 闭环出口

| 出口 | 做什么 |
|------|--------|
| 范围可读 | Preflight / 任务能答「改哪、不改哪」 |
| 用例可审 | 用例表「明确」与「待确认」分开 |
| 实现可验 | `tests` + `checks` 绿 |
| 交付可签 | 六处 `?v=` 同号 |
| 知识可传 | 更新 `openmemory.md`（及必要时 TEST-CASES / PRODUCT-FLOW） |

### 外部方法论 vs 本仓

| 外部叙事 | 结论 |
|----------|------|
| vibe-coding「功法」整包索引 | **勿再装**；用本指南 + AGENTS |
| 统一测试驾驶舱 Web | **不部署**；用 `scripts/` + TEST-CASES |
| 知行 Flutter / Go / 商店 skills | **勿用**于本仓实现路径 |
| 默认账号 / 云同步 / 服务端权威状态 | **禁止**做成主流程 |

---

## 8. 维护

| 项 | 路径 |
|----|------|
| 本指南 | `docs/dev/project-skills-guide.md` |
| 本机 skill 全量中文清单（含家族与嵌套） | [`skills-catalog.md`](./skills-catalog.md) |
| Agent 入口 | `AGENTS.md` |
| 场景流程 | `docs/dev/agent-scenario-workflows.md` |
| 本仓 Skill | `.cursor/skills/goalflow-*` · 开源 UI 套件见 [`ui-open-skills.md`](./ui-open-skills.md)（`.agents/skills` + `skills-lock.json`） |

**更新原则**

1. 新增本仓会用的 skill → 在 §2 或 §4 补一行，并视需要改 AGENTS「Skill 桥接」表。  
2. 新增后同步改 §8.1 白名单与 `scripts/dev/trim-skills.ps1` 的 `$KEEP_PROJECT`，否则下一次瘦身会把它移走。  
3. 只写**用法与边界**，不复制整份 `SKILL.md`。  
4. 栈外 skill 只出现在「勿用」表，不展开步骤。

### 8.1 本仓 skill 白名单（唯一可执行口径）

本仓的 skill 白名单**写在脚本里**，不靠各 IDE 目录里的副本：

| 项 | 位置 |
|----|------|
| 白名单 + 瘦身脚本 | [`scripts/dev/trim-skills.ps1`](../../scripts/dev/trim-skills.ps1)：`$KEEP_PROJECT`（本仓项目 skill）。全局 Agent 目录改由 SkillManager 部署，脚本不再裁 `~/.cursor` / `~/.qoder` 等家目录 |
| 运行 | `powershell -NoProfile -File scripts/dev/trim-skills.ps1` 预演；加 `-Apply` 执行 |
| 发现层残留 | `scripts/dev/prune-skill-discovery.ps1`：清失效 junction、gstack 只留顶层、移出 Trae/Kiro |
| 回滚 | 隔离区 `E:\selfwork\_skill-quarantine\<stamp>\`、`%USERPROFILE%\skills-quarantine\<stamp>\`，按 `manifest-*.txt` 移回 |

**目录职责**（改之前先看清，别再往仓里塞副本）

| 目录 | 定位 | 入库 |
|------|------|------|
| `E:\selfwork\skills-library\skills` | **SkillManager 中央库**（技能本体） | 否（库在仓外） |
| `.agents/skills` | **本仓真源视图**（指向中央库的 junction） | 否（`.gitignore`） |
| `.cursor/skills` | Cursor 项目发现目录；白名单 junction + SkillManager 可再部署库 skill | 否（`.gitignore`） |
| `.qoder/skills` | Qoder 项目发现目录，内容与 Cursor 项目白名单对齐 | 否（`.gitignore`） |
| `.claude` / `.qwen` / `.windsurf` / `.zcode` / `.grok` / `.codex` 下的 `skills/` | 不再使用的 IDE 镜像，保持空目录即可 | 否（`.gitignore`） |
| `~/.cursor` · `~/.qoder` 的 `skills/` | 本机仅保留的 Agent 发现目录，由 SkillManager 部署 junction 到中央库 | — |

**与 SkillManager / Skillshare 的关系**：中央库是 `E:\selfwork\skills-library`。旧路径 `~/.skills-manager/skills` 与 `%APPDATA%\skillshare\skills` 已不再作为真源。本仓**不注册** `skillshare project`。全局装卸走 `skills-manager-cli` 的 deploy / undeploy，目标只给 `cursor` 与 `qoder`。项目级裁剪只改 `trim-skills.ps1`；Cursor / Qoder 保留视图不要移动已指向中央库的 junction，停用 IDE 镜像里的 junction 用 `Move-Item` 移出。

**安全红线**：不要在 Windows 上对目录软链/junction 执行 `Remove-Item -Recurse`——递归会跟随进目标删真身。删链接只用 `Move-Item` 改名到隔离区。

---

## 9. 一页速记（可贴进对话）

```text
改代码 → @goalflow-engineering + 读 openmemory + Codegraph 查符号/调用链/影响面
移动布局 → @goalflow-mobile-layout + checklist（360/900）
出用例 → PRD/Excel 可走本机 qa-skills；本仓矩阵用 @goalflow-test-case-generator（人审后再写自动化）
UI 探路 → @goalflow-ui-explore（CLI snapshot → brief → Story；回归跑脚本）
Agent PR → check-test-tampering.cjs；qa-skills 写用例 ≠ 测试完成
难 Bug → @systematic-debugging，先红测
demos / 宣传物料 → @huashu-design 或 docs/dev/ui-open-skills.md；App 内用 gf-
浏览器狗粮 → /qa（不替代 node tests）
完成标准 → tests --with-checks 绿 + 六处 ?v= + 更新 openmemory.md
```
