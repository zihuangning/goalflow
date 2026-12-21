# 产品内 UX 审计 Rubric（评委表）

> **用途**：改 `#/today` 旅程、晨晚仪式、移动 peach 壳时，作人工或 `@ux-audit-skill` 的对照表。  
> **不是**发版硬门禁；硬门禁 = `node scripts/tests/run.cjs` + Story 探针 + 相关 `verify-v*.cjs`。  
> 流程真源：[`docs/spec/flows.md`](../spec/flows.md) · 设计：[`DESIGN-SYSTEM.md`](../DESIGN-SYSTEM.md)。

---

## 如何使用

1. 选定 **范围**（例如「peach 移动今日一日」）。  
2. 每条 **P0/P1** 须附 **证据**：Story 截图路径、`visibleText` 断言、或代码引用。  
3. 未达标标 **缺口**；可映射到 Story / verify 任务，而不是口头「差不多」。  
4. 与 Story 套件联动：[`mobile-journey-ux`](../qa/story-suites.json) · [`ui-design-workflows.md`](./ui-design-workflows.md) §2。

评分建议（可选）：每条 0（缺）/ 1（部分）/ 2（达标）；**≥90% 条目标 2** 才宣称「审计通过」。构建 Agent 自评时，建议 **异会话** 或对照本表复核。

---

## A. 一天闭环（对照 flows §2）

| ID | 检查项 | P | 达标标准 |
|----|--------|---|----------|
| A1 | 晨计划双出口 | P0 | **保持计划**与**去调整**文案/主次按钮可区分；保持后时刻单调（Story `morning-keep-plan`） |
| A2 | 去调整 | P0 | 关闭仪式后执行清单可编辑（`morning-go-adjust`） |
| A3 | 晚总结处置 | P1 | 未完成可继续/改期/放下；预选明日 MIT（`fill-enrich` 晚相关） |
| A4 | 跨日拒交 | P1 | 日期变化后拒交有可见 toast，不静默（`ritual-cross-day-reject`） |

---

## B. 今日三块范围（对照 flows §3）

| ID | 检查项 | P | 达标标准 |
|----|--------|---|----------|
| B1 | 执行区 vs 汇总 | P0 | 用户能看懂「清单可切项目 / 时间流与汇总全项目」；移动 scope 口诀与可关闭（`mobile-ux-v928` · `mobile-scope-dismiss`） |
| B2 | MIT 唯一 | P0 | 全应用只有一个 MIT；换一批与晨计划换预选 **文案不混**（`MIT_SKIP_BTN_TITLE` / `rtMitSwap`） |
| B3 | 时间流顺序 | P0 | 只按真实时刻排列，不为展示重写信时刻（探针 `execTimes` / `streamTimes`） |
| B4 | 今日只看 | P1 | 过滤仅影响执行清单，不悄悄缩小全项目池 |

---

## C. 移动布局（`@goalflow-mobile-layout` checklist）

| ID | 检查项 | P | 达标标准 |
|----|--------|---|----------|
| C1 | 无横向滚动 | P0 | `story-journey-mobile-no-hscroll` 或清单 §1 手测 360px |
| C2 | 触控尺寸 | P1 | 主按钮约 ≥40px 高，间距 ≥8px |
| C3 | 折叠与孤行 | P1 | `summary` / 旅程条不顶出右缘；末钮不无故独占一行 |
| C4 | peach 移动旅程 | P1 | `#peachMobileJourney` 含示例「去规划」（`mobile-go-plan`）与 scope 条，非桌面条 |

---

## D. 示例用户 / 新手（审计常见缺口）

| ID | 检查项 | P | 达标标准 |
|----|--------|---|----------|
| D1 | 示例可达规划 | P1 | **去规划** 一步到 `view-plan`（`mobile-go-plan`） |
| D2 | 关注 / 收件箱 | P2 | 捕捉后进关注路径有 Story（`capture-then-attention`） |
| D3 | 备份教育 | P2 | 首周备份提示不挡主操作（旅程条可关） |

---

## E. 证据与自动化映射

| Rubric 区 | 推荐 Story 套件 / 文件 |
|-----------|-------------------------|
| A | `day-boundary` · `fill-enrich` |
| B | `mobile-journey-ux` · `smoke` |
| C | `mobile-journey-ux` · `rhythm` |
| D | `fill-enrich` · 人工 360px |

一键移动旅程评委：

```powershell
.\scripts\goalflow-story-pack-run.ps1 -MobileOnly -Suite mobile-journey-ux
```

报告：`artifacts/story-pack/<runId>/index.html` — 失败先修，再更新本 rubric 的缺口列。