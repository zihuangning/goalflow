# 探索沉淀 · 2026-12-11

**环境**：`http://127.0.0.1:4173/index.html?nocache=8.97#/today`（须带当前 `?v=`，否则易命中缓存旧 `8.89` 设置 UI）  
**工具**：Cursor `cursor-ide-browser`（`browser_snapshot` + CDP `Runtime.evaluate`）

## 结论摘要

| 发现 | 沉淀 |
|------|------|
| 基础设置三栏：接口地址 / 模型 id / 密钥 | 新 Story `story-journey-settings-ai-config` |
| v8.96 零项目：仅存 `workflows:[]` | 预设 `zero-workflows` + Story `story-journey-zero-workflows` |
| AI 页配置区含地址/模型/Key 标签（折叠 panel） | 已有 `story-journey-ai-hub-cta`；设置侧用新 Story 覆盖 |
| 收件箱澄清 `data-ibtask` 需 `revealInboxClarify` 脚本 | `story-scripts.cjs` 内联 `runStoryScript` map 补注册；wait `#inboxPanel [data-ibtask=…]` |
| 晨间仪式挡屏 | Story 继续用 `e2e-quiet`；手动探索先点「保持计划」或 evaluate 关 ritual |

## DOM 锚点（8.97）

- 设置：`#settingsModal.show #setApiBaseSection` `#setApiModel`（默认 `deepseek-flash`）`#setApiKey`
- 新建：`#wfAdd`
- 收件箱澄清：`#inboxPanel [data-ibtask="story-inbox-1"]`

## 套件内顺序（共享同一 BrowserContext）

- **晨间 `morning-ritual-keep`**：`openRitualModal('morning')` 内会 `syncTop`，无 `topPin` 时 MIT 变为最早时刻（夹具里常是 t09，非 t14）；Story 步 0 用脚本 `pinMitT14`（`setGlobalMitPin` + `syncTop`）后再开晨间。脚本须同时注册在 `storyScriptMap` 与 `runStoryScript` 内联 map。
- 收件箱「💤 明天」在 **⋯ 溢出区**：Story 需先点 `[data-ibmore]` 再点 `[data-ibsnooze]`。

## 后续

- 新 Story 已加入 `_catalog.json`（target 53）
- 套件 `fill-enrich` 含 settings-ai；`smoke` 含 zero-workflows（桌面）
- 试跑：`artifacts/story-pack/explore-sediment-20261211/`（smoke 0 失败）