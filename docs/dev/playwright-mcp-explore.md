# Playwright MCP 探索性测试（对话内点填截图）

GoalFlow **默认门禁不跑**这层。MCP 只用于对话里短摸底、盯控制台或网络。按已审用例走长流程并固化 Story，改走 `@goalflow-ui-explore` 的 Playwright CLI。固定回归仍用 Story Pack 与 `scripts/e2e/*.spec.cjs`（CI 可选 `GF_E2E=1`）。

**可重复的自动填表 + 每步截图**请用 **Story Pack**（`goalflow-story-pack-run.ps1`）。选型表见 [`ui-automation-workflow.md`](./ui-automation-workflow.md)。同一会话不要混用 MCP 与 CLI。探索结论沉淀为 Story 仍走该文档流程。

| 测什么 | 用什么 |
|--------|--------|
| 本仓 `127.0.0.1:4173` SPA | **Playwright**（MCP / Story / E2E） |
| **外站**填表、下单、取数 + 工作流/录像 | **[Skyvern](https://www.skyvern.com)** → [`skyvern-external-flows.md`](./skyvern-external-flows.md) |

## 1. 安装 / 启用（Cursor）

当前会话里动态工具命名空间 **`plugin-ecc-playwright`** 状态为 `ready` 时，**已可用**，无需再配 `mcp.json`。

**推荐：微软官方 Playwright MCP（stdio，无需浏览器扩展）**

1. **Cursor → Settings → MCP**：在 `~/.cursor/mcp.json` 增加（或 **Settings → Plugins** 搜索 **Playwright** 安装官方插件）：
   ```json
   "playwright": {
     "command": "npx",
     "args": ["-y", "@playwright/mcp@latest"]
   }
   ```
2. 保存后 **Reload Window**，MCP 列表应出现 `playwright`（由 Cursor 启动本地浏览器，不是 ECC 扩展桥）。
3. 首次若缺浏览器二进制，在终端执行：
   ```powershell
   cd e:\selfwork\goalflow\scripts\e2e
   npm install --no-audit --no-fund
   npx playwright install chromium
   ```

文档：[playwright-mcp](https://github.com/microsoft/playwright-mcp) · 仓库说明：[playwright#playwright-mcp](https://github.com/microsoft/playwright/tree/main#playwright-mcp)

**可选（旧 ECC 桥接）**：若仍看到 `plugin-ecc-playwright` 且报 **Extension connection timeout**，需装 **[Playwright MCP Bridge 扩展](https://github.com/microsoft/playwright-mcp/blob/main/packages/extension/README.md)**；与上面 stdio 版二选一即可，GoalFlow 探索优先用 **`playwright`**。

## 2. 本地先起静态服

MCP 要访问页面，需可打开的 URL（不要用裸 `file://`，与 E2E 一致）。**避免命中旧缓存脚本**：URL 带与 `index.html` 一致的版本，例如 `http://127.0.0.1:4173/index.html?nocache=8.97#/today`，或硬刷新后再探索。

```powershell
cd e:\selfwork\goalflow
node scripts/e2e/serve-once.cjs
# 默认 http://127.0.0.1:4173/index.html
```

或：

```powershell
$env:GF_E2E='1'; node scripts/e2e/run.cjs
```

（全量 E2E 会先起服再跑 spec；探索时可只起 `serve-once`。）

## 3. 对话里推荐流程（识别可点 + 填表 + 截图）

对 Agent 说清楚意图，例如：

> 用 Playwright MCP 打开 `http://127.0.0.1:4173/index.html#/today`，`browser_snapshot` 列出可点控件，全页 `browser_take_screenshot`，再切 `#/plan` 重复。

| 步骤 | MCP 工具 | 作用 |
|------|----------|------|
| 打开页 | `browser_navigate` | `url` 指到 `index.html` 或带 hash |
| **识别可点/表单** | `browser_snapshot` | 无障碍树 + `ref`，比截图更适合后续 `click`/`fill` |
| 点击 | `browser_click` | 必须带 snapshot 里的 `ref` |
| 填表 | `browser_type` / `browser_fill_form` | 文本框、下拉 |
| 截图存档 | `browser_take_screenshot` | `fullPage: true` 可整页；可设 `filename` |
| 失败排查 | 配置里 `trace: retain-on-failure`（仓库 E2E）；MCP 可看 `browser_console_messages` |

**注意：** `browser_take_screenshot` **不能**用来找元素；找元素一律先 `browser_snapshot`。

### 探索五视图（与产品一致）

- `#/today` · `#/plan` · `#/insights` · `#/history` · `#/ai`

移动视口：在对话中说明「用 390 宽视口」或让 Agent 调 `browser_resize`（若工具可用）。

### 抑制晨晚仪式弹窗（与 E2E 一致）

探索前可在对话中说：「用与 `gf-audit-v8-83.spec.cjs` 相同的 localStorage init，关闭 ritual/onboarded。」避免挡屏。

## 4. 仓库内批量清单 + 截图（无 MCP）

不依赖对话、可重复出报告：

```powershell
# 终端 1
node scripts/e2e/serve-once.cjs

# 终端 2
cd e:\selfwork\goalflow\scripts\e2e
npm install --no-audit --no-fund
$env:GF_BASE_URL='http://127.0.0.1:4173'
npx playwright test --config playwright.explore.config.cjs --project=desktop
```

产出：

- `scripts/e2e/artifacts/explore-interactives/desktop|mobile/*.png`（各 hash 全页图）
- `inventory.json`：每视图 `buttons` / `input` / `gf-btn` / `data-nav` 等列表（可见、带 label、selector 提示）

该脚本**只读枚举 + 截图**，不会自动乱点「删除/恢复」类按钮。要对某个 `ref` 做点击试跑，用 CLI（默认）或 MCP，或手写 spec。

## 5. 与正式 E2E 分工

| 方式 | 何时用 |
|------|--------|
| **Playwright CLI** | 按已审用例探路、留证、固化 Story（默认，见 `@goalflow-ui-explore`） |
| **MCP** | 新弹窗/新布局短摸底、临时走一遍、截图给人看 |
| **`explore-interactives.manual.cjs`** | 发版前拉一份控件清单 diff、留 PNG |
| **`GF_E2E=1` + `*.spec.cjs`** | 固定断言、双视口回归（见 `docs/TESTING.md`） |

相关：`docs/TESTING.md` 第 5 层 · `gf-audit-v8-83.spec.cjs` 大范围只读审查。

## 6. Story 探索（固化路径 · DOM 快照 · **AI 主依据**）

全量探索应有 **Story**：与 `docs/TEST-CASES.md` T-xx 对齐的 JSON（`scripts/qa/stories/`），写明每步 **intent + click/fill locator + DOM 期望**。Runner 每步落盘 **a11y 树 + 探针**（`artifacts/story-explore/<proj>/dom/*.json`），AI 审阅用 `--ai-dom`，**不依赖截图识图**（截图仅 `GF_STORY_SCREENSHOT=1` 辅证）。

```powershell
node scripts/e2e/serve-once.cjs
cd scripts/e2e
$env:GF_BASE_URL='http://127.0.0.1:4173'
npx playwright test --config playwright.story-explore.config.cjs --project=desktop
npx playwright test --config playwright.story-explore.config.cjs --project=mobile

node tools/analyze-explore.cjs --dir artifacts/story-explore/desktop --ai-dom
```

与 MCP 同原则：**先 DOM/无障碍快照，再操作**；Story JSON 是可重复执行的「快照决策链」。

## 7. 盲扫 crawl + AI Bug 报告（广度补充）

> **不是 MCP 对话内一键完成**，而是本机 Playwright 爬取 + 可选 API 看图。MCP 适合单步复现；**深度旅程优先 §6 Story**，本节补控件覆盖面。

```powershell
# 终端 1
node scripts/e2e/serve-once.cjs

# 终端 2（耗时可长达数十分钟）
cd scripts/e2e
$env:GF_BASE_URL='http://127.0.0.1:4173'
# 可选：$env:GF_EXPLORE_MAX_PER_VIEW='20'
npx playwright test --config playwright.full-explore.config.cjs --project=desktop

node tools/analyze-explore.cjs --dir artifacts/full-explore/desktop
$env:DEEPSEEK_API_KEY='本机 Key'   # 勿提交仓库
node tools/analyze-explore.cjs --dir artifacts/full-explore/desktop --ai
```

**产出** `scripts/e2e/artifacts/full-explore/<desktop|mobile>/`：`manifest.json`、`steps/*.png`、`BUG-REPORT.md`。

**安全策略**：跳过删除/恢复/导入导出等；**晨计划/今日汇总/设置/搜索等弹窗子视图入口跳过**（易卡住）；checkbox/密码不自动操；**每步硬超时**（默认 22s，`GF_EXPLORE_STEP_MS`）；失败则 **强制清遮罩 + 重载路由**；默认 **视口截图**（要整页设 `GF_EXPLORE_FULL_PAGE=1`）。

若仍卡住：减小 `GF_EXPLORE_MAX_PER_VIEW`，或结束僵死的 `playwright test` 进程后查看已增量写入的 `manifest.json`。