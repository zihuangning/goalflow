# Kubai Icons · GoalFlow 落地计划（A→B→C，不做 D）

> 真源约束：[`ui-open-skills.md`](./ui-open-skills.md) §全局硬边界 · [`DESIGN-SYSTEM.md`](../DESIGN-SYSTEM.md)

## 阶段概览

| 阶段 | 内容 | 状态 |
|------|------|------|
| **A** | Skill + 语义缺口表 + 静态 SVG 入库 | ✅ 本仓 |
| **B** | `demos/kubai-icons-lab.html` 暖桃 token + 线稿 + 轻量 hover | ✅ |
| **C** | 主 App `gfIcon()` 默认 Kubai 线稿（底栏 6 枚）| ✅ v8.79 |
| **D** | 全站 kubai 分层动态 / 三色动效体系 | ❌ 明确不做 |

## A · Skill 与仓库策略

```powershell
# 本机 Agent 用（体积大，默认不提交 git）
git clone --depth 1 https://github.com/kubai087/kubai-icons.git .cursor/skills/kubai-icons
```

- **Cursor**：对话可 `@kubai-icons` / 读 `styles/line/SKILL.md` 搜名、导出。
- **勿 `git submodule add`**：索引里若出现 `160000` 却无 `.gitmodules`，`git submodule status` 与 `ocr review` 等工作区快照会失败；应从索引移除 gitlink 并 `.gitignore` 该目录（本仓已处理）。
- **运行时**：主 SPA **不**依赖 npm / 无头 Chrome；静态线稿来自 `kubai-icons-static` CDN 抓取或 jsDelivr，落盘 `assets/icons/kubai-line/`。
- **同步内联**：`node scripts/dev/kubai-line-paths-snippet.cjs` → 粘贴到 `GF_KUBAI_LINE_INNER`。

## 语义缺口表（主导航 + 近期候选）

| GoalFlow 语义 | `gfIcon` 键 | Kubai line 名 | 备注 |
|---------------|-------------|---------------|------|
| 今日 / 当下 | `today` | `sun` | 可改用 `calendar-days` 若更偏「日历」 |
| 规划 / 靶心 | `plan` | `target` | |
| 洞察 / 数据 | `insights` | `chart-bar` | |
| AI 助手 | `ai` | `sparkles` | |
| 快速捕获 | `capture` | `zap` | |
| 更多 | `more` | `more-horizontal` | |
| 侧栏项目（待） | — | `folder` | 树编辑器仍用内联 SVG |
| 晨晚闹钟（待） | — | `alarm-clock` / `moon` | `#todayAlarmBar` |
| 复盘清单（待） | — | `clipboard-check` | |
| 桑基 / 河流（待） | — | `git-branch` 或保留自定义 | 图形语义特殊 |
| 设置（待） | — | `settings` | |
| 导出备份（待） | — | `download` | |
| 搜索（待） | — | `search` | |
| 番茄钟（待） | — | `timer` | |
| 四象限（待） | — | `layout-grid` | |
| 精力 / 带宽（待） | — | `gauge` | |
| 收件箱（待） | — | `inbox` | |
| 删除危险（待） | — | `trash` | 弹窗保留 emoji 亦可 |
| 完成勾选（待） | — | `circle-check` | 与 `gf-row-check` 协调 |

在 [icons.kubai.design](https://icons.kubai.design/icons/) 按英文 kebab 名搜索；`icons-line/*.json` 在 Skill 克隆目录。

## B · Demo 实验室

- 入口：`demos/kubai-icons-lab.html`（链自 `demos/today-lab/index.html`）。
- 内容：peach 暖色 token、6 枚主导航对照、CDN 线稿 + `prefers-reduced-motion` 安全 hover。
- **禁止**：在 demo 里重写主 SPA 壳或引入 React 主路径。

## C · 主 App 接入

- `gfIcon(name)` 默认走 `GF_KUBAI_LINE_INNER`；`gfIcon(name, { legacy: true })` 回退旧 path。
- 类名：`.gf-icon--kubai`（可选轻 hover，见 `features.css`）。
- 改 `gf-model.js` 须 bump `index.html` **六处** `?v=`。

## D · 不做清单

- 不把 `src/engine.js` 分层动态引擎接入 `index.html`。
- 不把全站色板换成 kubai 默认蓝 `#5393FF`。
- 不为每个图标上 `motion.mjs` 悬停（仅 demo 可试 CDN）。

## 许可

- 图标 SVG：**MIT**（`kubai-icons-static`）。
- Skill 源码：**Kubai Icons License**（source-available），仅开发机 `.cursor/skills/kubai-icons`，勿当业务依赖打包进仓。