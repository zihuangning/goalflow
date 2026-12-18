# GoalFlow 设计系统

前缀 **`gf-`**（GoalFlow）。样式与 JS 令牌需保持同步。

**视觉方向（锁定）**：**Linear 工作台**（Inter 系、克制留白、弱面板感）。demos 回灌以 Things 极简间距为准。  
**废弃叙事**：River Observatory（衬线 + 金人文风）不再作为主应用方向；demos 可保留实验，主产品不混两套。

## 主题机制（主题 × 明暗）

默认主题 **`peach`（暖桃 · 小满）**；预览遗留 `linear` / `raycast` / `rpg`。**peach 必须有对立明暗**：light = demos 小满暖桃（`#F6EDE9` / `#D88E73`）；dark = 暖炭暗黑（炭底 + 桃点缀），禁止「略深米色」假深色。

- 两个独立维度：`<html data-theme="linear" data-mode="dark">`，存储键 `goalflow.theme` + `goalflow.mode`
- CSS：`:root` = 结构 token + `linear` dark；`[data-theme="x"]` 覆盖各主题 dark；`[data-theme="x"][data-mode="light"]` 覆盖各主题 light
- JS：`gf-tokens.js` 的 `THEMES[t].dark/.light`；桑基/导出/条形一律走 `PALETTE_UR` / `COLORS`，禁止硬编码 hex
- 切换：顶栏 `#themeSelect` / `#modeToggle`；资源 `?v=` 同步升级（CSS 与 `scripts/app-scripts.cjs` 清单中的全部脚本）
- light：gold 调深保对比；走查 SVG/导出是否仍写死深底金线

## 布局（三视图 · 非英雄卡）

参考 `demos/01-linear` / Things 极简：左侧 **52px `.rail`** + **230px `.side`** + `.main`（顶栏 + `.main-scroll`）。`body{overflow:hidden}`，仅主区滚动；≤900px 隐藏 rail/side，底部 `.mtab`。

**暖桃壳（`data-theme="peach"` · v8.37+）**：对照 `demos/today-lab/X-xiaoman-web-b.html`——隐藏 `.rail`，`.peach-topbar`（四视图 `data-nav`）+ `.peach-body` 栅格 **240｜1fr｜280**。左栏 v8.38：`renderPeachWorkflowBar` 项目卡（点卡片切项目、「规划树」进规划）；隐藏 `#sideHistory`/`#sideTree`（历史走仪式/回顾链）。正文：`#peachTodayPulse` 四格 + `#peachTodaySub` + MIT `peach-hero`（桌面）；v8.39 桌面 `#todaySlots.peach-slots` 分区 **执行清单 / 习惯** + `today-row--peach` 简行（⋯/🍅 保留）。时间流点击 `openPeachStreamSheet`（🍅/改时/⋯/勾完），禁止一点就完成。移动 ≤900px：E 式 `#todayMobileStream` 主屏时间轴 + `#peachExecAll` 收全量清单。仍用 `gf-btn` / `gf-input`。

**布局模式 API（v9.20）**：`GF_LAYOUT_BP`（mobile=900 / narrowDesk=1100）+ `layoutMode()` → `{ mobile, narrowDesk, peach, peachDesk, peachMobile, legacyToday }`。今日清单模板按模式拆：`todayExecShellHtml` / `todayExecOrderedRowsHtml` / `todayHabitsBlockHtml` / `wrapPeachExecAllHtml`，编排入口 `buildTodaySlotsMarkup`；侧栏与手机流共用 `buildPeachAsideModel` + `fillTodayMobileStream`。`legacyToday`（非 peach）仅主题预览遗留，勿再扩展。`isMobileLayout` / `isPeachMobile` 仍保留字面量断点供既有 verify/smoke。

**mobile.css 分区（v9.21）**：触屏基线与 ≤480 仍独立；所有 ≤900 规则收束为文末四处 `@media`——**壳 / 今日流 / 弹窗 / 画布**。新补丁写入对应分区，禁止再开 900 块。`verify-v921`。

**三视图**（`switchView`，记忆 `goalflow.view`）：

| 视图 | 容器 | 主内容 |
|------|------|--------|
| 今日 | `#view-today` | 问候/进度 · MIT pin · 今日清单；其余进 zone 折叠 |
| 规划 | `#view-plan` | 输入 / 树 / SMART 纵向堆叠 |
| 洞察 | `#view-insights` | 桑基 / 四象限等 |
| AI | `#view-ai` | 历史 / 配置 / SMART（可选第四栏） |

**MIT pin（v8.13+）**：Top1 钉住 + 番茄档位 + 得分折叠；清单内 ② 次重要高亮。英雄卡 / 执行栈已移除，勿再写回文档或 UI。

**Zone 折叠**：`#zoneStatus` / `#zoneAttention` / `#zoneFocus`（及 fold `goalflow.folds` / `goalflow.zone.*`）。简洁模式默认只留问候·MIT·清单。

## 组件目录（`gf-`）

| 路径 | 说明 |
|------|------|
| `assets/css/tokens.css` | CSS 变量 |
| `assets/css/base.css` | 页面壳、进入动效 |
| `assets/css/components/button.css` | `.gf-btn` |
| `assets/css/components/chip.css` | `.gf-chip`、进度条 |
| `assets/css/components/forms.css` | `.gf-input`、`.hint` |
| `assets/css/components/layout.css` | 顶栏、rail/side、视图壳（无英雄卡网格） |
| `assets/css/components/features.css` | 桑基、四象限、弹窗、今日行、`.gf-row` |
| `assets/js/gf-tokens.js` | `GoalFlowTheme` |

### 复用、层级、扩展

新界面先用上表 class 和下面的公共壳。缺的是变体时，给现有组件加修饰符或参数。

- **层级**：页面壳（`.rail` / `.side` / `.main`，或 peach 顶栏 + 栅格）→ 视图 → 分区或行 → 控件。弹窗是遮罩层，不嵌进滚动区冒充新页面。
- **扩展**：按钮走 `gf-btn--*` / `GoalFlowTheme.BTN.*`，节点走 `newNode`，主题走 `THEMES`，弹窗按钮走 `buttons`。同一交互只留一个实现，用参数区分，不复制一块再改。

### 公共 UI 壳（JS）

- **Modal**：`buildModalHtml` + `openModalMask` + `modalHeadHtml` / `modalFootHtml`；新弹窗禁止手写 `modal-head`。特例：`openSmart`（多轮重渲）、`openGlobalSearch`（`gs-bar`）只统一关闭行为。
- **脚栏强制靠右（v8.48）**：`.modal-foot` 必须 `justify-content: flex-end`；按钮组右对齐。组内：`ghost/取消` → 中性 → `primary` → `danger`（最右）。经 `modalFootHtml` 的 `buttons` 会自动排序；手写 `.modal-foot` 须自排。禁止脚栏默认贴左。
- **Fold**：`foldSectionHtml` / `<details class="fold">` + `goalflow.folds`
- **Empty**：`emptyStateHtml` / `.empty-state`
- **Row**：`rowChrome`（勾选 + 文案 + meta + ⋯）——今日/收件箱/本周重点（`button.rock-chip` 包内层 `.gf-row`）；树编辑器手写 DOM 但顺序对齐 gf-row；主导航图标用静态 `.gf-icon` SVG 或运行时 `gfIcon()`

## 按钮

```html
<button type="button" class="gf-btn">默认</button>
<button type="button" class="gf-btn gf-btn--primary">主操作</button>
<button type="button" class="gf-btn gf-btn--ghost">弱化</button>
<button type="button" class="gf-btn gf-btn--sm">小号</button>
```

JS 动态按钮优先 `GoalFlowTheme.BTN.*`。

## 快捷键

输入框 / 弹窗打开时全局快捷键不生效（Esc 除外）。

| 键 | 行为 |
|----|------|
| `1` / `2` / `3` / `4` | 今日 / 规划 / 洞察 / AI |
| `t` | 回今日 |
| `c` | 快速捕捉（收件箱） |
| `/` 或 `Ctrl/Cmd+K` | 全局搜索 |
| `Space` | 番茄进行中：暂停/继续 |
| `Esc` | 关闭当前 `.modal-mask` |

设置 → 关于 展示同表。

## 存储键规范

| 类别 | 前缀 / 键 | 用途 |
|------|-----------|------|
| **权威·数据** | `goalfocus.workflows.v2` | 项目树主键 |
| | `goalfocus.workflows.bak` | 每次 save 镜像 |
| | `goalfocus.meta.v1` | 回顾 / 执行 / prefs |
| | `goalfocus.v4` | 当前单树镜像 |
| | `goalfocus.snapshots.v1` | 滚动快照 |
| **权威·UI prefs** | `goalflow.theme` / `goalflow.mode` | 主题与明暗 |
| | `goalflow.view` / `goalflow.folds` / `goalflow.zone.*` | 视图与折叠 |
| | `goalflow.todayWfOnly` 等 | 其它界面偏好 |
| **遗留只读** | `goalfocus.workflows.v1`、`goalfocus.v3` | 加载回退，禁止新写 |
| **特例** | `gf_llm_key` / `gf_llm_base` | API Key / Chat Completions 根地址（本机，不进仓库/记忆） |

**禁止**新建第三套前缀。数据 = `goalfocus.*`，界面偏好 = `goalflow.*`。

## 颜色同步

改配色时三处同步：`tokens.css` ↔ `gf-tokens.js` ↔ 派生 `CAT`。  
内联 SVG/条形禁止硬编码 `#hex`。

## 单文件分发

```bash
node scripts/inline-bundle.mjs
```

输出 `dist/index-standalone.html`。开发多 script：`gf-tokens` → `gf-demos` →（`gf-model` → `gf-ui`）→ `app`，顺序由 `APP_SCRIPT_PARTS` 统一。
