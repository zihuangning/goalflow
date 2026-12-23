# GoalFlow · UI Skills 用法与适用范围

> 本仓已装开源 UI Skills + 本仓专用 Skill 的**用法 / 范围 / 禁止事项**真源。  
> 触发：对话 `@skill名`，或自然语言「按某某 skill」。**不会**自动全量加载。  
> 安装恢复见文末；场景总表另见 [`project-skills-guide.md`](./project-skills-guide.md)。

---

## 0. 全局硬边界（先读）

| 范围 | 说明 |
|------|------|
| **主 SPA（默认禁止外部 UI skill 改壳）** | `index.html` · `assets/css/**` · `assets/js/{gf-tokens,gf-demos,gf-model,gf-ui,app}.js` |
| **主 App 真源** | `docs/DESIGN-SYSTEM.md` · `@goalflow-engineering` · `@goalflow-mobile-layout` · `10-frontend.mdc` |
| **外部 UI skill 允许** | `demos/` · 宣传/对外原型 · PPT/信息图 · 实验 HTML · **评审意见**（落地须映射 `gf-` token） |
| **一律禁止** | 引入 React/Vue/打包器主路径；用外部 skill 替换 peach/linear token；密钥进仓 |

**一句话**：开源 UI skill = 设计大脑；GoalFlow 工程 skill = 本仓手与脚。

---

## 1. 本仓专用（主路径必用）

| @ 名 | 用法 | 适用范围 | 勿用 |
|------|------|----------|------|
| `@goalflow-engineering` | 改业务逻辑、存储、今日池、删除级联、容量/排期、弹窗、`?v=`、测试挂钩 | `assets/js/**`、localStorage schema、仪式/历史 | 纯视觉玩票、换技术栈 |
| `@goalflow-mobile-layout` | ≤900 错位/溢出/孤行/触控；peach 移动时间轴 | `mobile.css`、今日移动壳、`demos` 移动态对照 | 把原生 App 套路硬套网页；忽略 checklist |
| `@goalflow-test-case-generator` | 出可评审用例表（正常/异常/边界/数据安全 + 需求依据） | 新功能规格已定、自动化前 | 人审通过前直接改测试套件 |

示例：

```text
@goalflow-engineering
今日池过滤后溢出项沉底，补 unit + verify，bump ?v=
```

```text
@goalflow-mobile-layout
今日工具条 360px 末钮单独成行，按 checklist 改
```

---

## 2. 本机强烈推荐（未进仓亦可 @）

| @ 名 | 用法 | 适用范围 | 勿用 |
|------|------|----------|------|
| `@huashu-design` | 一句话 → 三方向 → 高保真原型 / PPT / 动画 / 小红书 / App Store / 小程序稿 | **demos/、宣传物料**；详 [`huashu-design-skill.md`](./huashu-design-skill.md) | 重写主 SPA `gf-` 壳 |
| `@frontend-design` / `@hallmark` | 快速实验 HTML 视觉 | 仅 `demos/`、营销页 | App 壳另起一套视觉系统 |
| `@bmad-ux` / `@improve-ui` | 信息架构、交互降噪评审 | 产品结构讨论 | 做成账号/云同步主流程 |
| `@baseline-ui` | 控件基线核对 | 对照现有组件 | 覆盖 `DESIGN-SYSTEM.md` |

---

## 3. 开源套件总览（文章 10 项）

| # | 套件 | 本仓状态 | 主入口 @ |
|---|------|----------|----------|
| 1 | UI UX Pro Max | ✅ | `@ui-ux-pro-max`（及 brand/design/slides…） |
| 2 | UI Craft | ✅ | `@start` → `@craft` / `@critique` / `@harden`… |
| 3 | oil-ui | ✅ | `@oil-ui` |
| 4 | Impeccable | ✅ | `@impeccable` |
| 5 | ui-skills | ✅ 路由层 | `@ui-skills-root` + `npx ui-skills get` |
| 6 | taste-skill | ✅ | `@design-taste-frontend` |
| 7 | Premium Frontend Director | ✅ | `@premium-frontend-director` |
| 8 | jakubkrehel better-* | ✅ | `@better-interface` / `@better-ui`… |
| 9 | Agent Skill System | ✅ 精选 10 | `@webapp-ui-skill` / `@ux-audit-skill`… |
| 10 | Open Design | ⏸ 未装仓 | 需时本机 `npx skills add … -g` |
| — | **Cook**（Leon Lin） | 本机可选 | `npx skills add Leonxlnx/cook` 或 `scripts/dev/install-cook-skill.ps1` |

路径：`.agents/skills/`（`npx skills` 真源）· `.cursor/skills/`（Cursor 发现，含 junction）· `skills-lock.json`。  
**四条设计路径**（画廊 / 产品旅程 / 反 slop 对外 / Story 自动化）：[`ui-design-workflows.md`](./ui-design-workflows.md)。

---

## 4. 各 Skill 用法 × 使用范围

说明列约定：

- **用法**：什么时候 @、产出什么  
- **范围**：在 GoalFlow 里允许改哪里 / 做什么  
- **禁止**：本仓特有红线  

### 4.1 UI UX Pro Max 套件（`uipro`）

| @ 名 | 用法 | 范围（本仓） | 禁止 |
|------|------|--------------|------|
| `@ui-ux-pro-max` | 检索风格/配色/字体/UX 准则/图表类型；新页或组件前做方向推荐（需本机 Python 跑 search 脚本） | demos 选型；给主 App 提「建议」后映射到现有 token | 直接改 `tokens.css` 成另一套风格库默认值 |
| `@brand` | 品牌语气、视觉识别、一致性 | 对外文案/物料品牌 | 改产品定位成诊疗/交易/裂变 |
| `@design` | 综合设计：标识、token、UI 样式、Logo 方向 | demos / 物料 | 替换主壳 |
| `@design-system` | 三层 token、组件规格、幻灯 | 抽 demos 文档或讲稿 | 平行第二份覆盖 `DESIGN-SYSTEM.md` |
| `@ui-styling` | shadcn/Radix/Tailwind 向组件与样式 | **仅** demos 实验栈 | 引入进主 SPA |
| `@banner-design` | 社媒/广告/Hero 横幅多方向 | 宣传图 | 塞进今日执行主界面 |

> 2026-12-22 库瘦身：`@slides`（已并由 `@huashu-design` 替代）、`@unhappy`（用 `@harden`）、`@animate`（用 `@better-motion`）、`@colorize`（用 `@better-colors`）、`@typeset`（用 `@better-typography`）已从中央库删除。

### 4.2 UI Craft（`educlopez/ui-craft`）

| @ 名 | 用法 | 范围（本仓） | 禁止 |
|------|------|--------------|------|
| `@start` | 入口：读项目现状，路由到下一步（不改代码） | 开干 demos 前自检 | — |
| `@brief` | 写/更新 `.ui-craft/brief.md` 设计简报 | demos 目录内 brief | 写进主 App 业务逻辑 |
| `@sddesign` | brief→tokens→shape→craft→ship 一条龙 | 全新 demo 面 | 用它重做 `index.html` 壳 |
| `@shape` | 先 ASCII 线框 + 状态清单 + 问题列表 | 新屏构思 | 跳过确认直接大改主 App |
| `@craft` | 按配方一次建成完整界面 | demos HTML/CSS | 生成 React 主路径 |
| `@ui-craft` | 反 AI 味总则 + 发现阶段 | demos / 评审主 App（只出意见） | 无视 `gf-` |
| `@ui-craft-minimal` | 极简 / Linear·Notion 风（低密度） | demos；对照主 App「减噪」建议 | 强行改 peach 成冷灰极简默认 |
| `@ui-craft-editorial` | 杂志/长文排版 | 文档站、长文 demo | 今日清单做成杂志栏 |
| `@ui-craft-dense-dashboard` | 高密度后台/数据台 | 实验仪表盘 | 把今日页做成 Bloomberg 密表 |
| `@critique` | 设计评审表（默认可不改代码） | demos 或主 App **评审** | 未确认就大改 CSS |
| `@heuristic` | Nielsen + 设计法则打分 | 可用性评审 | 代替本仓 unit/verify |
| `@audit` | a11y/性能/响应式技术审计表 | 双端自检辅助 | 代替 `goalflow-mobile-layout` 门禁 |
| `@polish` | 收尾：字距、间距、hover、签名细节 | demos；主 App 仅微调且映射 token | 引入新字体栈进主壳无讨论 |
| `@harden` | 空态/加载/错误/离线/权限等非快乐路径 | demos；主 App 可对照补空态文案 | 引入必须登录主流程 |
| `@adapt` | 断点、触控、安全区、流体字号 | demos；主 App 须并用 `@goalflow-mobile-layout` | 只改桌面忘 360 |
| `@delight` | 1–2 个微交互 | demos；主 App 尊重 `prefers-reduced-motion` | 全页粒子/炫光 |
| `@bolder` / `@quieter` | 加强个性 / 降噪 | demos 调味 | 主 App 来回推翻设计系统 |
| `@tokens` / `@better-colors` / `@better-typography` | 色略、字体阶、token 脊柱 | demos；主 App **只映射**现有 CSS 变量 | 新建第三套 token 源 |
| `@distill` | 砍冗余文案/结构/装饰 | demos 与主 App 减负 | 删掉关键执行信息 |
| `@clarify` | UX 文案评审（默认识别不改） | 按钮/空态/错误文案 | 英文化产品默认文案 |
| `@extract` | 抽重复样式为组件/token | demos（常 Tailwind） | 把主 App 改成 Tailwind 工程 |
| `@redesign` | 在保留品牌/IA 前提下现代化 | demos 或「评审主 App」 | 无审批重建主壳 |
| `@finalize` | 发版前 READY/NOT READY 门闩 | demos；主 App 仍以 `tests --with-checks` 为准 | 用它替代 node 测试绿 |
| `@remember` | 把纠偏写入 brief | `.ui-craft/` | 把密钥写进 brief |
| `@friction-log` | 摩擦点记 issue | 可选工程卫生 | — |

常用话术：

```text
@start
准备做一个 today-lab 新变体，先告诉我该走 shape 还是 craft
```

```text
@critique
只评审 demos/today-lab/X-xiaoman-web-b.html，出 findings 表，先别改主 App
```

### 4.3 oil-ui / Impeccable / Taste / Director

| @ 名 | 用法 | 范围（本仓） | 禁止 |
|------|------|--------------|------|
| `@oil-ui` | 多方案发散 → 选型 → 基于截图精修 | demos 多方向探索 | 一轮对话塞满未选型方案就改主 App |
| `@impeccable` | 补设计词汇；从零或优化已有界面并贴合「项目设计系统」 | demos；主 App 优化时**必须**以 `DESIGN-SYSTEM.md` 为系统 | 自创与 peach 冲突的第二套系统当默认 |
| `@design-taste-frontend` | 反模板品牌站：实图、一屏一节、浏览器检查门闩（体积大） | 营销落地页、对外站 demos | 当今日执行壳；冒充用户实拍 |
| `@premium-frontend-director` | 先定艺术方向 → 分层实现 → 证据化视觉验收 | 高定制 demos / 品牌页 | 方法论空转不落地；推框架化改造主 App |

### 4.4 ui-skills 路由

| @ 名 | 用法 | 范围（本仓） | 禁止 |
|------|------|--------------|------|
| `@ui-skills-root` | 先选最小 UI 技能集，再 `npx ui-skills categories` / `get <slug>` | 不确定该用哪个专项时 | 一次加载全部 slug |

```powershell
npx ui-skills categories
npx ui-skills get <slug>
```

### 4.5 better-*（jakubkrehel）

| @ 名 | 用法 | 范围（本仓） | 禁止 |
|------|------|--------------|------|
| `@better-interface` | 全维综合评审（a11y+布局+文案+字体+色+动效） | demos 或主 App **评审报告** | 未确认批量重写 |
| `@better-ui` | 圆角、阴影、图标光学对齐 | demos；主 App 小修须贴合现有半径 | 到处 `rounded-full` 药丸堆 |
| `@better-typography` | 字号阶、行距、截断 | 同上 | 主壳换 Inter 以外无讨论文体 |
| `@better-colors` | 色板、语义色、对比度 | demos；主 App 用现有 `--accent/--gold` | 引入紫霓虹默认主题 |
| `@better-layout` | 分组、对齐、响应式、翻译预留 | 并用移动门禁 | 破坏 peach 三栏约定 |
| `@better-motion` | 时长/缓动/进入退出 | 尊重 reduced-motion | 无意义循环动画 |
| `@better-accessibility` | 键盘、ARIA、焦点、表单 | 主 App 弹窗/清单可做 | 假可访问性（无证据宣称） |
| `@better-writing` | 按钮/错误/空态文案 | 中文产品语气 | 空洞 AI 腔；诊疗承诺文案 |

### 4.6 Agent Skill System（精选）

| @ 名 | 用法 | 范围（本仓） | 禁止 |
|------|------|--------------|------|
| `@senior-ui-ux-orchestrator` | 总编排：路由到审计/构建/批评等 | 大范围 UI 任务调度 | 一次拉齐未安装的 SEO/运维 skill |
| `@webapp-ui-skill` | 密应用 UI：表、筛选、设置、状态覆盖 | 可对照主 App 结构评审；实现仍走 engineering | 当落地页生成器 |
| `@admin-ui-builder` | 后台 CRUD/队列/表单 | 仅 demos 后台实验 | 给 GoalFlow 做运营 CMS 主路径 |
| `@ux-audit-skill` | 有证据的 UX 审计矩阵 | 截图/URL/代码评审 | 无 DOM/无截图却声称 Lighthouse 证据 |
| `@design-critic-skill` | 可视质量批评 + 修复简报 | demos / 主 App 视觉评审 | — |
| `@concept-prototyper` | 视觉前的概念与可丢弃线框 | 新产品方向讨论 | 跳过 preflight 边界 |
| `@existing-site-analyzer` | 改版前分析现站 | 竞品或本仓静态页 | 未授权爬登录态 |
| `@ux-journey-architect` | 用户旅程、入口、信任点 | 产品流程文档 | 改成社交裂变漏斗 |
| `@ui-ux-llm-product-architect` | 人机+LLM 友好的产品 UX 架构 | 架构讨论 | 默认云同步账号体系 |
| `@editorial-quality-gate` | 公开内容编辑质量门 | 文档/对外文案 | 当代码 verify |

未装的 SEO/DNS/服务器类 skill：**不要**再全量装进本仓。

### 4.7 Open Design（未装）

| 状态 | 说明 |
|------|------|
| ⏸ 未进仓 | 体量大、偏自部署设计系统 |
| 可选本机 | `npx skills add https://github.com/nexu-io/open-design -g -y --skill '*'` |
| 范围 | 仅本机玩完整设计流水线；仍勿替换主 SPA |

---

## 5. 场景速查

| 你想做的事 | 先 @ | 范围提醒 |
|------------|------|----------|
| 改今日池 / 存储 / 删除 | `@goalflow-engineering` | 主路径 |
| 移动错位 / 孤行 | `@goalflow-mobile-layout` | 主路径 + checklist |
| 出测试用例表 | `@goalflow-test-case-generator` | 人审后再自动化 |
| 对外原型 / PPT / 信息图 | `@huashu-design` | demos/物料 |
| 新 demo 不知道风格 | `@ui-ux-pro-max` 或 `@start` | 勿动主 token |
| 多方案比一比 | `@oil-ui` | 选型后再精修 |
| 反模板营销页 | `@design-taste-frontend` | 非今日壳 |
| 页面丑、要打分 | `@critique` / `@better-interface` / `@design-critic-skill` | 先报告后改 |
| 空态/加载不全 | `@harden`（`@unhappy` 已删） | 主 App 实现走 engineering |
| 无障碍 | `@better-accessibility`（主 App 兼 engineering） | 证据说话 |
| 不确定选哪个 UI skill | `@ui-skills-root` | 最小集 |
| 画廊级落地页（Cook） | `install-cook-skill.ps1` + `@design-taste-frontend` | 仅 `demos/promo/` |
| 产品旅程 UX 评委 | `ux-audit-rubric.md` + Story `mobile-journey-ux` | 主壳走 engineering |
| 旅程像不像、有没有坏 | Story Pack · [`ui-automation-workflow.md`](./ui-automation-workflow.md) | MCP 仅探索 |

---

## 5.1 Kubai Icons（线性 · 已落地 A/B/C）

| 项 | 说明 |
|----|------|
| **Skill** | 本机 `.cursor/skills/kubai-icons`（`git clone kubai087/kubai-icons`，体积大，可选入 git） |
| **真源文档** | [`kubai-icons-rollout.md`](./kubai-icons-rollout.md)（语义缺口表 · 不做 D） |
| **主 App** | `gfIcon()` 默认 `GF_KUBAI_LINE_INNER`；静态副本 `assets/icons/kubai-line/`；`{ legacy: true }` 回退 |
| **Demo** | `demos/kubai-icons-lab.html`（CDN 线稿 + 暖桃 token，禁动主壳） |
| **禁止** | 全站 kubai 分层动态引擎 / 默认蓝换 peach token |

对话可 `@kubai-icons` 搜名；主路径改图标后跑 `node scripts/dev/kubai-line-paths-snippet.cjs` 同步内联。

---

## 6. 安装位置与恢复

| 路径 | 作用 |
|------|------|
| `.cursor/skills/` | Cursor 项目 Skill（含本仓 goalflow-*、Pro Max、junction） |
| `.agents/skills/` | `npx skills` 副本真源 |
| `skills-lock.json` | 可复现锁定 |

```powershell
cd E:\selfwork\goalflow
npx skills experimental_install -y
uipro init --ai cursor --force
powershell -File scripts/dev/link-cursor-ui-skills.ps1
```

`@design-taste-frontend` 体积约 35MB（含素材），提交 git 前请确认是否要纳入版本库。

---

## 7. 相关文档

| 文档 | 内容 |
|------|------|
| [`project-skills-guide.md`](./project-skills-guide.md) | 全仓 Skill 用法总指南 |
| [`huashu-design-skill.md`](./huashu-design-skill.md) | 花叔 Design 专用 |
| [`ui-design-workflows.md`](./ui-design-workflows.md) | 四条 UI 工作流（Cook / 旅程 / Taste / Story） |
| [`ux-audit-rubric.md`](./ux-audit-rubric.md) | 产品内 UX 评委表 |
| [`DESIGN-SYSTEM.md`](../DESIGN-SYSTEM.md) | 主 App 视觉真源 |
| [`AGENTS.md`](../../AGENTS.md) | Agent 入口与桥接表 |
