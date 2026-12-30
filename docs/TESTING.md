# GoalFlow 测试体系

测试是这个项目敢快速迭代的原因。纯前端、无构建、数据全在 localStorage 的应用，最怕「改 A 坏 B 不知道」。四层测试各管一段，全部零依赖（node 直跑 .cjs，无 jest/vitest/npm）。

[状态迁移、决策表与属性测试](./dev/test-design-methods.md) · 评审时按 T/R/P 追溯覆盖，Go rapid 仅作后续参考。

**相关流程**：用例设计用 `@goalflow-test-case-generator`（评审后再改套件）· UI 探索与固化用 `@goalflow-ui-explore` · 场景顺序见 [`dev/agent-scenario-workflows.md`](./dev/agent-scenario-workflows.md) · Agent 总入口 [`../AGENTS.md`](../AGENTS.md)。

## 四层结构（+ 可选 E2E 第 5 层）

```
scripts/
├── checks/                    # 第 1-2 层：回归守卫（verify/smoke → v8.34；APP_JS=三文件拼接）
│   ├── lib.cjs                #   grabFn + 断言；源码来自 app-scripts.logicSource()
│   ├── run.cjs                #   统一入口（自动扫 verify-*/smoke-*；三文件 --check）
│   ├── verify-v8X.cjs         #   ① 字符串核查
│   └── smoke-v8X.cjs          #   ② 冒烟：grabFn+stub
├── app-scripts.cjs            #   APP_SCRIPT_PARTS 加载顺序（浏览器/bundle/require 共用）
├── tests/                     # 第 3-4 层：行为测试
│   ├── lib.cjs                #   requireApp() 按 APP_SCRIPT_PARTS 拼接编译
│   ├── run.cjs                #   --with-checks 连 checks
│   ├── unit/                  #   ③ 单元（含 unit-clip-wins / unit-capacity / unit-today-sort 等）
│   └── flow/                  #   ④ 流程旅程
└── e2e/                       # 第 5 层（可选）：Playwright 双视口实页
    ├── run.cjs                #   GF_E2E=1 时启静态服 + npx playwright
    ├── playwright.config.cjs  #   desktop 1280 / mobile 390
    └── today-viewport.spec.cjs
```

## 运行

```powershell
node scripts/tests/run.cjs                 # 单元 + 流程（约 20 套件）
node scripts/tests/run.cjs --with-checks   # 再加上 checks 全量守卫
node scripts/checks/run.cjs                # 只跑 checks
node scripts/tests/unit/unit-parse.cjs     # 单跑一个套件
node scripts/checks/smoke-v853.cjs         # 双视口 matchMedia 冒烟
GF_E2E=1 node scripts/e2e/run.cjs          # Bash；PowerShell：`$env:GF_E2E='1'; node scripts/e2e/run.cjs`（今日 1280/390 Playwright，首次自动 npm i 于 scripts/e2e)

# 发版前 QA 一键 + TEST-CASES 矩阵对账（自 wechat_fitness 迁移）
.\scripts\goalflow-qa-run.ps1              # 语法 + tests --with-checks + qa-report.md
.\scripts\goalflow-qa-run.ps1 -E2e        # 再上 Playwright spec 双视口
.\scripts\goalflow-qa-run.ps1 -StoryPackDesktopOnly -StoryPackSuite smoke   # 嵌 Story Pack（填表+截图）
node scripts/qa/generate-checklist.mjs     # 仅刷新 docs/qa/coverage-checklist.generated.json

# UI 自动化：自动 click/fill + 每步截图（与上条 Story Pack 同内核，单独跑报告更快）
.\scripts\goalflow-story-pack-run.ps1 -DesktopOnly -Suite smoke
```

详见 [`dev/qa-pipeline.md`](./dev/qa-pipeline.md)。**填表 + 截图选型表**：[`dev/ui-automation-workflow.md`](./dev/ui-automation-workflow.md)。

## 各层怎么用

| 层 | 什么时候写 | 特点 |
|---|---|---|
| ① verify 字符串核查 | 每个版本的关键结构/修复点 | 最快，但只能确认「代码还在」 |
| ② smoke 冒烟 | 版本的核心交互场景 | grabFn 抠真实函数体 + stub 依赖，实跑验证行为 |
| ③ unit 单元 | 纯函数逻辑（解析/评分/进度/习惯） | 直接 require app.js 调导出函数，最真实；断言相对日期，与运行日无关 |
| ④ flow 流程 | 跨函数用户旅程（增删改查全链路） | 同 smoke 机制，但串联 5-8 步验证数据同步 |
| ⑤ e2e 双视口（可选） | 今日 hub、导航壳、peachTodayHead 实页 | `GF_E2E=1` + Playwright；默认门禁不跑，发版/大 UI 改动手动启用 |
| ⑤b CLI 探索 / 固化 | 人审用例后按 snapshot 点填、写 brief、固化 Story | `@goalflow-ui-explore` + Playwright CLI；[`dev/ui-automation-workflow.md`](./dev/ui-automation-workflow.md) |
| ⑤b2 MCP / 探索清单 | 对话内短摸底、批量控件枚举 | Cursor **`user-playwright`** + [`dev/playwright-mcp-explore.md`](./dev/playwright-mcp-explore.md)；`explore-interactives.manual.cjs` |
| ⑤c Story 探索 + DOM AI | 固化点击/填入路径、逐步 a11y 快照、`--ai-dom` | `scripts/qa/stories/*.json` + `story-explore-run.manual.cjs`（见 explore 文档 §6） |
| ⑤d 盲扫 crawl + 视觉 AI | 广度安全点击、逐步截图（辅证） | `full-explore-crawl.manual.cjs` + `analyze-explore --ai`（§7） |
| ⑥ Skyvern（可选） | **第三方网站**自然语言任务、工作流、录像审计 | `docs/dev/skyvern-external-flows.md` · `scripts/qa/skyvern/smoke-api.cjs`（需 `SKYVERN_*`，不进默认门禁） |

原则：**unit 管逻辑正确性，flow 管模块间同步，smoke 管版本修复不回退，verify 管结构不被误删**。新功能至少带一层；改 bug 先写复现测试再修。**暖桃今日**改动建议配 `verify-v853` + `smoke-v853`；视觉/布局大改再加 `GF_E2E=1`。完整 **T-01–T-12 双视口矩阵** 与 **高风险缺口表** 见 [`docs/TEST-CASES.md`](TEST-CASES.md) 文首「暖桃今日 · 双视口」章节。

## 约定

1. **零依赖**：只用 node 内置模块。新增套件直接丢 `unit/` 或 `flow/` 目录，run.cjs 自动扫到。
2. **独立进程**：每个套件单独 node 进程执行，require 缓存天然隔离，套件间互不影响。
3. **断言用相对日期**：`dkOf(daysAgo(n))` 生成日期键，任何一天跑结果一致（只跑一次的测试是没用的）。
4. **改节点后刷缓存**：`pickRanked` 等依赖 `_rankSlot` 缓存，测试里改完节点必须再调一次 `computeTree(nodes)`（内部 `beginTick()` 重置缓存）。
5. **buildCtx 是参数快照**：stub 行为要动态变化时，用可变标志位（如 `stubs.__flag`）而非重赋值。
6. **排错先单跑**：run.cjs 失败会同时打印 stdout+stderr，但最稳还是 `node <套件路径>` 直接看堆栈。
7. **Windows 0xC0000409 容错**：node 子进程偶发以 3221226505（STATUS_STACK_BUFFER_OVERRUN，libuv/管道层）异常退出，输出却完整全过——与测试逻辑无关。`checks/lib.cjs runSuite` 统一处理：catch 后 stdout 汇总行证明全过 → 重试 1 次 → 仍崩按过处理并打 ⚠（flaky）。所有套件执行都走 runSuite，看到 ⚠ 不用慌；真失败（含「M 失败」/无输出）不匹配全过正则，照常报 ✗。

## 已知边界（不测什么）

- **渲染层**：`buildView`/`renderPomoBar` 等依赖 DOM，node 下需完整 document stub，性价比低。靠手动实测 + smoke 兜底。
- **LLM 调用**：真实 AI 请求不进测试，全部 stub。
- **localStorage 持久化格式**：node 26 自带 localStorage（仅 ExperimentalWarning），序列化由 `serializeNodes` 单测覆盖。
