# 花叔 Design（huashu-design）Skill 用法

> 开源仓库：[alchaincyf/huashu-design](https://github.com/alchaincyf/huashu-design)（MIT，v3.5）  
> 库真源：`E:\selfwork\skills-library\skills\huashu-design\`  
> Agent 发现目录：`%USERPROFILE%\.cursor\skills\huashu-design\`、`%USERPROFILE%\.qoder\skills\huashu-design\`（SkillManager junction）  
> 安装日期：2026-11-27 · 校验：`SKILL.md` + `references/` `assets/` `scripts/` `demos/` 齐全（约 496 文件）

把整套设计流程装进 Cursor / Qoder：一句话需求 → 三方向初稿 → 选定后交付可点原型 / PPT / 信息图 / 动画 / 小红书图 / App Store 图 / 微信小程序稿。

**本仓边界**：GoalFlow 主 App（`gf-` 设计系统）仍走 `docs/DESIGN-SYSTEM.md` + `@goalflow-engineering`。本 skill 适合 **demos/、营销页、对外原型、宣传物料**；不要拿它重写主 SPA 架构。

---

## 1. 安装与自检

### 推荐命令

```powershell
# 先确认中央库已有该 skill，再部署到 Agent 发现目录
& "$env:USERPROFILE\.skills-manager\bin\skills-manager-cli.exe" skills deploy huashu-design --agent cursor
& "$env:USERPROFILE\.skills-manager\bin\skills-manager-cli.exe" skills deploy huashu-design --agent qoder
```

若库里还没有这份 skill，再装进中央库后部署，不要直接往 `~/.cursor/skills` 或 `~/.qoder/skills` 克隆一份平行副本。

### 装完必查

目录里必须有：

| 项 | 作用 |
|----|------|
| `SKILL.md` | 主流程与窄桥规则 |
| `references/` | 模块手册、风格库、品牌协议 |
| `assets/` | 风格样张等 |
| `scripts/` | learn / lint / polish / 导出 |
| `demos/` | 示例 |

只有一个孤零零的 `SKILL.md` = skills CLI ≤1.5.15 子目录不同步 bug → `npm i -g skills@latest` 后重装，或走 `git clone`。

### 本机环境（可选增强）

| 工具 | 用途 |
|------|------|
| Python 3 | `scripts/*.py`（learn / lint / polish / 导出） |
| ffmpeg | 动画导出 MP4 / GIF + BGM |
| Playwright（Python） | 浏览器截图与体检；缺了会提示安装 |

本机已有：Python 3.13、ffmpeg 9。首次跑体检若缺 Playwright，按脚本提示安装即可。

外观账本与品味档案落在本机 `~/.huashu-design/`（不上传）。

---

## 2. 在 Cursor 里怎么用

1. 新开对话（或本对话）**@ 引用** `huashu-design`，或直接说触发词。
2. Agent 应先读本 skill 的 `SKILL.md`，再按任务打开对应模块手册。
3. **硬规矩：先出三个方向真实初稿 → 你选 → 再深化。** 写了「就要苹果风」也只收窄范围，三版照出。
4. 涉及真实品牌时，会走品牌资产五步 → `brand-spec.md`，禁止凭记忆瞎猜品牌色。
5. 交付前应跑打磨 / lint；动画导出依赖 ffmpeg。

### 触发词（节选）

做原型 · App 原型 · 微信小程序 · App Store 宣传图 · PPT / 幻灯片 · 动画 · 信息图 · 小红书 · UI mockup · 导出 MP4/GIF · 设计评审

### 提示词模板

```text
@huashu-design
帮我做……（说清媒介：App 原型 / 竖版信息图 / PPT / 15 秒片头 / 小红书一组 / 商店图 / 小程序）
目标用户 / 使用场景：……
必须包含：……
风格倾向（可选）：清爽 / 深色 / 东亚印刷感……（仍要三方向）
先给我三个方向选，选定后再往下做。
```

### 示例（可直接复制）

**竖版信息图**

```text
@huashu-design
明年春天云南 7 天（昆明进大理出），做一张竖版信息图：每天行程、住宿、吃什么、注意事项一张讲清，存手机用。风格清爽，别旅行社广告风。先出三个方向。
```

**可点击 App 原型**

```text
@huashu-design
做记账 App 原型：记一笔、月度账单、分类统计、预算提醒；记一笔必须两步内完成。4 个核心屏幕，要能真点击切换。先三方向。
```

**片头动画**

```text
@huashu-design
做 15 秒片头：黑底终端打字，最后亮出账号名；导出 MP4 并配 BGM。先三方向。
```

**微信小程序稿（v3.5）**

```text
@huashu-design
按 2026-11 微信规格做小程序设计稿（胶囊、导航栏、tabBar、5:4 转发卡），定稿导出交付包，方便交给 WorkBuddy 做成真小程序。先三方向。
```

---

## 3. 能出什么

| 能力 | 交付 | 备注 |
|------|------|------|
| App / Web 原型 | 单文件 HTML，可点；App 可带 iPhone 机身框 | 非生产级后端系统 |
| PPT / 路演 | HTML deck + 可编辑 PPTX | |
| 动画 | MP4 / GIF + BGM | 需 ffmpeg |
| 信息图 / 可视化 | PDF、高分 PNG | 印刷排版口径 |
| 小红书图文 | 3:4 一组，8 套范式 | 自带切图与体检 |
| App Store 图 | 1320×2868，连幅切张 | |
| 微信小程序 | 按现行规格；可导出交付包 | v3.5 |
| 设计评审 | 多维度打分 + 可操作修复 | |

**不适用**：生产级 Web App、SEO 站、必须后端权威状态的系统（与 GoalFlow 主路径一致：原型可用本 skill，业务实现仍走本仓工程技能）。

---

## 4. 核心机制（用时心里有数）

1. **三方向门**：最佳设计师假设 / 同媒介获奖参照 / 秒数轮盘（风格库随机）→ 六个候选挑三版真稿给你选。
2. **风格库约 92 种**：网页 / PPT / 信息图 / App / 中文与东亚 / 小红书；样张纯 CSS，不依赖生图。
3. **不许做清单**：紫渐变、emoji 当图标、圆角卡+左边条、SVG 画人脸、Inter 当标题字等 AI 味特征。
4. **外观账本**：交付记入本机，下个项目主动避开撞脸。
5. **Gate 文件**：如 `direction-approved.md`、`brand-spec.md`、`polish-log.md`——没有文件 ≈ 环节没做。

脚本入口（`$HD` = skill 根目录）：

```powershell
$HD = "E:\selfwork\skills-library\skills\huashu-design"
python "$HD\scripts\learn.py" <主题词>
python "$HD\scripts\design_lint.py" ledger
python "$HD\scripts\capabilities.py"
```

---

## 5. 更新

```powershell
# 更新中央库中的副本，再让 SkillManager 同步部署
& "$env:USERPROFILE\.skills-manager\bin\skills-manager-cli.exe" skills update huashu-design
```

---

## 6. 与本仓其他设计入口对照

| 场景 | 用 |
|------|----|
| GoalFlow 主 App UI / CSS / 弹窗 | `10-frontend.mdc` + `DESIGN-SYSTEM.md` + `@goalflow-engineering` |
| `demos/` 风格壳、对外 HTML 原型、宣传片 / PPT / 信息图 | **`@huashu-design`**（本文） |
| 信息架构评审 | `@bmad-ux`（真源仍是 PRODUCT-FLOW） |
| 项目 Skill 总表 | [`project-skills-guide.md`](./project-skills-guide.md) |

教程（官方）：[YouTube · 花叔上手](https://www.youtube.com/watch?v=m-_BlUdcIvw)
