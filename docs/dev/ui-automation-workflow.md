# UI 自动化工作流（Playwright + Story）

对标「AI 测试平台 + Playwright + 视觉 Agent」思路，GoalFlow **不引入 Midscene.js**（纯 DOM SPA），用 **声明式 Story（click / fill）+ 探针 + Playwright** 做可重复的「探索 → 试跑 → 沉淀 → 套件回归」。

需求到回归的默认顺序：

1. `@goalflow-test-case-generator` 出可评审用例，人审。  
2. `@goalflow-ui-explore` 用 Playwright CLI 打开本地静态服，按 snapshot 探路并留证。  
3. 走通的 UI 旅程固化为 Story（必要时补 E2E spec）。  
4. 回归只跑 Story Pack / `tests/run.cjs` / 可选 E2E，不调模型。

**发版矩阵与知行仓迁移对照**：见 [`qa-pipeline.md`](./qa-pipeline.md)。  
**CLI 探索与固化**：`@goalflow-ui-explore`。  
**对话内短摸底（MCP）**：见 [`playwright-mcp-explore.md`](./playwright-mcp-explore.md)。同一会话不要混用 CLI 与 MCP。

---

## 选型：我要「自动填表 + 截图」用哪条？

| 你要什么 | 用什么 | 一条命令（PowerShell，仓库根） |
|----------|--------|--------------------------------|
| **可重复用户旅程**：逐步 `click` / `fill` / `setTime`，中文连续截图 + 探针断言 | **Story Pack**（首选） | `.\scripts\goalflow-story-pack-run.ps1 -DesktopOnly -Suite smoke` |
| 同上，只跑「要打字改数据」的子集 | Story Pack + `fill-enrich` 套件 | `node scripts/qa/story-pack-run.cjs --desktop-only --suite=fill-enrich` |
| 同上，并入发版 QA 报告 | QA 流水线嵌 Story Pack | `.\scripts\goalflow-qa-run.ps1 -StoryPackDesktopOnly -StoryPackSuite smoke` |
| **按已审用例探路并固化 Story** | **Playwright CLI** + `@goalflow-ui-explore` | 先 `node scripts/e2e/serve-once.cjs`，再 `npx --yes @playwright/cli@latest open "http://127.0.0.1:4173/index.html?nocache=<当前?v=>#/today"` |
| **边聊边点**、临时摸底、给人看一屏 | **Playwright MCP** | 先 `node scripts/e2e/serve-once.cjs`，对话里让 Agent 用 MCP `browser_snapshot` → `fill` → `browser_take_screenshot` |
| **五视图只读**：枚举按钮/输入框 + 每 hash 一张全页图（**不会**自动填表乱点） | `playwright.explore.config.cjs` | 见下文 [§ 探索 Playwright（非 Story Pack）](#探索-playwright非-story-pack) |
| **调试 Story 路径**：逐步 a11y/DOM 落盘（截图可选） | `playwright.story-explore.config.cjs` | 见下文 § 探索 Playwright |
| **固定双视口回归**（`*.spec.cjs` 断言，非 Story JSON） | 第 5 层 E2E | `$env:GF_E2E='1'; node scripts/e2e/run.cjs` 或 `.\scripts\goalflow-qa-run.ps1 -E2e` |
| **外站**填表下单 | Skyvern | [`skyvern-external-flows.md`](./skyvern-external-flows.md) |
| **后端 + 前端 + 云同步 HTTP 日志 + Story 填表截图** | 全栈联调 | [`fullstack-test.md`](./fullstack-test.md) → `.\scripts\goalflow-fullstack-test.ps1` |

**共同前置（本仓 SPA）**：不要用裸 `file://`。先起静态服：

```powershell
node scripts/e2e/serve-once.cjs
# 默认 http://127.0.0.1:4173/index.html
# 探索时建议带与 index 一致的 ?nocache=<当前?v=> 或硬刷新，避免旧脚本
```

---

## Story Pack：自动填表 + 截图（主路径）

Story 定义在 `scripts/qa/stories/*.json`：`steps[].action.type` 含 `click` `fill` `setTime` `press` `script` 等；断言用 `expect.probe`（见 `story-probes.cjs`）。与 Node `flow-*.cjs` 的 `scripts/qa/scenarios/*.json` **不是同一套**。

### 常用命令

```powershell
# 套件 smoke（条数见 scripts/qa/story-suites.json，比跑全 catalog 快）
.\scripts\goalflow-story-pack-run.ps1 -DesktopOnly -Suite smoke

# 填入 / 改数据类旅程
node scripts/qa/story-pack-run.cjs --desktop-only --suite=fill-enrich

# 全量 catalog（desktop + mobile，耗时长）
.\scripts\goalflow-story-pack-run.ps1

# 只跑声明了用户结果的旅程，自动排除单纯入口检查
.\scripts\goalflow-story-pack-run.ps1 -Suite journeys

# 其它套件：ai / pomo / full（环境变量 GF_STORY_SUITE 或 --suite=）
.\scripts\goalflow-story-pack-run.ps1 -DesktopOnly -Suite ai

# 日常回归：只在失败时拍现场；逐帧排查：每步前后都留图
.\scripts\goalflow-story-pack-run.ps1 -Suite smoke -ShotMode failures
.\scripts\goalflow-story-pack-run.ps1 -MobileOnly -Suite pomo -ShotMode full
```

截图模式也可用 `--shot-mode=key|compact|failures|full` 或 `GF_STORY_SHOT_MODE`。默认 `key` 只拍业务结果、明确标注的关键画面和失败现场；有 `focus` 时截取指定区域，失败时保留整个视口。`compact` 实拍操作前后，同一旅程内复用连续字节相同的 PNG。`failures` 仅留失败图。所有模式执行相同断言，截图异常单列并使本轮返回非零。

例如「晚总结 · 未完成改期」：打开晚总结 → 点改期 → 输入「下周」 → 确认 → 刷新。两次核对 `wfA / t09` 的 `deadlineDate` 为下周日零点，不依赖界面显示的相对日期文案。报告中的「已执行（无结果断言）」表示只完成操作，关键提交须补 `expect` 和 `outcome`。

### 产物（看图用 `index.html`）

目录：`artifacts/story-pack/<runId>/`（`LATEST_RUN_ID.txt` 指向最近一次）

| 路径 | 含义 |
|------|------|
| `index.html` / `COVERAGE.json` | 跨端按场景去重，先列失败、未跑完和待补路径，再按用户目标看结果和关键画面。数字是本次所选场景数，不是全产品覆盖率 |
| `steps.html` | 分端逐步查看操作、画面和断言详情 |
| `REPORT.md` / `EXPECT-ACTUAL.json` | 失败原因、期望 vs 实际 |
| `shots/*.png` | 如 `移动端_019_晚总结-未完成改期_第04步_确认改期_000123_操作后.png` |
| `SHOTS-INDEX.json` | 按图片序号索引；`references` 保留该图对应的所有步骤、阶段和时间 |
| `METRICS-SUMMARY.json` | 实存图数、复用次数、各视口失败步数与截图异常数 |

嵌入 QA 流水线时根目录为 `artifacts/goalflow-qa/<runId>/story-pack/`。

### 从用例到 Story

```powershell
node scripts/qa/scaffold-story.cjs --brief scripts/qa/templates/story-brief.example.json --write
node scripts/qa/validate-stories.cjs
# 新文件须手动加入 scripts/qa/stories/_catalog.json → runnableStoryFiles
```

探索会话 → brief：`scripts/qa/explore-briefs/`（模板 [`TEMPLATE.md`](../../scripts/qa/explore-briefs/TEMPLATE.md)，实例见 `2026-12-11-explore-session.md`）。

### Story `boot` 与 localStorage 预设

| boot | 含义 |
|------|------|
| `e2e-quiet` | 关晨晚仪式 / onboarded |
| `schedule-fixture` / `rank-repack-fixture` | 排程夹具 |
| `llm-stub` | 占位 Key/模型，不调真实 API |
| `storage-preset:<id>` | `scripts/e2e/fixtures/storage-presets/<id>.json` |

字段与增补清单：[`scripts/qa/stories/README.md`](../../scripts/qa/stories/README.md)。

### 手动分步（等同 pack 内核，自定输出目录）

```powershell
node scripts/e2e/serve-once.cjs
$env:GF_STORY_PACK_ROOT='E:\selfwork\goalflow\artifacts\story-pack\manual'
$env:GF_STORY_CAPTURE='1'
cd scripts/e2e
$env:GF_BASE_URL='http://127.0.0.1:4173'
npx playwright test --config playwright.story-explore.config.cjs --project=desktop
node ../../qa/generate-story-pack-report.cjs --dir $env:GF_STORY_PACK_ROOT
```

---

## 探索 Playwright（非 Story Pack）

与 **Story Pack 一键报告** 不同：下列配置偏 **摸底 / DOM 归档**，不等价于发版硬门禁。

### 五视图控件清单 + 每视图截图（不自动填表）

```powershell
node scripts/e2e/serve-once.cjs
cd scripts/e2e
$env:GF_BASE_URL='http://127.0.0.1:4173'
npx playwright test --config playwright.explore.config.cjs --project=desktop
```

产出：`scripts/e2e/artifacts/explore-interactives/desktop|mobile/*.png`、`inventory.json`。

### Story 路径 + 逐步 DOM（AI 审阅用 `--ai-dom`）

```powershell
node scripts/e2e/serve-once.cjs
cd scripts/e2e
$env:GF_BASE_URL='http://127.0.0.1:4173'
npx playwright test --config playwright.story-explore.config.cjs --project=desktop
node tools/analyze-explore.cjs --dir artifacts/story-explore/desktop --ai-dom
```

移动视口：同上命令 `--project=mobile`。

### CLI 探索（编码 Agent 默认）

按已审用例走长流程、要落 brief 和 Story 时用 Playwright CLI。步骤与禁令见 `@goalflow-ui-explore`。先起 `serve-once`，URL 带当前 `?nocache=`，boot 与 Story 一致。快照和截图落到 `artifacts/ui-explore/`。

### MCP 探索五视图

短摸底、要盯控制台时用。无仓库「一条命令」；在 Cursor 中对 Agent 说明目标 URL（`#/today` … `#/ai`）。工具链见 [`playwright-mcp-explore.md`](./playwright-mcp-explore.md) §3。同一会话不要再开 CLI。

---

## 与 QA 流水线、逻辑测试的分工

| 层 | 命令 | 是否填表+截图 |
|----|------|----------------|
| 日常门禁 | `node scripts/tests/run.cjs --with-checks` | 否（Node 逻辑 + verify/smoke） |
| 发版一键 + 矩阵 | `.\scripts\goalflow-qa-run.ps1` | 可选 `-E2e`；可选 `-StoryPackDesktopOnly [-StoryPackSuite smoke] [-StoryPackStrict]` |
| UI 旅程报告 | `goalflow-story-pack-run.ps1` | **是** |

读报告：`artifacts/goalflow-qa/<runId>/qa-report.md`。

---

## 与 Leon Cook harness 对照（并排对比 + 打分）

[Leon Lin Cook](https://github.com/Leonxlnx/cook) / Taste 工作流里的 **参考图目标、质量数字、异模型评委、每轮 still** 与 Story Pack **同构**，差异在「评什么」：

| Cook / 视觉 harness | GoalFlow Story Pack |
|---------------------|---------------------|
| 与参考站的构图/材质相似度 | **用户旅程**是否仍成立（时刻序、MIT、localStorage、仪式开关） |
| `cook/` 文件夹轮次截图 | `artifacts/story-pack/<runId>/shots/*.png` |
| 独立 critic 上下文 | `expect.probe` + `REPORT.md`；人工 rubric 见 [`ux-audit-rubric.md`](./ux-audit-rubric.md) |
| MCP 浏览器探索参考站 | [`playwright-mcp-explore.md`](./playwright-mcp-explore.md)（摸底，非门禁） |

**分工**：主 SPA / 今日旅程 → **本页 Story 为主**；`demos/promo` 画廊页 → Cook + Taste（见 [`ui-design-workflows.md`](./ui-design-workflows.md)）。移动 UX 回归套件：

```powershell
.\scripts\goalflow-story-pack-run.ps1 -MobileOnly -Suite mobile-journey-ux
```

---

## 明确不做（默认路径）

- **Midscene** 视觉点击、无审阅的 LLM 直写 `.spec.cjs` 入主门禁  
- 回归阶段让模型重新点页面；定位漂移走 heal，再跑脚本  
- 同一探索会话混用 Playwright CLI 与 MCP  
- **Patrol / 真机 AI 目录**（知行仓 Flutter 栈，未迁入）  
- **Go `cmd/apitest` YAML**（未编入本仓；API 测 `server` 侧 `go test` + `curl`，见 [`goalflow-api.md`](./goalflow-api.md)）