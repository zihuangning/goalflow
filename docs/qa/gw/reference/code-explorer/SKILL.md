---
name: code-explorer
description: ProjectBreak 代码摸底：协议入口、handler、存档、配表与调用链。供 gw_plan 步骤 3 使用；有 Codegraph 时首条 codegraph_explore，无则 Grep。
---

# Code Explorer（ProjectBreak · 只读摸底）

**不改代码、不写测试。** 输出供 `doc/<域>/README.md` 与 gw_plan 功能点落点。

## 硬规则

1. 仓库根：`server/projectbreak`（`go.mod`）绝对路径。
2. 仅当 **gw_plan 未做** `codegraph_explore` 时使用本 skill；若 plan 已 explore，**禁止**再派本子代理。有索引时本子代理内也可 explore **≤1 次**。
3. 无索引：Grep + 按需 Read；结论注明「无 Codegraph」。

## 输入（gw_plan 派活模板）

```text
仓库根: <绝对路径>
需求摘要: <功能点列表>
请追踪现有实现：入口协议、Game/World handler、Actor、存档 proto、Redis 键、配置表、相似功能。
返回：调用链、关键文件、已有可复用模块、合服/物理 world 注意点；
另列：本需求相关的 CS Req / SC Res 消息名、oneof 分支、handler 注册文件、已有字段语义。不要改代码。不要写测试。
```

## 输出结构

| 节 | 内容 |
|----|------|
| 调用链 | Gate → Game/World → handler → entity → Redis/DB |
| **已有模块与文件** | 路径 + 符号 + **当前行为一句** + 建议实现态（已有 / 已有·需业务对齐 / 改 / 新建） |
| 可复用 | 禁止平行新模块的理由 |
| 协议 | Req/Res 名、注册处 |
| 配表 | Tb* / json 路径 |
| 缺口 | 仅「新建」项；其余进已有表 |

完成标准：每个功能点对应「已有 / 改 / 新建」+ 目录或符号。