# 功能、测试和实现追溯

README 功能索引用 “- F01 · 描述” 或带可测摘要列的索引表。用例表沿用 TEST_TEMPLATE.md 的九列，ID 形如 XX-S-01。每行写 Fxx、场景、Req、Res 预期、日志、操作、最终数据、优先级。手工联调 P-ID 单独计数。场景若需不同证据可拆独立用例，已有 ID 禁止复用。废弃 ID 迁入历史并记录 D-ID。

manifest.features.F01 包含 accept、owner、consistency、failure、risks。risks 中以下每个维度填关联用例 ID 数组或 NA:具体业务理由。未确认保留空数组，禁止批量填 NA。
- normal 正常行为，parameter 非法值，boundary 上下限及相邻值，state 状态组合。
- repeat 重放，concurrent 争用，reverse 双向，consistency 双方与索引。
- partial 批量部分失败，recovery 超时和恢复，lifecycle 重登、GM 替换及停服。
- compatibility 旧协议和数据，performance 规模、RTT、耗时，config 缺行、重载，external 外部服务。
- 有状态业务设置 stateful=true，transitions 的键为前态→事件→后态，值为关联用例数组。含合法与非法迁移。好友拉黑覆盖双向删除、单向拉黑、重复请求、重载、解除不自动恢复。F17 以用户最终确认的 success_count 为准，禁止重新引入逐项错误原因。

manifest.cases 的键为独立用例 ID。示例结构如下，替换成真实路径与符号。

    {"tests":["example.org/game/store::TestBlock"],"chain":{"game/handler.go":"HandleBlock","game/store.go":"Block"},"assertions":{"response":"检查错误码和计数","state":"双方好友均删除，只有发起方黑名单增加","recovery":"重载后复查关系"}}

- tests 必须是完整包名::TestName 或包含子测试的目标。mod::实际 case 名另填 scenario。race 要求 race=true。映射到同一函数的多个用例逐个核对断言。
- chain 逐文件记录生产符号。断言检查错误码、响应、双方数据、Redis、失败无副作用、重复、重载。只断言无错误不够。helper 记录自定义断言助手及实际位置。remaining 记录残缺断言并阻止自动化完成。
- 设计、自动化、执行三列独立。测试已经存在时优先补断言或回填。只修改测试也必须重审测试有效性和重跑。不可由 grep 命中推断业务正确。
- 按用户需要补 Gate、GM Setup、mod_test Actions、Cases、printUsage、脚本模块注册。实际调用可达性经 CodeGraph 和源码复查，确认缺失前不要重复新增 DTO、Service、回调或 Manager。
