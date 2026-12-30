# 本机 Skill 全量中文清单（含家族与嵌套关系）

> **定位**：本文件是「本机所有 skill 分别干什么」的查表手册，不写实现细节。
> **本仓落地口径**（必用 / 可选 / 勿用 / 闭环出口）仍以 [`project-skills-guide.md`](./project-skills-guide.md) 为准；本文件只补「中文用途 + 嵌套关系」。
>
> **数据来源**：`skills-manager-cli --json skills list`（SkillManager 库，`E:\selfwork\skills-library\skills`）
> **当前库规模**：顶层约 436 条 / 24 个 preset（Default + `00`–`23`）。2026-12-22 库瘦身后底稿仍按 435 写；2026-12-23 发现层再收敛：失效 junction 已隔离，gstack 只向 Cursor/Qoder 暴露顶层，Trae/Kiro 不再部署。下面分组表仍是此前清单的查表底稿，增删后按 §15 重跑补行。
> **2026-12-22 已从库删除（64 条，条目仍在下文作历史参考）**：`tdd-2` `diagnosing-bugs` `diagnose` `ux-audit` `lemon-checklists` `qa-requirement-specialist` `prd-to-xmind-testcases` `testcase-generator` `testcase-planner` `zhixing-test-case-generator` `browse` `careful` `continuous-learning` `find-skills-2` `ui-skills` `caveman-help` `ponytail-help` `visual-pr` `graphify-windows` `ubiquitous-language` `typeset` `colorize` `animate` `accessibility` `unhappy` `slides` `frontend-slides` `grill-me` `grill-with-docs` `loop-me` `writing-guide` `writing-beats` `writing-fragments` `writing-shape` `brand-voice` `technical-visual-companion` `continuous-agent-loop` `orchestration` `team-builder` `claude-devfleet` `skillshare` `skill-stocktake` `writing-skills` `dart-flutter-patterns` `flutter-use-column-row-first` `investor-panel` `stock-analysis` `investing-method-most-important-thing` `investing-method-poor-charlie` `short-term-buy-daily` `yang-yongxing-qingluan` `xunlongjue-doc` `product-strategy-review` `product-vision-review` `security-scan` `security-bounty-hunter`，以及未归组重名副本 `caveman`×2 `open-gstack-browser`×2 `quartz-style-stock-pick`×2 `serenity-skill`×2。需要回滚可从 `E:\selfwork\skills-library` 的 git 历史找。
> **另有来源**：旧 Skillshare 源 `%APPDATA%\skillshare\skills` 已不在；其中多数名字已进入中央库（见 §13.1）。本仓 `.cursor/skills` / `.agents/skills` 仍保留项目自有 skill（见 §13.2）。
>
> **维护**：库有增删后重跑 `skills-manager-cli --json skills list`，按同样分组补行；不要在条目里写行号或版本号。

---

## 0. 怎么读这份表

| 记号 | 含义 |
|------|------|
| **加粗名** | skill 的目录名 / `@` 或 `/` 调用名 |
| `↳` | **嵌套关系**：指向它所属的父 skill 或家族（父一般负责路由/总控，子负责单一模式） |
| `→` | **衔接关系**：典型上下游（谁的产出喂给谁） |
| `⌁` | 同名或用例相近，容易混用，需按边界二选一 |
| 「勿用」 | 与 GoalFlow 栈边界冲突（Flutter/Go/React 主路径/账号云同步等） |

**三层嵌套规律**（判断一个名字属于谁，先看这条）：

1. **总控 → 专家/方法 → 单点模式**：如 `investing-advisory-board → investing-advisor-*`、`100x → 100x-*`。
2. **评审器 → 分维度检查器**：如 `better-interface → better-{layout,typography,colors,motion,ui,writing,accessibility}`、`ui-craft → ui-craft-{minimal,editorial,dense-dashboard}`。
3. **流程节点串联**：`brief → shape → tokens → craft → polish → finalize`、`brainstorming → writing-plans → executing-plans → finishing-a-development-branch`、`doc-requirements-extractor → testcase-planner → testcase-generator →（本仓）goalflow-test-case-generator → goalflow-ui-explore`。

---

## 1. 家族与嵌套关系总览

| 家族 | 父 / 总控 | 成员（子） | 说明 |
|------|-----------|------------|------|
| **100x 原型长跑** | `100x` | `100x-setup` `100x-mockup` `100x-overnight` `100x-continue` `100x-status` `100x-report` `100x-judge` `100x-grind` `100x-solo` `100x-adhd` `100x-bakeoff` `100x-wrapup` | 父跑完整流水线，子各自只承担一个阶段/节奏 |
| **caveman 压缩表达** | `caveman` | `caveman-compress` `caveman-help` `caveman-review` | 父改对话风格，子分别管「压记忆文件 / 速查卡 / 评审意见」 |
| **ponytail 反过度设计** | `ponytail` | `ponytail-audit` `ponytail-debt` `ponytail-gain` `ponytail-help` `ponytail-review` | 父约束实现，子管「全仓审计 / 技术债台账 / 收益记分板 / 速查 / 只审过度设计」 |
| **understand 代码图谱** | `understand` | `understand-chat` `understand-dashboard` `understand-diff` `understand-domain` `understand-explain` `understand-knowledge` `understand-onboard` | 父产图谱，子基于图谱问答/看板/看 diff/看领域/讲文件/读 wiki/写 onboarding |
| **ui-craft 设计系统** | `start`（入口） | `brief` `shape` `tokens` `craft` `critique` `polish` `finalize` `distill` `harden` `unhappy` `animate` `adapt` `typeset` `colorize` `quieter` `bolder` `delight` `extract` `clarify` `remember` `sddesign` | 「读项目 → 写 brief → 骨架 → token → 建 → 挑刺 → 打磨 → 出厂」一条链；`sddesign` 是把整条链一次跑完 |
| **ui-craft 风格变体** | `ui-craft` | `ui-craft-minimal` `ui-craft-editorial` `ui-craft-dense-dashboard` | 同一套规则，锁定 CRAFT/MOTION/DENSITY 三档 |
| **better-* 分维度体检** | `better-interface` | `better-accessibility` `better-layout` `better-typography` `better-colors` `better-motion` `better-ui` `better-writing` `better-harness` | 父出「一份排名报告」，子各查一个维度；`better-harness` 查的是外层 Agent 壳不是 UI |
| **评审器族**（同层，按对象选） | — | `critique` `design-critic-skill` `heuristic` `audit` `design-review` `ux-audit-skill` `webapp-ui-skill` `improve-ui` `premium-frontend-director` `senior-ui-ux-orchestrator` | ⌁ 都做「查 UI」，区别在输出物（findings 表 / 打分卡 / 优先级表 / 重做建议 / 编排多 skill） |
| **方案压测族** | `grilling` | `grill-me` `grill-with-docs` `loop-me` `council` | 父=连环追问；子=纯问 / 问完落 ADR / 只问本仓工作流 / 多角色投票 |
| **计划与交付链** | `brainstorming` | `writing-plans` → `executing-plans` → `subagent-driven-development` → `finishing-a-development-branch`；旁路 `blueprint` `wayfinder` `to-spec` `to-tickets` `to-prd` `to-issues` `to-questionnaire` | 「想清楚 → 写计划 → 执行 → 并行分工 → 收尾」；`wayfinder` 用于超出单会话的超大块 |
| **评审与合并链** | `review` | `code-review` `caveman-review` `chinese-code-review` `requesting-code-review` → `receiving-code-review`；安全线 `cso` `security-review` `security-scan` `security-bounty-hunter` | 请求评审 → 收评审 → 按安全线复查；`code-review` 走双轴（规范/规格） |
| **调试族** | `diagnose` | `diagnosing-bugs` `systematic-debugging` `investigate` `agent-introspection-debugging` | ⌁ 都是调试：`diagnose` 有纪律循环，`systematic-debugging` 中文触发，`investigate` 偏根因四阶段，最后一个查的是 Agent 自身 |
| **TDD / 验证族** | `tdd` | `tdd-workflow` `test-driven-development` → `verification-before-completion` → `verification-loop` → `eval-harness` | 写测试的顺序约束 → 完成后必须有证据 → 循环验证 → 形式化评测 |
| **QA 文档链（本机 qa-skills）** | `doc-requirements-extractor` | `testcase-planner` → `testcase-generator`；旁路 `prd-to-xmind-testcases`；本仓落点 `goalflow-test-case-generator` → `goalflow-ui-explore` | 文档 → 需求条目 → ITEM/POINT → 用例与 Excel/XMind →（人审）→ `GF-*` 矩阵 → CLI 探路 → Story 回归 |
| **上下文与交接族** | `handoff` | `claude-handoff` `checkpoint` `strategic-compact` `headroom` `token-saviour` `token-budget-advisor` | 交接文档 / 换 agent 接手 / 存档续做 / 主动压缩 / 压缩喂料 / 选工具 / 选回答深度 |
| **护栏族** | `careful` | `guard`（= careful + freeze）`freeze` → `unfreeze` `git-guardrails-claude-code` `hookify-rules` | 危险命令告警 → 全量安全模式 → 目录锁 → 解锁 → git 钩子 → 自定义钩子规则 |
| **浏览器与 UI 取证族** | `browse` | `gstack` `open-gstack-browser` `setup-browser-cookies` `webapp-testing` `e2e-testing` `ui-demo` `benchmark` `canary` `qa` `qa-only` | 打开页面 → 点填截图 → 复用登录态 → 写 POM 用例 → 录 demo → 性能基线 → 上线观测 → 提 Bug |
| **gstack 阶段命令** | — | `office-hours` `plan-ceo-review` `plan-eng-review` `plan-design-review` `plan-devex-review` `autoplan` `cso` `design-review` `review` `qa` `qa-only` `browse` `ship` `retro` `land-and-deploy` `setup-deploy` | Think → Build → Review → Test → Ship |
| **技能自管理族** | `manage-skills` | `skillshare` `skill-checkup` `skill-stocktake` `find-skills` `write-a-skill` `writing-skills` `writing-great-skills` `writing-for-agents` `workspace-surface-audit` `configure-ecc` `agent-sort` `prompt-optimizer` | 装/停/同步 → 体检去冗 → 质量抽查 → 找新 skill → 写/校验/写文档/写 AGENTS → 盘点环境 → 批量装 → 按仓排序 → 把口语需求翻成该用哪些组件 |
| **投研顾问族** | `investing-advisory-board` | `investing-advisor-duanyongping` `investing-advisor-marks` `investing-advisor-munger` + `investing-method-intelligent-investor` `investing-method-most-important-thing` `investing-method-poor-charlie` | 总控按问题挑「专家视角」或「方法论」 |
| **A 股执行族** | — | `a-stock-data` `a-share-serious-abnormal-rules` `deep-analysis` `holdings-analysis` `lhb-analyzer` `overnight-holding` `short-term-buy-daily` `short-term-stock-picker` `quartz-style-stock-pick` `serenity-skill` `stable-quality-hold` `stock-analysis` `trap-detector` `xunlongjue-doc` `yang-yongxing-qingluan` `cn-financial-scraper` `rodya-caijing-studio` `investor-panel` `investor-materials` `investor-outreach` | 取数 → 筛查 → 逐票深研 → 席位/资金 → 盘中决策 → 组合 → 内容产出 |
| **AI PM 顾问族** | `ai-pm-advisory-board` | `ai-pm-advisor-cagan` `ai-pm-advisor-karpathy` `ai-pm-advisor-liangning` + `ai-pm-method-ai-engineering` `ai-pm-method-prediction-machines` `ai-pm-method-yujun` | 同投研顾问族的结构，对象换成 AI 产品决策 |
| **内容生产族** | `content-engine` | `crosspost` `brand-voice` `article-writing` → `edit-article` `unslop-text` `chinese-documentation` `x-api` `connections-optimizer` | 立语气 → 写 → 改 → 去 AI 味 → 跨平台分发 → 发出去 → 复盘人脉 |
| **企业运营族**（栈外） | — | `carrier-relationship-management` `customs-trade-compliance` `energy-procurement` `inventory-demand-planning` `logistics-exception-management` `production-scheduling` `quality-nonconformance` `returns-reverse-logistics` `customer-billing-ops` `finance-billing-ops` `lead-intelligence` `social-graph-ranker` `email-ops` `messages-ops` `unified-notifications-ops` `google-workspace-ops` `hipaa-compliance` `healthcare-phi-compliance` | 与前端 SPA 无关，仅作本机储备 |

---

## 2. 原型 / 长跑流水线（16）

- **100x** — 一体化原型长跑：从 brief 到实现、评审、截图取证、交付报告；「值得留下的原型」就交给它。↳ 家族父节点，下面 12 个模式都可由它路由。
- **100x-adhd** — 短回合对话模式：每次最多 3 点 + 1 个问题就停，边问边把松想法收成 brief；在你说「开干」前不写代码。↳ 100x
- **100x-bakeoff** — 盲测对照：同一 brief 分别「用 100x / 不用 100x」各跑一次，给一段诚实结论 + 一个数字。只测 skill 不产原型。↳ 100x
- **100x-continue** — 续跑被中断的 100x：从该文件夹最后一次真实状态接着做，不重头来。↳ 100x
- **100x-grind** — 判到合格为止：judge 轮次可超出常规，直到新判官说「可发布且无阻断/重大问题」；仅用于有 judge 轮的 100x 项目。↳ 100x
- **100x-judge** — 二模型评审 + 分诊 + 修复，只挑毛病不加功能；「能不能发」问它。↳ 100x
- **100x-mockup** — 约 15 分钟快看：只保证关键瞬间能跑，不评审，产物标注 UNREVIEWED。↳ 100x
- **100x-overnight** — 过夜批量：设时间、挂看护，一个或每 brief 一个子进程，早上给排名报告。↳ 100x
- **100x-report** — 「昨晚建了什么」：排出已完成原型、说明被判官扣在哪、列出仍在跑的。↳ 100x
- **100x-setup** — 只问一句「哪个模型干哪份活」，把计划档位/执行模型/评审模型写进配置。↳ 100x
- **100x-solo** — 单模型单会话全跑，无子代理无第二模型；每步自己写自评，并在报告里声明「没别人看过」。↳ 100x
- **100x-status** — 六行状态：阶段 / 已完成 / 下一步 / 风险 / 等你拍板的那一件；只答 100x 项目，不答 git 状态。↳ 100x
- **100x-wrapup** — 截止前保命：从干净启动跑通主路径，未完成的干净隐藏或移除，附一页说明；不加新功能。↳ 100x
- **blueprint** — 把一句目标翻成「多会话、多 agent」的分步施工图（含阶段产物与验收）。→ 接 `writing-plans` / `to-tickets`
- **cook** — 对标参考图/参考视频的长循环迭代（3D 世界、代码影片、游戏、像素级 UI），跑数小时到数天，按数值门槛反复挑错。
- **prototype** — 一次性可跑原型，只回答「这个状态模型/交互对不对」，用完即弃。

---

## 3. UI / 视觉 / 设计（20）

- **baseline-ui** — 快速去 slop：统一间距、层级、字号、小布局问题，把「一眼 AI 生成」的界面拉回正常基线。⌁ 与 `polish` 区别：它是修明显错，`polish` 是加质感。
- **bmad-ux** — 方案期 UX 规划：项目有 UI 时产出体验契约、信息架构、渐进披露策略。
- **create-design-md** — 从已有仓库或线上站抽/更新 `DESIGN.md`（设计语言、token、组件规则）。
- **design-consultation** — 设计咨询：理解产品 → 调研同类 → 给一整套设计方向建议。
- **design-html** — 设计定稿：把已认可的方向落成生产级原生 HTML/CSS，不引框架。
- **design-review** — 设计师视角走查：视觉不一致、间距、层级、AI slop 痕迹，出问题清单。
- **design-shotgun** — 一次生成多个设计变体 → 开对比板 → 收结构化偏好 → 收敛方向。
- **fixing-accessibility** — 修 HTML 无障碍：ARIA、键盘可达、焦点管理、朗读标签。
- **fixing-metadata** — 修 HTML 元信息：标题、description、canonical、Open Graph 等。
- **fixing-motion-performance** — 修动画性能：布局抖动、合成层属性、滚动卡顿。
- **frontend-design** — 做「有辨识度」的生产级前端界面，偏品牌/展示面。
- **frontend-patterns** — 前端工程模式库（组件拆分、状态、性能、可访问性）；偏 React/Next 语境，本仓仅取思路。
- **huashu-design** — 花叔 Design：HTML 做高保真原型 / PPT / 动画 / 信息图 / 小红书与商店图；**任何新设计先出三个方向让你选**，选定才深化。勿用于改主 SPA 视觉语言。
- **improve-ui** — 按产品自己已有的设计证据审计现有界面，列出「已验证」的 UI 问题并给改法。
- **liquid-glass-design** — iOS 26 Liquid Glass 材质规范（模糊、反射、交互态），原生风格参考。
- **make-interfaces-feel-better** — 手感工程细节：圆角、光学对齐、阴影、字体平滑、数字等宽、错峰入场、悬停微交互。
- **Mobile App Design Standards** — iOS/Android 移动端 UI/UX 规范（触控区、平台惯例、无障碍）。↳ 本仓仅作触控/对比度参考，勿套原生套路。
- **seo** — SEO 审计与落地（技术 SEO、页内优化、结构化数据）。本仓纯本地 SPA，无 SEO 面。
- **ui-skills-root** — UI skills 场景路由：先用 `ui-skills get` 取最小必要上下文，再决定用哪个 UI skill。↳ UI 套件入口
- **zhixing-five-tab-ux** — 家庭关怀五 Tab UX 桥接：`@bmad-ux`（信息架构）+ `@mobile-app-design-standards`（触控/对比度）组合评审。栈外项目专用，本仓仅借鉴方法。

---

## 4. 测试 / 质量 / 评审（44 条 · 43 个名字）

- **ai-regression-testing** — AI 辅助开发的回归策略：沙箱态 API 测、无真实数据的断言写法。
- **autoplan** — 自动评审流水线：读盘上 CEO / 设计 / 工程 / DX 四份评审 skill 并依次跑完。↳ gstack Think
- **benchmark** — 用 browse 守护进程建性能基线，检测页面载入回归。
- **browse** — 快速无头浏览器：导航、交互、取文本与截图，做 QA 与竞品调研。↳ 浏览器族父节点
- **canary** — 上线后金丝雀观测：盯 console 报错、性能与关键路径回归。
- **caveman-review** — 极简评审意见：每条一行「位置 + 问题 + 改法」，去噪不去信息。↳ caveman
- **chinese-code-review** — 中文代码评审规范：专业严谨 + 国内团队沟通习惯。
- **code-review** — 双轴评审（是否守本仓规范 / 是否满足原始需求），两个子代理并行出结果后并列报告。
- **cso** — 首席安全官模式：密钥考古、依赖与基建面安全审计。↳ gstack Review
- **devex-review** — 用浏览器真跑一遍开发者体验（装、跑、报错、首屏），出卡点清单。
- **diagnose** — 纪律化诊断循环：复现 → 最小化 → 假设 → 埋点 → 修 → 回归测试。↳ 调试族父节点
- **diagnosing-bugs** — 同上但触发词更口语（「什么坏了/报错/很慢」），偏快速定位。
- **doc-requirements-extractor** — 从 Excel / 图片 / TXT / PDF / Word 抽需求：功能/非功能/业务规则/约束 + 依赖图 + 待确认清单。↳ QA 文档链起点
- **e2e-testing** — Playwright E2E 规范：Page Object Model、配置、CI 集成、失败取证。
- **eval-harness** — 形式化评测框架（EDD）：为会话定义 case、断言、通过率。
- **gstack** — gstack 自带的无头浏览器，与 `browse` 同一套能力（阶段命令的底座）。⌁ 与 `browse` 二选一即可
- **health** — 质量看板：把类型检查、lint、测试、死代码扫一遍汇总成一个视图。
- **investigate** — 四阶段根因调查（调查 → 分析 → 假设 → 验证），偏「为什么」而非「怎么绕」。
- **migrate-to-shoehorn** — 把测试里的 `as` 断言迁到 `@total-typescript/shoehorn`；TS 栈外。
- **open-gstack-browser**（重名 2 条）— 启动带侧边栏扩展的 GStack 浏览器窗口，人机一起看页面。
- **plan-ceo-review** — 创始人视角评计划：重问问题、找 10 分产品、挑战前提。↳ gstack Think
- **plan-design-review** — 设计视角评计划：逐维度打分并给改法。↳ gstack Think
- **plan-devex-review** — 开发者体验视角评计划：对照同类、找上手摩擦。↳ gstack Think
- **plan-eng-review** — 工程经理视角评计划：架构、数据流、图、估时、风险。↳ gstack Think
- **prd-to-xmind-testcases** — PRD/需求 → 可导入 XMind 的用例大纲（Markdown 树）。→ 接 `testcase-generator` 或本仓 `goalflow-test-case-generator`
- **qa** — 对话式提 Bug：你口述问题，它边探代码库边把问题写成可跟进条目。↳ gstack Test
- **qa-only** — 只测只报：系统走查站点并出结构化报告，不改代码。↳ gstack Test
- **receiving-code-review** — 收到评审意见后先技术校验再改，不盲从也不敷衍。↳ 评审链下游
- **requesting-code-review** — 完成任务/合并前发起评审，让工作成果被验证。→ 接 `receiving-code-review`
- **review** — 落地前 PR 评审：对照基线分支查 SQL 安全、LLM 信任边界、空/错分支等。↳ gstack Review
- **security-bounty-hunter** — 专找可提交赏金的远程可利用漏洞。
- **security-review** — 加鉴权、处理用户输入、碰密钥或建外链时触发的一般安全评审。
- **security-scan** — 扫 Agent 配置面（`.claude/` 等）的漏洞与错误配置。
- **setup-browser-cookies** — 把真实 Chromium 的 Cookie 导入无头会话，免重复登录。
- **systematic-debugging** — 系统化调试：任何 Bug/测试失败先查根因再提修法（中文触发）。
- **tdd** — 红-绿-重构的最小闭环约束。↳ TDD 族父节点
- **tdd-workflow** — 更强制的 TDD 工作流：写功能/修 Bug/重构都必须先测。
- **testcase-generator** — 业务流程导向用例生成：PRD/MD/TXT/Word → 用例 md + 校验 + Excel/XMind。↳ qa-skills 第 3 环
- **testcase-planner** — 用例规划：场景法/等价类/边界值把需求拆成 ITEM + POINT 树。↳ qa-skills 第 2 环
- **test-driven-development** — 写实现代码前先写的硬约束（中文版，最常用）。
- **verification-before-completion** — 宣称「做完/修好/测试过了」之前必须跑验证命令并贴输出；用证据代替断言。→ 本仓出口 = `tests/run.cjs --with-checks`
- **verification-loop** — 会话级综合验证系统：多轮验证直到稳定。
- **webapp-testing** — Playwright 工具箱：起服务、点页面、抓截图、读浏览器日志，验证本地 Web 应用。

---

## 5. 工程流程 / 协作 / 元技能（102 条 · 101 个名字）

### 5.1 计划与规格
- **brainstorming** — 任何创造性工作开工前：先探意图、需求、设计，再谈实现（禁止直接写码）。
- **writing-plans** — 有多步任务或规格时，动手前先写实现计划。
- **executing-plans** — 在独立会话里按书面计划执行，并设审查检查点。
- **implement** — 按 spec 或 ticket 集合落地实现。
- **office-hours** — YC Office Hours 两模式：创业版六个逼问揭穿「伪需求」；技术版定位真实卡点。↳ gstack Think
- **grilling** — 对计划/决策/想法连环追问，压力测试你的思考。↳ 压测族父节点
- **grill-me** — 纯追问：只问不产出。↳ grilling
- **grill-with-docs** — 追问的同时固化 ADR 与术语表。↳ grilling
- **loop-me** — 只围绕「本仓要建的工作流」追问 spec。↳ grilling
- **council** — 四声部评议：模糊决策/取舍/上不上 时多角色投票。
- **wayfinder** — 把超出单会话的大工程拆成决策 ticket 地图，逐个解决直到路线清晰。
- **to-prd** — 把当前对话沉淀成 PRD 并发布到 issue tracker。
- **to-spec** — 把当前对话直接合成 spec（不再访谈）。
- **to-issues** — 把计划/spec/PRD 切成可独立认领的纵向切片 issue。
- **to-tickets** — 切成 tracer-bullet ticket 并声明阻塞边（本地一文件一票或真实 tracker 原生依赖）。
- **to-questionnaire** — 自己答不了的决策 → 转成给别人填的问卷。
- **product-capability** — 把 PRD 意图/路线图诉求翻成「可实现的能力说明」（含范围与非目标）。

### 5.2 收尾与交付
- **finishing-a-development-branch** — 实现完成、测试通过后决定怎么集成：合并 / PR / 清理。
- **land-and-deploy** — 合 PR → 等 CI 与部署 → 验线上健康。
- **ship** — 发版动作：对齐基线分支、跑测试、查 diff、bump 版本、更新 CHANGELOG。↳ gstack Ship（本仓还需 bump 八处 `?v=`）
- **setup-deploy** — 配部署平台与参数，供 `land-and-deploy` 用。
- **wizard** — 生成交互式 bash 向导，把「只能人来做的步骤」（开账号、配 CI 密钥、走第三方后台）一步步带完。
- **chinese-commit-conventions** — 中文 Git 提交规范：commit message 写法与 changelog 自动化。
- **chinese-git-workflow** — 国内 Git 工作流：Gitee / Coding / 极狐 GitLab / CNB 的分支与协作习惯。
- **retro** — 周度工程复盘：提交史、工作节奏、质量指标。↳ gstack Ship
- **resolving-merge-conflicts** — 解决进行中的 merge/rebase 冲突。
- **using-git-worktrees** — 开隔离 worktree 做功能开发，含目录选择与安全校验。
- **triage** — issue/外部 PR 的状态机流转：分类 → 验证 → 追问 → 写 agent 可执行 brief。
- **jira-integration** — 取 Jira 单、读需求、改状态、回评论。
- **github-ops** — GitHub 仓库操作：issue 分诊、PR 管理、CI/CD 运维。
- **project-flow-ops** — 跨 GitHub 与 Linear 拉通执行流：分诊、关联、推进。
- **terminal-ops** — 证据优先的仓库执行流：跑命令、看结果、不乱猜。

### 5.3 上下文与交接
- **handoff** — 把当前对话压成交接文档，给另一个 agent 接手。↳ 交接族父节点
- **claude-handoff** — 直接把活交接给新起的后台 agent，它立刻开工。↳ handoff
- **checkpoint** — 存/取工作存档：git 状态、已做决策、剩余待办。↳ handoff
- **strategic-compact** — 在任务阶段切换点提示「该手工压缩上下文了」。
- **wait-what** — 「刚才那段没讲明白，重讲」：要求换说法重述。↳ 反噪
- **zoom-out** — 要求放大视野，给上层结构或全局定位。
- **using-superpowers** — 开局先确立「怎么找、怎么用 skill」，要求任何响应前先调 Skill 工具。
- **learn** — 管理项目学习沉淀：复查、搜索、裁剪、导出。
- **continuous-learning** — 从会话里自动抽可复用模式，存成 learned skill。
- **continuous-learning-v2** — 本能式学习：用钩子观察会话，生成原子「本能」并逐步升级。

### 5.4 护栏与安全
- **careful** — 危险命令告警（rm -rf、DROP TABLE、force-push 等）先拦一下。↳ 护栏族父节点
- **guard** — 全量安全模式 = `careful` + 目录锁。↳ = careful + freeze
- **freeze** — 本会话只许改指定目录，其余写操作直接拦。
- **unfreeze** — 解除 freeze 的目录边界。
- **git-guardrails-claude-code** — 用 Claude Code 钩子封禁危险 git 命令。
- **hookify-rules** — 自定义钩子规则：在写入/执行前拦或改行为。

### 5.5 极简与纪律
- **ponytail** — 强制「最懒但真能跑」的方案：最短、最少、能删就删。↳ 家族父节点
- **ponytail-audit** — 全仓过度设计审计（比 review 范围更大）。↳ ponytail
- **ponytail-debt** — 收集所有 `ponytail:` 注释成技术债台账。↳ ponytail
- **ponytail-gain** — 收益记分板：少了多少行、多少成本、快了多少。↳ ponytail
- **ponytail-help** — 所有 ponytail 模式一页速查。↳ ponytail
- **ponytail-review** — 只挑「过度设计」的评审：找能删的、重复造轮子的。↳ ponytail
- **ub-mode** — 精简原则编码：先让它能跑、再让它对、再让它快。
- **karpathy-claude-md** — Karpathy 四原则行为约束（Think / Simplicity / Surgical / Goal-Driven），可直接当 AGENTS 约束。
- **caveman** — 极压缩沟通（少 75% token 保精度）；「用 caveman」即生效。↳ 家族父节点（库内重名 2 条，保留一条即可）
- **caveman-compress** — 把记忆类文件（CLAUDE.md、todos、偏好）压成 caveman 格式。↳ caveman
- **caveman-help** — 所有 caveman 模式一页速查。↳ caveman

### 5.6 架构理解
- **codebase-design** — 深模块设计词汇：接口、缝隙、可测试性、AI 可导航性。→ 接 `improve-codebase-architecture`
- **domain-modeling** — 建/磨项目领域模型，写或改 `CONTEXT.md`、ADR。
- **ubiquitous-language** — 从对话抽 DDD 式术语表，标歧义并给规范词，落 `UBIQUITOUS_LANGUAGE.md`。
- **improve-codebase-architecture** — 扫仓找「可加深的模块」，出 HTML 报告后逐条追问。
- **understand** — 分析代码库出交互式知识图谱（架构、组件、关系）。↳ 家族父节点
- **understand-chat** — 基于知识图谱问答代码库问题。↳ understand
- **understand-dashboard** — 起交互看板可视化知识图谱。↳ understand
- **understand-diff** — 分析 diff / PR 变了什么、影响哪些组件、有什么风险。↳ understand
- **understand-domain** — 抽业务领域知识并出领域流程图（可独立轻量跑）。↳ understand
- **understand-explain** — 深挖某个文件/函数/模块。↳ understand
- **understand-knowledge** — 分析 Karpathy 式 LLM wiki 知识库并出图谱。↳ understand
- **understand-onboard** — 生成新人 onboarding 指南。↳ understand

### 5.7 并行与编排
- **dispatching-parallel-agents** — 有 2 个以上互不依赖的任务时并行派发。
- **subagent-driven-development** — 在同一会话内用子代理执行含独立任务的实现计划。
- **team-builder** — 交互式挑人组队并并行派发。
- **dmux-workflows** — 用 dmux（tmux 面板）做多 agent 编排。
- **orchestration** — 用 Orca worker agents 分流干活并回收结果（跨 worktree/分支/不同 agent）。
- **orca-cli** — 操作 Orca 的 worktree、终端、仓库、自动化与内嵌浏览器。
- **orca-computer-use** — 后台驱动本地窗口 GUI（不清空你的键鼠），点按输入截图。
- **pair-agent** — 把远程 AI agent 配到你的浏览器上（生成 setup key）。
- **workflow-runner** — 直接跑 agency-orchestrator 的 YAML 工作流，用当前会话的 LLM 当引擎。

### 5.8 技能自身管理
- **manage-skills** — skill 库总管家：装/更/删/部署/撤销部署、预设、标签、搜索、接管本地 skill。↳ 自管理族父节点
- **skill-stocktake** — skill 质量抽查：快扫改动过的、深扫全量。
- **find-skills** — 「有没有 skill 能干这个」：发现并安装。
- **find-skills-2** — 同上能力的第二份导入（去重时保留一条即可）。⌁ find-skills
- **write-a-skill** — 新建 skill（含结构、渐进披露、附带资源）。
- **writing-skills** — 写新 skill / 改旧 skill / 部署前验证是否有效（中文流程版）。
- **workspace-surface-audit** — 盘当前仓、MCP、插件、连接器、harness，推荐最该装的 skill/钩子。
- **configure-ecc** — Everything Claude Code 交互安装器。
- **setup-matt-pocock-skills** — 首次配置：给仓库装 issue tracker、分诊标签词表、领域文档结构（其他工程 skill 的前置）。
- **setup-pre-commit** — 装 Husky + lint-staged（Prettier）+ 类型检查 + 测试的提交前钩子。
- **setup-ts-deep-modules** — 给 TS 仓接 dependency-cruiser，让每个包只从入口文件暴露（深模块约束）。
- **agent-sort** — 按证据给某个仓排「该装哪些 skill/命令/规则」的安装计划。
- **prompt-optimizer** — 把口语需求拆意图、找缺口，匹配该用的 skill/命令/钩子/agent。
- **career-skill-factory** — 输入一个职业，产出该行业专家视角 skill 组合。
- **ecc-tools-cost-audit** — 查 ECC 工具用量与账单失控原因。
- **automation-audit-ops** — 自动化清单与重叠审计（证据优先）。
- **gstack-upgrade** — 升级 gstack（识别全局还是 vendored）。
- **scaffold-exercises** — 生成能过 lint 的练习题目录（章节/题目/答案/讲解）。
- **teach** — 在本仓语境里教你一个新技能或概念。
- **search-first** — 写代码前先搜现成工具/库/模式（别重复造轮子）。
- **ask-matt** — 路由：「我这情况该用哪个 skill」。

> 跨组收录：`skillshare`、`skill-checkup` 现位于中央库，旧 Skillshare 源见 §13.1；`writing-for-agents`、`writing-great-skills` 属写作族，见 §7。

---

## 6. 语言 / 框架 / 后端模式（56，绝大多数栈外）

> 本组用途只作查表；GoalFlow 是纯前端无构建，**除 `coding-standards`、`api-design`、`deployment-patterns` 的思路外一律勿用**。

- **android-clean-architecture** — Android/KMP 的 Clean Architecture 分层与模块拆分。
- **api-design** — REST 设计惯例：资源命名、状态码、分页、过滤、错误体。
- **api-connector-builder** — 照目标仓既有集成模式新写一个 API 连接器/供应商适配。
- **backend-patterns** — 后端架构、API、库优化与服务端最佳实践总纲。
- **clickhouse-io** — ClickHouse 查询优化与数据工程模式。
- **coding-standards** — 跨项目基础编码约定：命名、可读性、不可变、质量线（本仓可参考）。
- **compose-multiplatform-patterns** — Compose Multiplatform / Jetpack Compose 状态、导航、布局。
- **content-hash-cache-pattern** — 用 SHA-256 内容哈希做处理结果缓存（路径无关、自动失效）。
- **cpp-coding-standards** — C++ Core Guidelines 规范。
- **cpp-testing** — C++ 测试：GoogleTest/CTest 配置与失败排查。
- **csharp-testing** — C#/.NET 测试：xUnit、FluentAssertions、mock、集成测。
- **dart-flutter-patterns** — Dart/Flutter 生产模式：空安全、不可变状态、异步组合。
- **dashboard-builder** — 建 Grafana/SigNoz 类监控看板，围绕「运维真会问的问题」组织。
- **database-migrations** — 库表迁移：schema 变更、数据迁移、回滚、零停机。
- **defi-amm-security** — Solidity AMM 合约安全清单（重入、闪电贷、价格操纵）。
- **deployment-patterns** — 部署与 CI/CD、容器化、健康检查、回滚（本仓可借「回滚策略」思路）。
- **django-patterns** — Django 架构、DRF、ORM、缓存、信号。
- **django-security** — Django 鉴权、CSRF、注入防护、密钥管理。
- **django-tdd** — pytest-django + factory_boy 的 TDD。
- **django-verification** — Django 验证环：迁移、lint、覆盖率、安全扫。
- **docker-patterns** — Docker/Compose 本地开发、容器安全、网络与卷。
- **dotnet-patterns** — C#/.NET 范式、DI、async/await。
- **evm-token-decimals** — 防 EVM 小数位静默错配（运行时查精度、跨链一致）。
- **golang-patterns** — Go 惯用法与工程约定。
- **golang-testing** — Go 表驱动测试、子测试、benchmark、fuzz、覆盖率。
- **java-coding-standards** — Spring Boot 服务的 Java 命名、Optional、stream 规范。
- **jpa-patterns** — JPA/Hibernate 实体、关系、查询优化、事务、审计。
- **kotlin-coroutines-flows** — Kotlin 协程与 Flow：结构化并发、操作符、异常。
- **kotlin-exposed-patterns** — Exposed ORM 的 DSL/DAO、事务、连接池。
- **kotlin-ktor-patterns** — Ktor 路由 DSL、插件、鉴权、序列化。
- **kotlin-patterns** — Kotlin 惯用法与最佳实践。
- **kotlin-testing** — Kotest、MockK、协程测试、属性测试。
- **laravel-patterns** — Laravel 架构、路由控制器、Eloquent、队列、事件。
- **laravel-plugin-discovery** — 用 LaraPlugins.io MCP 发现并评估包。
- **laravel-security** — Laravel 鉴权、校验、CSRF、批量赋值、上传安全。
- **laravel-tdd** — PHPUnit/Pest 的 TDD、工厂与假对象。
- **laravel-verification** — Laravel 验证环：环境、lint、静态分析、覆盖率。
- **nestjs-patterns** — NestJS 模块、DTO 校验、守卫、拦截器。
- **nodejs-keccak256** — 防 Node `sha3-256` 与 Ethereum keccak256 混淆的哈希 bug。
- **perl-patterns** — 现代 Perl 5.36+ 惯用法。
- **perl-security** — Perl 污点模式、输入校验、安全执行、DBI 安全。
- **perl-testing** — Test2::V0 / prove 的测试模式。
- **plankton-code-quality** — 写入即质控：自动格式化、lint、AI 化修复建议。
- **postgres-patterns** — PostgreSQL 查询优化、schema、索引、安全。
- **python-patterns** — Pythonic 写法、PEP 8、类型注解。
- **python-testing** — pytest 的 TDD、fixture、mock、参数化、覆盖率。
- **rust-patterns** — Rust 所有权、错误处理、trait、并发。
- **rust-testing** — Rust 单测/集成测/异步/属性测试。
- **springboot-patterns** — Spring Boot 分层、REST、数据访问、缓存、异步。
- **springboot-security** — Spring Security 鉴权、校验、CSRF、密钥、限流。
- **springboot-tdd** — JUnit 5 + Mockito + MockMvc + Testcontainers 的 TDD。
- **springboot-verification** — Spring Boot 构建/静态分析/覆盖率/安全扫验证环。
- **swift-actor-persistence** — Swift actor 做线程安全持久化（内存缓存 + 文件落盘）。
- **swift-concurrency-6-2** — Swift 6.2 并发：默认单线程、`@concurrent`、actor 隔离。
- **swift-protocol-di-testing** — 基于协议的依赖注入，mock 文件系统/网络。
- **swiftui-patterns** — SwiftUI 架构、`@Observable` 状态、视图组合、导航。

---

## 7. 写作 / 内容 / 研究 / 知识（27）

- **article-writing** — 写文章/指南/教程/长文/Newsletter，按读者与渠道组织。
- **edit-article** — 改稿：重构章节、提清晰度、收紧文字。→ 接 `unslop-text`
- **unslop-text** — 去 AI 味：去填充、去套话、去营销腔，保留事实与作者语气（英文为主）。
- **chinese-documentation** — 中文技术文档规范：排版、术语、结构，去机翻味。
- **brand-voice** — 从真实文章/发布说明里抽写作风格画像，供后续写作对齐。
- **document-release** — 发布后补文档：读全仓文档、对 diff、更新 README/CHANGELOG。
- **code-tour** — 生成 `.tour` 文件：按角色给出带真实文件与行号的逐步导览。
- **technical-visual-companion** — 把「已确认的技术设计」画成离线静态 HTML 图（架构、时序、部署、状态、失败恢复）。不发明设计。
- **graphify-windows** — 任意输入（代码/文档/论文/图片）→ 知识图谱 → 社群聚类 → HTML/JSON。
- **knowledge-ops** — 知识库入库、同步、跨层检索。
- **obsidian-vault** — 在 Obsidian 库里搜/建/管笔记与索引。
- **research** — 对着高可信一手来源查证，把结论落成仓内 Markdown。
- **research-ops** — 证据优先的「现状调研」工作流（要新鲜事实时用）。
- **deep-research** — 多源深研（firecrawl + exa MCP）：搜 → 综 → 出报告。
- **exa-search** — Exa 神经搜索：网页、代码、公司研究。
- **last30days** — 抓最近 30 天真实讨论与互动量（判断风向）。
- **market-research** — 市场研究、竞品分析、投资尽调、行业情报。
- **data-scraper-agent** — 给任意公开源搭一个自动采集 agent（招聘、价格、名录）。
- **content-engine** — 建平台原生内容体系（X/LinkedIn/TikTok/YouTube/Newsletter）并做复用。↳ 内容生产族父节点
- **crosspost** — 多平台分发并适配各平台风格。↳ content-engine
- **connections-optimizer** — 重组 X/LinkedIn 人脉：先审后删、补关键连接、找断层。
- **x-api** — X/Twitter API 集成：发推、线程、读时间线、搜索、分析。
- **writing-beats** — 写作（实作向）：把素材编成有节奏的段落串，先立术语再让后文依赖。
- **writing-shape** — 写作（实作向）：把素材塑成文章，逐段推进。
- **writing-fragments** — 写作（探索向）：先挖碎片，不急着成结构。
- **writing-for-agents** — 写 agent 读的文档（AGENTS.md / CLAUDE.md / SKILL.md）。
- **writing-great-skills** — skill 写作原则与词汇（可预测性从哪来）。

---

## 8. 投研 / A 股 / 顾问（36 条 · 34 个名字，栈外储备）

- **a-stock-data** — A 股全栈取数：行情（mootdx/腾讯/百度）、研报、信号、资金面、财报口径。↳ A 股执行族取数层
- **a-share-serious-abnormal-rules** — A 股「严重异动 / 累计偏离 / 次日临界价」推演，打板前必查。
- **deep-analysis** — 个股深度分析主工作流：DCF、机构建模、首次覆盖、投委会备忘录。
- **holdings-analysis** — 持仓复盘与卖出决策：桶占比、量价动量、普跌日分档建议。
- **lhb-analyzer** — 龙虎榜深析：游资席位识别、机构 vs 游资博弈、板块辨识度龙头。
- **overnight-holding** — 14:30 尾盘隔夜持股扫描与执行清单。
- **short-term-buy-daily** — 短线可买协同：开盘游资池 + 尾盘隔夜池两张表。
- **short-term-stock-picker** — 短线筛选：市值≤150 亿、近 20 日有涨停、非 ST、主力净流入、换手率约束。
- **quartz-style-stock-pick**（重名 2 条）— 「石英股份式」多维选股：业绩真伪、产业逻辑、护城河、替代性、机构目标价、景气估值容忍度、资金与席位、题材热度。
- **serenity-skill**（重名 2 条）— 供应链瓶颈猎手：从产能/材料/设备瓶颈反推受益标的，要一手来源。
- **stable-quality-hold** — 30 万级长期持仓（只 A 股）：盈利可持续 + 波动可控，挤掉「分红 vs 成长」二分法。
- **stock-analysis** — 多 agent 股票分析框架（16 个 agent 协作或单分析师独立跑）。
- **trap-detector** — 杀猪盘检测：微信群/老师带/内幕消息类推荐的风险扫描。
- **xunlongjue-doc** — 寻龙诀一进二、竞价与 16 闸过滤（文档/站点，不是执行引擎）。
- **yang-yongxing-qingluan** — 杨永兴隔夜套利（青鸾）：14:30 涨幅 3–5% 硬条件 + 评分门槛。
- **cn-financial-scraper** — 中国金融机构数据爬取与分析（1540+ 家机构名单、舆情多源、akshare 兜底）。
- **rodya-caijing-studio** — 财经内容台：A 股/港股基本面、财报点评、估值定位、财务风险排查、产业链梳理。
- **investor-panel** — 66 位投资大佬评审团：按各自方法论给同一只票打分并输出结构化信号。
- **investor-materials** — 写 pitch deck、一页纸、投资备忘录、加速器申请、财务模型。
- **investor-outreach** — 写冷邮件、熟人引荐、跟进与进度更新。
- **investing-advisory-board** — 投资顾问团总控：按问题自动挑专家或方法论。↳ 投研家族父节点
- **investing-advisor-duanyongping** — 段永平视角：本分/平常心、商业模式与「看不懂不做」。↳ investing-advisory-board
- **investing-advisor-marks** — 霍华德·马克斯视角：第二层思维、周期定位、风险观。↳ investing-advisory-board
- **investing-advisor-munger** — 查理·芒格视角：多元思维模型、逆向思考、误判心理学。↳ investing-advisory-board
- **investing-method-intelligent-investor** — 格雷厄姆《聪明的投资者》规则化：安全边际、防御型组合、市场情绪识别。↳ investing-advisory-board
- **investing-method-most-important-thing** — 马克斯《投资最重要的事》20 章规则化。↳ investing-advisory-board
- **investing-method-poor-charlie** — 《穷查理宝典》格栅 + 25 条误判心理学 + Lollapalooza 识别。↳ investing-advisory-board
- **ai-pm-advisory-board** — AI 产品经理顾问团总控：按问题派专家或方法论。↳ AI PM 家族父节点
- **ai-pm-advisor-cagan** — Marty Cagan 视角（INSPIRED/EMPOWERED）：产品发现与赋能团队。↳ ai-pm-advisory-board
- **ai-pm-advisor-karpathy** — Karpathy 视角：Software 2.0、LLM OS 的工程师式判断。↳ ai-pm-advisory-board
- **ai-pm-advisor-liangning** — 梁宁视角：《产品思维 30 讲》《真需求》的需求洞察。↳ ai-pm-advisory-board
- **ai-pm-method-ai-engineering** — Chip Huyen《AI Engineering》方法论：评估、RAG、成本、上线。↳ ai-pm-advisory-board
- **ai-pm-method-prediction-machines** — 《预测机器》经济学：AI 降的是预测成本，重设决策边界。↳ ai-pm-advisory-board
- **ai-pm-method-yujun** — 俞军产品方法论：用户价值公式、交易模型、决策效用。↳ ai-pm-advisory-board

---

## 9. 企业运营 / 合规 / 后台协作（18，栈外储备）

- **carrier-relationship-management** — 承运商组合管理与运价谈判。
- **customs-trade-compliance** — 报关单据、税则归类、关税优化、受限清单。
- **energy-procurement** — 电/气采购、电价结构优化、需量电费管理。
- **inventory-demand-planning** — 需求预测、安全库存、补货、S&OP。
- **logistics-exception-management** — 物流异常：延误、破损、丢失的处理与索赔。
- **production-scheduling** — 生产排程、工序排序、线平衡、换型优化。
- **quality-nonconformance** — 质量不合格：调查、根因、纠正预防措施。
- **returns-reverse-logistics** — 退货授权、验收分拣、处置决策、退款。
- **customer-billing-ops** — 订阅、退款、流失分诊、客户账单门户。
- **finance-billing-ops** — 收入、定价、团队账单与计费口径的「事实核对」。
- **lead-intelligence** — AI 原生线索情报与触达流水线（替代 Apollo/Clay）。
- **social-graph-ranker** — 社交图谱加权排序：找熟人引荐、桥接打分、网络断层。
- **email-ops** — 邮箱分诊、起草、发送校验与跟进（发后安全）。
- **messages-ops** — 短信/DM 读取、回复与跟进工作流。
- **unified-notifications-ops** — 把 GitHub/Linear/桌面/钩子通知收成一个工作面。
- **google-workspace-ops** — Drive/Docs/Sheets/Slides 当一个工作面用。
- **hipaa-compliance** — HIPAA 专项入口（医疗隐私与安全）。
- **healthcare-phi-compliance** — PHI/PII 合规模式与数据最小化。

---

## 10. 媒体 / 文档 / 演示（10）

- **frontend-slides** — 从零或从 PPT 转出动画丰富的 HTML 演示。
- **manim-video** — 用 Manim 做技术概念、图表、系统图的讲解片。
- **remotion-video-creation** — Remotion（React）做视频的 29 条实战规则。
- **videodb** — 音视频「看/懂/动」：抽取帧、建索引、搜片段、剪辑与生成。
- **video-editing** — AI 辅助剪辑全流程（FFmpeg、Remotion、ElevenLabs、fal.ai 到成片）。
- **fal-ai-media** — 通过 fal.ai MCP 统一生成图/视频/音频。
- **nutrient-document-processing** — 文档转换、OCR、抽取、脱敏、签署、填表。
- **visa-doc-translate** — 签证材料图片翻英文并出中英对照 PDF。
- **software-certificate-skill** — 从真实软件项目自动生成中国软著申请全套材料。
- **ui-demo** — 用 Playwright 录出可交付的 UI 演示视频（含引导与光标）。

---

## 11. Agent / LLM 工程（22）

- **agent-harness-construction** — 设计 agent 的动作空间、工具定义与观测格式，提升可执行性。
- **agentic-engineering** — 以 agent 为主的工程范式：eval 先行、任务分解、按成本选模型。
- **agent-introspection-debugging** — agent 失败的结构化自检：捕获 → 诊断 → 受控复现 → 修。
- **ai-first-engineering** — AI 承担大部分实现时的团队运作模型。
- **autonomous-loops** — 自主循环架构谱系：从顺序流水线到自愈型长跑。
- **continuous-agent-loop** — 带质量门禁、评测与恢复控制的持续循环模式。
- **claude-api** — Claude API（Python/TS）用法：Messages、流式、工具调用。
- **claude-devfleet** — 用 DevFleet 编排多 agent 编码任务。
- **codex** — Codex CLI 三种模式封装（独立 diff 评审等）。
- **cost-aware-llm-pipeline** — 按任务复杂度路由模型、控预算、降 LLM 成本。
- **enterprise-agent-ops** — 长驻 agent 负载的可观测、安全边界与生命周期管理。
- **foundation-models-on-device** — Apple FoundationModels 端侧 LLM（引导生成、工具调用）。
- **headroom** — 压缩喂给模型的上下文（工具输出、日志、RAG、长文件）60–95%。
- **iterative-retrieval** — 逐步收敛式检索，解决子代理上下文问题。
- **llm-trading-agent-security** — 有交易/钱包权限的自动交易 agent 的安全模式。
- **mcp-builder** — 系统化建生产级 MCP 工具的方法论。
- **mcp-server-patterns** — Node/TS SDK 建 MCP server：tools/resources/prompts、Zod、stdio。
- **nanoclaw-repl** — 运维与扩展 NanoClaw 的会话式 REPL。
- **ralphinho-rfc-pipeline** — RFC 驱动的多 agent DAG 执行：质量门禁、合并队列、工作单元排序。
- **regex-vs-llm-structured-text** — 结构化文本解析选型：先 regex，何时才上 LLM。
- **token-budget-advisor** — 回答前先让你选「要多少深度 / 花多少 token」。
- **token-saviour** — 别反射式整文件读：挑最省 token 的工具完成同一件事。

---

## 12. 重名与去重（4 组）

库内 351 条 / 347 个唯一名，重名的 4 组保留一条即可（`skills-manager-cli skills remove <id>`）：

| 重名 | 说明 |
|------|------|
| `caveman` | 两条描述不同（-75% token / 去填充词），实际能力重叠 |
| `open-gstack-browser` | 同一能力的两次导入 |
| `quartz-style-stock-pick` | 同选股策略两份（一份带 cursor 部署） |
| `serenity-skill` | 同供应链瓶颈策略两份 |

---

## 13. 另两处来源（不属于上面旧 351 条底稿）

### 13.1 旧 Skillshare 源（8 个；真源已迁到 `E:\selfwork\skills-library\skills`）

| 名字 | 中文用途 | 备注 |
|------|----------|------|
| `code-review` | 双轴（规范/规格）并行评审 | 与管理器库同名，用法见 §4 |
| `requesting-code-review` | 完成任务/合并前发起评审 | 同上 |
| `chinese-code-review` | 中文代码评审规范 | 同上 |
| `caveman-review` | 一行一条的极简评审意见 | 同上 |
| `skillshare` | 多 Agent 源同步、extras/hooks/MCP 管理 | 已在中央库；用法见 §5.8 导读 |
| `skill-checkup` | 跨工具 skill 体检去冗（太多/超限/为何不在斜杠里） | 已在中央库 |
| `diagnose-backend-bug` | 后端 Bug 复现与定位样板 | 中央库路径 `better-harness/case-studies/agent-customize/bug-diagnosis-skills/diagnose-backend-bug` |
| `reproduce-frontend-bug` | 前端 Bug 复现步骤样板 | 中央库路径 `better-harness/case-studies/agent-customize/bug-diagnosis-skills/reproduce-frontend-bug` |

### 13.2 本仓自带（项目 `goalflow-*` 等仍以仓内为真源）

下列名字以本仓 `.cursor/skills` / `.agents/skills` 为项目真源。部分 UI 套件后来也进入了中央库，查找时先看中央库，再看仓内：`goalflow-engineering`、`goalflow-mobile-layout`、`goalflow-test-case-generator`、`goalflow-ui-explore`、`lemon-checkpoints`(+`lemon-checklists`)、`qa-architect-requirement-specialist`(+`qa-requirement-specialist`)、`modern-web-guidance`、`oil-ui`、`ui-ux-pro-max`、`ui-skills-root`、`ui-styling`、`ui-craft*`、`better-*`、`adapt/animate/audit/typeset/tokens/polish/finalize/distill/extract/unhappy/colorize/quieter/bolder/delight/shape/brief/start/redesign/sddesign/critique/craft/clarify/remember/harden/heuristic`、`design`/`design-system`/`design-critic-skill`/`design-taste-frontend`/`existing-site-analyzer`/`editorial-quality-gate`、`premium-frontend-director`/`senior-ui-ux-orchestrator`/`webapp-ui-skill`/`ux-audit-skill`/`ux-journey-architect`/`ui-ux-llm-product-architect`、`slides`/`brand`/`banner-design`/`kubai-icons`、`friction-log`、`admin-ui-builder`、`ai-quality-governance`。

---

## 14. 本仓（GoalFlow）分层归属

> 边界、触发方式、闭环出口的完整口径见 [`project-skills-guide.md`](./project-skills-guide.md)，此处只做**归属索引**。

| 分层 | 名单 |
|------|------|
| **必用（桥接规则每轮注入）** | `goalflow-engineering` · `goalflow-mobile-layout` · `goalflow-test-case-generator` · `goalflow-ui-explore` |
| **已装入本仓的外部套件** | 100x 家族 13 + `unslop-text`；`qa-architect-requirement-specialist`(+别名) · `lemon-checkpoints`(+别名)；UI 套件约 50（`oil-ui` `ui-ux-pro-max` `ui-skills-root` `design-taste-frontend` `impeccable` `premium-frontend-director` `craft` `critique` `harden` `better-interface` `better-*` `ui-craft*` `ux-audit-skill` `webapp-ui-skill` `senior-ui-ux-orchestrator` `design-critic-skill` `adapt` `animate` `audit` `typeset` `tokens` `polish` `finalize` `distill` `extract` `unhappy` `colorize` `quieter` `bolder` `delight` `shape` `brief` `start` `redesign` `sddesign` `clarify` `remember` `heuristic`）；`modern-web-guidance` · `mobile-app-design-standards` · `huashu-design` · `zhixing-five-tab-ux` |
| **本机可选，与栈兼容** | `systematic-debugging` · `test-driven-development` · `verification-before-completion` · `verification-loop` · `brainstorming` · `writing-plans` · `executing-plans` · `subagent-driven-development` · `dispatching-parallel-agents` · `chinese-*`（code-review / commit-conventions / git-workflow / documentation）· `receiving-code-review` · `requesting-code-review` · `prd-to-xmind-testcases` · `webapp-testing` · `e2e-testing` · `ui-demo` · `understand*` · `ponytail*` · `ub-mode` · `karpathy-claude-md` · `technical-visual-companion` · `token-saviour` · `headroom` · `strategic-compact` · `hookify-rules` · `careful`/`guard`/`freeze` · `manage-skills` · `skillshare` · `write-a-skill` · `writing-great-skills` · `to-spec`/`to-tickets` · `grilling` · `triage` · `retro` · `ship` · `browse`/`gstack`（阶段命令全套）· `doc-requirements-extractor` · `testcase-planner` · `testcase-generator` |
| **有条件使用（需边界）** | `100x-grind` `100x-overnight` `100x-bakeoff`（只用于整页新视图）；`design-shotgun` `design-review` `frontend-design` `improve-ui` `liquid-glass-design`（只用于 `demos/`、对外原型）；`mobile-app-design-standards`（只取触控/对比度） |
| **勿用** | 全部语言/框架族（Kotlin/Swift/Java/Spring/Django/Laravel/Go/Rust/Perl/C++/.NET/Flutter/Compose）；A 股与投研 36 个；企业运营与合规 18 个；`x-api` `crosspost` `content-engine` `lead-intelligence`；`videodb` `video-editing` `remotion-video-creation` `fal-ai-media`；`seo` `fixing-metadata`（纯本地 SPA 无 SEO 面）；`enterprise-agent-ops` `nanoclaw-repl` `claude-devfleet` |

---

## 15. 维护

1. 库内增删后重跑 `skills-manager-cli --json skills list`，按同分组补行；总数写在本页顶部。
2. 新增**本仓会用**的 skill → 先在 `project-skills-guide.md` §2/§4 补一行，再来本文件补中文用途与嵌套。
3. 只写「用途 / 触发 / 归属」，不复制 `SKILL.md` 全文；栈外 skill 只留在本文件，不进本仓流程。
4. 发现重名或长期未用 → 用 `manage-skills` / `skill-checkup` 体检后再删，别直接动目录。
