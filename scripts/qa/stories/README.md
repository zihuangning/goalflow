# UI 探索 Story（产品旅程 · DOM 快照决策）

## 你的理解 = 本目录目标

Story 是**真实用户旅程**，例如：

1. **新建项目** → 检查今日指标是否正常（时刻排序、时间流前后关系、过滤与汇总是否一致）  
2. **开始一个番茄**（执行行或 hub MIT）  
3. **改叶子节点开始时间** → 清单序、时间流、刷新后 localStorage 仍对  

全量条数以 [`docs/qa/STORY-CATALOG.md`](../../../docs/qa/STORY-CATALOG.md) 和 `_catalog.json` 的 `runnableStoryFiles` 为准。
其中四条补的是真实路径，而不只是入口：粘贴多层目标（`story-journey-plan-paste-tree`）、搜索未排任务并排进今天（`story-journey-promote-backlog-today`）、收窄项目时段后再排新任务（`story-journey-project-settings-capacity`）、改期后从设置快照恢复两个项目（`story-journey-snapshot-restore`）。套件 `real-flows`。今日「换一批」在桌面执行清单的 MIT 行，以及移动时间流标题旁；晨计划「换一个」仍是另一条路径。
直接维护本目录的 Story JSON 和 `_catalog.json`，运行 `node scripts/qa/validate-stories.cjs`。旧 `sync-backlog-stories.cjs` 会用早期定义覆盖现有步骤和目录，不用于当前全量包。

与 `scripts/qa/scenarios/*.json` 区分：**scenarios** 描述 Node `flow-*.cjs` 逻辑旅程；**stories** 描述浏览器 UI 点击/填入。

## 原则

1. **路径固化**：`action.locator` / `setTime` / `reload` 与 E2E spec 同源。  
2. **AI / 报告以 DOM 为准**：每步 `dom/*-before|after.json`（a11y + 探针）。  
3. **业务断言用 `expect.probe`**：时刻数组、`streamOrder`、`pomoBarVisible`、`workflowCountMin` 等（见 `story-probes.cjs`）。
4. **先到页面再操作**：`goto` 会重置抽屉。移动端先打开抽屉或对应设置分组，再点实际可见的控件；跨日测试用 `fixed-noon` 和 `syncTomorrowMitForMorning` 推进浏览器时钟。

### v9.01+ 增补清单（同一能力多入口 / Peach 藏 DOM）

改 **toggle、弹窗替代折叠区、抽屉手势** 时，至少补一类 Story（见 `verify-v902`）：

| 模式 | 代表 Story |
|------|------------|
| 同一入口连点 toggle | `story-t03-hub-toggle` |
| 桌面旅程条或移动时间流进汇总，页内返回 | `story-journey-journey-hub-link` |
| 不同入口同一能力 | `story-t03-nav-today-hub-exit`、`story-t04-hub-top-back-exec`、`story-t03-hub-mobile-summary-toggle` |
| hub 内动作退出子页 | `story-t11-hub-thub-filter-exit` |
| 移动抽屉不误触 | `story-t03-hub-drawer-stays-open` |
| Peach 关注 → `smartModal`（空/有数据/简洁模式） | `story-journey-attention-full`、`story-journey-attention-inbox-seeded`、`story-journey-simple-mode-attention` |

### v9.03 增补（项目设置 / 捕捉→关注）

| 模式 | 代表 Story |
|------|------------|
| 项目保存/取消关 `#workflowMetaModal` | `story-journey-project-edit-save-close`、`story-journey-project-edit-cancel-close` |
| 重分解确认取消 vs 确认后关弹窗 | `story-journey-project-ai-redo-cancel`、`story-journey-project-ai-redo-closes-modal` |
| 无 Key → `smartModal` 配 Key | `story-journey-project-ai-redo-no-key`（脚本 `clearLLMKey`） |
| 删除项目确认取消 | `story-journey-delete-project-confirm-cancel` |
| 侧栏 `#sideTodayHub` 连点 toggle | `story-t03-side-hub-double-click` |
| 捕捉后进全量关注 | `story-journey-capture-then-attention`、`story-journey-peach-inbox-preview-click` |

登记守卫：`verify-v903.cjs`。

## 字段摘要

| 字段 | 说明 |
|------|------|
| `domain` | `journey`（默认）或 `shell-matrix` |
| `boot` | `e2e-quiet` / `schedule-fixture` / `story-single-wf` … |
| `steps[].action.type` | `click` `fill` `select` `setTime` `reload` `wait` `press` `script` `advanceClock` `backup` |
| `steps[].outcome` | 用用户语言描述业务结果，必须有 `expect`；仅等待、打开入口、准备数据不计。`-Suite journeys` 自动选取含该字段的场景 |
| `steps[].keyframe` / `focus` | `true` 单独保留表单草稿或预览等关键帧；`focus` 指定结果区域的可见 CSS 选择器。默认 `key` 拍结果、关键帧和失败现场 |
| `steps[].expect` | `visibleText: {selector, contains}`、`inputValue: {selector, equals}`、`workflowOrder`、`pendingAction: {text, wfId}`；跨项目任务一律按 `wfId` + `nodeId` 验证 |
| `steps[].expect.probe` | 指标探针（见 `story-probes.cjs`）；晚总结可断言 `goodThingsToday` / `dayNoteContains` / `dayNoteNotContains` / `tomorrowMit*` |

## 套件回归（smoke / fill-enrich / mobile-journey-ux / ai / pomo）

定义见 [`../story-suites.json`](../story-suites.json)。环境变量 `GF_STORY_SUITE` 或 `--suite=`。

```powershell
.\scripts\goalflow-story-pack-run.ps1 -DesktopOnly -Suite smoke
node scripts/qa/story-pack-run.cjs --desktop-only --suite=fill-enrich
```

工作流总览：[`docs/dev/ui-automation-workflow.md`](../../docs/dev/ui-automation-workflow.md)。

## 用例 → Story 脚手架

```powershell
node scripts/qa/scaffold-story.cjs --brief scripts/qa/templates/story-brief.example.json --write
node scripts/qa/validate-stories.cjs   # 写入后需手动加入 _catalog.json runnableStoryFiles
```

Story `boot` 可含 `llm-stub`（注入占位 Key/模型，不请求真实 API）或 `storage-preset:<id>`（见 `scripts/e2e/fixtures/storage-presets/`）。

## 一键 Story Pack（全量 + 截图 + 报告）

```powershell
.\scripts\goalflow-story-pack-run.ps1
# 仅桌面（更快）：
.\scripts\goalflow-story-pack-run.ps1 -DesktopOnly
```

产物：`artifacts/story-pack/<runId>/`

- `index.html` / `REPORT.md` — 按用户目标汇总，区分业务验证、辅助检查、失败和未跑完；`COVERAGE.json` 为对应数据
- `steps.html` — 按场景序号定位每端的步骤、截图和探针详情
- `shots/` — **全部 PNG 同一文件夹**（如 `移动端_007_进入汇总_第02步_点击汇总_000019_操作后.png`；compact 模式复用同一旅程相邻的相同画面）
- `desktop|mobile/001-story-xxx/` — 仅 `story.meta.json` · `step-*-metrics.json`（**不再**放 `step-01-before.png`）
- 根目录 `SHOTS-INDEX.json` — 截图路径清单（按 ordinal 排序）

## 手动 / 分步

```powershell
node scripts/e2e/serve-once.cjs
$env:GF_STORY_PACK_ROOT='E:\selfwork\goalflow\artifacts\story-pack\manual'
$env:GF_STORY_CAPTURE='1'
cd scripts/e2e
npx playwright test --config playwright.story-explore.config.cjs --project=desktop
node ../../qa/generate-story-pack-report.cjs --dir $env:GF_STORY_PACK_ROOT
```

校验：`node scripts/qa/validate-stories.cjs`