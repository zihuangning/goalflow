# GoalFlow · 开源前端 UI Skills 安装索引

> 对照文章「实测 10 个前端 UI 生成开源 Skill」装入本仓。  
> **硬边界**：这些 Skill 只用于 `demos/`、宣传物料、实验页；**禁止**用来重写主 SPA 的 `gf-` 设计系统 / Linear·暖桃壳。主 App 仍走 `docs/DESIGN-SYSTEM.md` + `@goalflow-engineering` / `@goalflow-mobile-layout`。

触发：对话里 `@skill名`，或说「按某某 skill」。Skill **不会**自动全量加载。

---

## 安装位置

| 路径 | 作用 |
|------|------|
| `.cursor/skills/` | Cursor 项目 Skill（含 `uipro` 写出的 Pro Max 套件 + junction 镜像） |
| `.agents/skills/` | `npx skills` 规范安装目录（真源副本） |
| `skills-lock.json` | 可复现锁定（`npx skills experimental_install`） |

本机已有 **`@huashu-design`**（`~/.cursor/skills/huashu-design`）——即评论里说的国产花叔 Design，**优先**用于高保真原型 / PPT / 信息图。

恢复 / 更新：

```powershell
cd E:\selfwork\goalflow
npx skills experimental_install -y
uipro init --ai cursor --force   # 仅刷新 UI UX Pro Max 套件
# 若 .cursor/skills 缺 junction 镜像：
powershell -File scripts/dev/link-cursor-ui-skills.ps1
```

---

## 文章 10 项 ↔ 本仓状态

| # | 文章名 | 仓库 | 本仓状态 | 推荐触发 |
|---|--------|------|----------|----------|
| 1 | UI UX Pro Max | `nextlevelbuilder/ui-ux-pro-max-skill` | ✅ `.cursor/skills/ui-ux-pro-max`（及 brand/design/slides…） | `@ui-ux-pro-max` |
| 2 | Taste Skill（UI Craft） | `educlopez/ui-craft` | ✅ `.agents/skills/{craft,critique,polish,…}` + `ui-craft*` | `@craft` / `@critique` / `@harden` |
| 3 | oil-ui | `oil-oil/oil-ui` | ✅ `@oil-ui` | 多方案 + 截图迭代 |
| 4 | Impeccable | `pbakaus/impeccable` | ✅ `@impeccable` | 设计词汇 / 规范打磨 |
| 5 | ui-skills | `ibelick/ui-skills` | ✅ `@ui-skills-root`（路由层；内容用 `npx ui-skills get <slug>`） | 先 `@ui-skills-root` |
| 6 | taste-skill | `Leonxlnx/taste-skill` | ✅ `@design-taste-frontend`（约 35MB，含素材） | 反模板落地页 / 品牌站 |
| 7 | Premium Frontend Director | `AVL05/premium-frontend-director` | ✅ `@premium-frontend-director` | 结构化艺术指导 |
| 8 | jakubkrehel/skills | 同名 | ✅ `@better-ui` … `@better-writing` + `@better-interface` | 单维打磨 / 综合评审 |
| 9 | UI/UX Agent Skill System | `sergekostenchuk/ui-ux-agent-skill-system` | ✅ **精选 10 个**（见下）；未全量 68（含 SEO/运维） | `@webapp-ui-skill` / `@ux-audit-skill` |
| 10 | Open Design | `nexu-io/open-design` | ⏸ **未装入仓库**（体量大、偏自部署设计系统） | 需要时本机单独装 |

### #9 已装精选

`admin-ui-builder` · `concept-prototyper` · `design-critic-skill` · `editorial-quality-gate` · `existing-site-analyzer` · `senior-ui-ux-orchestrator` · `ui-ux-llm-product-architect` · `ux-audit-skill` · `ux-journey-architect` · `webapp-ui-skill`

### #10 可选本机安装（不进仓）

```powershell
npx skills add https://github.com/nexu-io/open-design -g -y --skill '*'
```

---

## 本仓怎么用（场景）

| 场景 | 组合 |
|------|------|
| `demos/today-lab` 新变体 / 营销 HTML | `@huashu-design` 或 `@design-taste-frontend` / `@oil-ui` |
| 已有 demo 丑、要打分纠偏 | `@craft` `@critique` `@polish` 或 `@better-interface` |
| 查风格/配色/字体参考 | `@ui-ux-pro-max` |
| 主 App `assets/css` / 今日页 | **只用** `DESIGN-SYSTEM` + `@goalflow-mobile-layout`；外部 skill 最多当「评审意见」，落地必须映射 `gf-` token |
| 无障碍 / 动效 / 文案 | `@better-accessibility` `@better-motion` `@better-writing`（改主 App 仍受 `10-frontend.mdc` 约束） |

---

## 勿用

- 用外部 skill **推 React/Vue/打包器** 进主路径  
- 用 taste / Pro Max **换掉 peach/linear token** 当默认壳  
- 把 Open Design / Agent Skill System 全量 68 技能无差别塞进每次对话（Token 爆炸）  
- 把 `design-taste-frontend` 的照片素材当用户真实产品图

---

## 维护

| 项 | 命令 / 路径 |
|----|-------------|
| 锁文件 | `skills-lock.json` |
| 镜像脚本 | `scripts/dev/link-cursor-ui-skills.ps1` |
| 用法入口 | 本文件 · [`project-skills-guide.md`](./project-skills-guide.md) §4.3 |
