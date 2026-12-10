# Playwright MCP 探索性测试（对话内点填截图）

GoalFlow **默认门禁不跑**这层；与仓库内 `scripts/e2e/*.spec.cjs`（CI 可选 `GF_E2E=1`）互补：**MCP 适合「边聊边点」探索回归**，**spec 适合固定回归**。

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

MCP 要访问页面，需可打开的 URL（不要用裸 `file://`，与 E2E 一致）：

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

该脚本**只读枚举 + 截图**，不会自动乱点「删除/恢复」类按钮。要对某个 `ref` 做点击试跑，用 MCP 或手写 spec。

## 5. 与正式 E2E 分工

| 方式 | 何时用 |
|------|--------|
| **MCP** | 新弹窗/新布局摸底、临时走一遍、截图给人看 |
| **`explore-interactives.manual.cjs`** | 发版前拉一份控件清单 diff、留 PNG |
| **`GF_E2E=1` + `*.spec.cjs`** | 固定断言、双视口回归（见 `docs/TESTING.md`） |

相关：`docs/TESTING.md` 第 5 层 · `gf-audit-v8-83.spec.cjs` 大范围只读审查。