---
name: goalflow-mobile-layout
description: GoalFlow 移动端网页排版/设计/重构门禁。改 index.html、assets/css、demos 移动态或修复错位、尺寸失调、单独成行、横向溢出时使用。整合触控、换行、min-width:0、独立手机布局与窄屏实测。
when_to_use: 移动端布局评审、重构工具条/今日流/弹窗、修「挤爆/孤行/大小不一」、≤900px CSS、peach 移动时间轴。
disable-model-invocation: false
---

# GoalFlow · 移动端排版 / 设计 / 重构

整合公开规范（responsive-layout-check、antislop-layoutmobile、starchy 孤行、design-spatial 溢出门禁）与本仓 `10-frontend.mdc` / `mobile.css`，专治：

1. **错位 / 横向溢出**
2. **大小不和谐**（字号、触控、间距不成比例）
3. **单独成行**（短标签折行、工具条末项孤零零一行）

## 先读

1. [`docs/DESIGN-SYSTEM.md`](../../../docs/DESIGN-SYSTEM.md)（含 peach / ≤900 约定）
2. [`.cursor/rules/10-frontend.mdc`](../../rules/10-frontend.mdc)
3. 现有样式：`assets/css/components/mobile.css`（v9.21 文末四分区：**壳 / 今日流 / 弹窗 / 画布**；新 ≤900 补丁写入对应 `@media`，勿再开 900 块）、`layout.css`、`features.css`
4. 详细清单：[`references/checklist.md`](references/checklist.md)

**栈边界**：纯 CSS SPA；禁止为修布局引入 Tailwind/React 组件库。demos 可实验，主 App 必须映射 `gf-` token。

## 断点与布局哲学

| 规则 | 要求 |
|------|------|
| 本仓断点 | **≤900px** 为移动主断点（与现有 mtab / drawer / peach 一致）；更窄可再收（约 360–480） |
| 独立手机态 | 移动必须是**另一套布局**（堆叠、改序、藏次要），禁止「桌面挤窄」 |
| 断点动机 | 按内容撑破处设断点，勿死抄 375/414 机型表 |
| 流体优先 | `%` / `fr` / `rem` / `clamp()` / `minmax()`；少用固定 px 列宽 |
| 导航 | 只用现有 `.mtab` / 抽屉 / `.d-only` / `body[data-view]` / peach-topbar；勿另造一套 |

## 硬门禁（未过不算完成）

### A. 横向溢出（最高优先）

- 窄屏（约 360 与 900）无页面级横向滚动。
- 根因修：`max-width:100%`、flex/grid 子项 **`min-width:0`**、长串 `overflow-wrap`/`word-break`、宽表/代码单独横向滚动容器。
- **禁止**用 `overflow:hidden` 裁掉可读文字/可点控件当「修好」。
- 顶栏 / 工具条 / chip 行：**默认允许 `flex-wrap`**；`nowrap` 仅用于确定放得下的短标签，并配 `min-width:0` + 省略。

### B. 触控与尺寸和谐

- 可点目标约 **40–44px** 高（本仓下限）；相邻可点间隔 ≥8px。
- 图标按钮：中文文案或可点帮助，**禁止**只靠 hover `title`。
- 字号：正文 ≥14–16px；输入框在 iOS 上建议 ≥16px，避免聚焦缩放。
- 同一工具条内按钮高度、字号、padding **同档**；勿一大一小并排。
- 移动档 padding / gap / 字号用移动比例，勿原样搬桌面间距。

### C. 换行与「单独成行」

| 问题 | 处理 |
|------|------|
| 短按钮/链接（≤约 5 词）折成两行 | 加宽触控区或 `white-space:nowrap` + 整组 wrap，勿瘦成长竖条 |
| 标题末词孤行 | 最后 2–3 词包 `nowrap`；可辅 `text-wrap:balance`（不可靠时仍用 nowrap） |
| 工具条最后一个控件独占一行 | 断点改为纵向堆叠 / 收进「更多」/ 整行均匀 wrap，禁止半行空白+一颗孤钮 |
| summary / chip `nowrap` 顶出右边界 | 小屏改为 `normal` 或允许省略（本仓 fold-sum 教训） |

### D. 交互与安全区

- hover 菜单必须有 tap 等价与 `:active` 反馈。
- 固定底栏 / 顶栏：不盖住主内容；注意 `safe-area-inset` 与 `dvh`（勿滥用 `100vh` 裁切）。
- 弹窗：`buildModalHtml` / `openModalMask`；关闭钮可点且够触控；body 可滚、脚栏钉底。

## 重构流程

1. **复现**：在约 360 与 900 宽看问题（DevTools 或 `/qa`），记下元素与症状。  
2. **归类**：溢出 / 尺寸 / 孤行 / 桌面挤压。  
3. **系统修复**：改布局规则（flex/grid/断点），忌单页 `!important` 补丁堆叠。  
4. **对照** [`references/checklist.md`](references/checklist.md) 勾完。  
5. **验证**：相关 CSS/HTML 后 bump 六处 `?v=`；能写的加 verify 字符串守卫；必要时更新 `openmemory.md`。

## 与其它 Skill 分工

| Skill | 关系 |
|-------|------|
| `@goalflow-engineering` | 动 JS 状态/池子/存储时并用；本 skill 管布局视觉 |
| `@goalflow-test-case-generator` | 布局门禁不替代业务用例 |
| `@mobile-app-design-standards` | **勿直接套**原生 RN/Flutter 套路到本仓网页 |
| `@frontend-design` / `@hallmark` | 仅 demos；合入 App 必须映射 `gf-` |
| `@baseline-ui` | 思想可参考；实现用本仓纯 CSS，不引入 Tailwind |

## 示例话术

```text
@goalflow-mobile-layout
今日工具条在 360px 最后一个按钮单独成行，按门禁重构，勿 overflow:hidden 裁切
```

```text
@goalflow-mobile-layout
审查 peach 移动时间轴：横向溢出、触控高度、字号阶梯，对照 checklist
```

## 完成定义

- [ ] ≤900（及约 360）无页面横向滚动  
- [ ] 无短标签尴尬双行、无工具条末项孤行  
- [ ] 触控与字号同档、图标可点可懂  
- [ ] 手机态为独立布局而非挤窄桌面  
- [ ] 六处 `?v=` 已 bump（若改了静态资源）  
