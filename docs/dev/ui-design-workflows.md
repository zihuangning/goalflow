# UI 设计四条工作流（对内产品 vs 对外视觉）

> 真源：`docs/DESIGN-SYSTEM.md`（主 SPA）· [`ui-open-skills.md`](./ui-open-skills.md)（Skill 范围）· [`ui-automation-workflow.md`](./ui-automation-workflow.md)（Story Pack / MCP）  
> Leon Lin **Cook + Taste** 八步的 GoalFlow 映射见本文 §1；主壳 **禁止** 用 Cook 长循环重写 `gf-`。

---

## 0. 先选路径（一张表）

| 你想做的 | 主 Skill / 工具 | 产出放哪 | 完工「评委」 |
|----------|-----------------|----------|--------------|
| **画廊级落地页 / 体验站** | 本机 **Cook** + `@design-taste-frontend` | [`demos/promo/`](../../demos/promo/) 或仓外宣传仓 | Cook 异模型 critic + Taste `gate.mjs` |
| **产品内旅程 / 移动体验** | `DESIGN-SYSTEM.md` + `@goalflow-mobile-layout` + Story **`mobile-journey-ux`** | `assets/**`（小 diff） | [`ux-audit-rubric.md`](./ux-audit-rubric.md) + 探针绿 |
| **反 AI 味对外站** | `@design-taste-frontend`（门闩）或 `@huashu-design`（三方向） | `demos/` · 物料 | gate / 花叔阶段门 |
| **像不像、有没有坏（自动化）** | **Story Pack** 为主 · MCP 探索为辅 | `artifacts/story-pack/<runId>/` | `expect.probe` · `REPORT.md` · 可选第二会话评图 |

---

## 1. 画廊级落地页（Cook + Taste）

### 1.1 适用与不适用

| 适用 | 不适用 |
|------|--------|
| 艺术画廊、品牌发布、3D/动效体验 HTML | `index.html` 今日执行壳 |
| `demos/promo/*` 独立页 | 改 `tokens.css` 全局换肤 |
| 仓外静态托管的宣传仓 | 默认路径要求账号/云同步 |

### 1.2 本机安装 Cook

仓库内一键（PowerShell，仓库根）：

```powershell
.\scripts\dev\install-cook-skill.ps1
```

或官方 CLI（全局，任意 Agent）：

```powershell
npx skills add Leonxlnx/cook
```

Cook 需要 **Node 18+**、可选 **ffmpeg**（成片）；Taste 需要 **Node 22+** 与 Chrome/Chromium（`gate.mjs`）。本仓已装 **`@design-taste-frontend`**（`.agents/skills/design-taste-frontend`），无需重复装 Taste 才能跑 Cook，但 **营销页精修** 建议二者联用。

### 1.3 标准作业（对齐 Leon 八步）

1. **参考图**：9～12 张（布局 / 间距 / 字阶 / 动效气质）；短 prompt。可用 Dribbble 截图、Inspo/Awwwards MCP、或 `@browse` 整页截图。  
2. **目标**：先 **三稿 mockup 同页** 或花叔式三方向（`@huashu-design`），选定后再正式建。  
3. **质量线**：写明数字（如 still 99%、视频 ≥9.2/10）；**自评虚高时人工纠偏**（「你以为 90%，我觉得 60%」）。  
4. **时间**：Cook 会问时限与用量 pacing；小物料给硬 cap，大型 demo 才给 ≥8h floor。  
5. **禁 slop**：提示词清单 + Taste gate；单一模式不算 slop，**同页多套路叠加**才拦。  
6. **先静后动**：结构 / 色 / 字正确后再加动画；动效给 **参考视频** 逐段说明。  
7. **反馈**：指名选择器、改色值、标注截图。  
8. **异模型评委**：Cook 内置 critic 循环；可另开 Codex/第二 Cursor 会话只评不改。

### 1.4 对话起手式

```text
@design-taste-frontend
（附 9 张参考图）
/cook 为 GoalFlow 做一个「目标流」对外画廊落地页，纯静态 HTML，放在 demos/promo/gallery-<日期>/。
质量线：构图/间距/字阶各 99%。时限 4h，token 用量别一次打满。
参考仅作下限，不要米色 slop；做完跑 taste gate。
```

### 1.5 产出约定

| 路径 | 说明 |
|------|------|
| `demos/promo/<slug>/index.html` | 默认入口；**不**引用主 App 业务脚本 |
| `demos/promo/<slug>/refs/` | 原始参考图（可选） |
| `demos/promo/<slug>/cook/` | Cook 轮次截图、对比图（若 Agent 生成） |
| 仓外 | 体积超大的成片 / 视频可放宣传仓，README 链回即可 |

详见 [`demos/promo/README.md`](../../demos/promo/README.md)。

---

## 2. 产品内旅程 / 移动体验（v9.28+）

### 2.1 真源与 Skill

1. 读 [`docs/DESIGN-SYSTEM.md`](../DESIGN-SYSTEM.md) — 弹窗脚栏、`gf-btn`、peach 成对明暗。  
2. `@goalflow-mobile-layout` — 改前改后对照 [`checklist.md`](../../.cursor/skills/goalflow-mobile-layout/references/checklist.md)（360px + 900px）。  
3. 行为与 copy 对齐 [`docs/spec/flows.md`](../spec/flows.md)（晨保持 vs 去调整、三块范围、MIT 唯一）。

### 2.2 人工评委：UX 审计 rubric

结构化检查表（证据：Story 截图 / URL / 代码行）：[`ux-audit-rubric.md`](./ux-audit-rubric.md)。  
可选 `@ux-audit-skill` 出矩阵，但 **落地与发版** 仍以探针 + verify 为准。

### 2.3 自动化评委：Story 套件 `mobile-journey-ux`

```powershell
node scripts/e2e/serve-once.cjs
.\scripts\goalflow-story-pack-run.ps1 -MobileOnly -Suite mobile-journey-ux
# 发版前可与 rhythm 合并跑：
.\scripts\goalflow-story-pack-run.ps1 -MobileOnly -Suite rhythm
```

套件定义：`scripts/qa/story-suites.json` → `mobile-journey-ux`。  
含 v9.28 专项 `story-journey-mobile-ux-v928.json`，以及 `mobile-go-plan` / `mobile-scope-dismiss`；套件另含晨晚 MIT 线、换预选、跨日拒交、移动捕捉等。

实现改动时：`@goalflow-engineering` + bump **八处** `?v=` + `verify-v928`（若触及旅程 copy/结构）。

---

## 3. 反 AI 味对外站（Taste vs 花叔）

| 维度 | `@design-taste-frontend` | `@huashu-design` |
|------|------------------------|------------------|
| 气质 | 反模板品牌站、实图、一屏一节、浏览器 **gate** | 中文产品向、三方向选型、多物料形态 |
| 范围 | 营销落地页、figma/x.ai 级 bar | PPT / 小红书 / App Store / 小程序稿 |
| 禁止 | 冒充实拍、shader 滥用非科技类 | 重写主 SPA `gf-` |

```text
@design-taste-frontend
重做 demos/08-kinfolk.html 的信息密度与摄影规则，跑 gate 前不要自称完成。
```

```text
@huashu-design
GoalFlow 对外介绍：先给三个视觉方向，再深化一个到 demos/promo/intro.html
```

主 App 若仅「减 AI 味」：只出 **`@critique` / `@better-interface` 评审意见**，改动必须映射现有 token，不走 Taste 全页重建。

---

## 4. 自动化：像不像、有没有坏

Leon 的 **并排对比图 + harness 打分** 与 GoalFlow **Story Pack** 同构：固定旅程、逐步截图、客观断言。

| Leon | GoalFlow |
|------|----------|
| 参考站相似度 % | `expect.probe`（时刻序、MIT、localStorage） |
| 每轮 still | `artifacts/story-pack/.../shots/*.png` |
| critic 循环 | 失败步 `REPORT.md`；可选第二 Agent 读 `index.html` 报告 |
| 探索临贴 | Playwright MCP（见 [`playwright-mcp-explore.md`](./playwright-mcp-explore.md)） |

**默认门禁**（不替代 Story）：

```powershell
node scripts/checks/run.cjs
node scripts/tests/run.cjs
```

**UI 旅程回归**（推荐发版前 `-MobileOnly` 或 `-DesktopOnly` 分跑）：

```powershell
.\scripts\goalflow-story-pack-run.ps1 -Suite smoke
.\scripts\goalflow-story-pack-run.ps1 -MobileOnly -Suite mobile-journey-ux -ShotMode failures
```

详表：[`ui-automation-workflow.md`](./ui-automation-workflow.md) §「与 Leon harness 对照」。

---

## 5. 相关文档

| 文档 | 内容 |
|------|------|
| [`ui-open-skills.md`](./ui-open-skills.md) | 各 @ skill 范围 |
| [`huashu-design-skill.md`](./huashu-design-skill.md) | 花叔专用 |
| [`agent-scenario-workflows.md`](./agent-scenario-workflows.md) | 新功能 / Bug 场景 |
| [`qa-pipeline.md`](./qa-pipeline.md) | 发版 QA + Story 嵌套 |