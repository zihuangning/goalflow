# 运行证据

示例在服务根执行。先完成映射，按项目脚本做模块联调，必要时用 capture 定向保存真实 Go 事件。

    python -B scripts/gw/resolve_resume.py friend/base compile --packages ./servives/game/...
    python -B scripts/gw/resolve_resume.py friend/base capture --cases FR-S-07,FR-S-03 --packages ./servives/game/domain/service/friend
    python -B scripts/gw/resolve_resume.py friend/base verify --json

capture 使用 -json -count=1，race 场景加 --race。新日志保留 UTC 文件名、命令、Git HEAD、退出码、内容摘要及每个目标的输入指纹。只记录映射的命中结果，不能替代真实 Gate、集群或性能验收。缺目标、无测试、缺包完成、失败、跳过子测、缓存、日志篡改、指纹过期均不得通过。多目标需全部通过。全部跳过按失败，部分跳过为 PARTIAL，依赖不可用为 BLOCKED。

mod_test 用实际 run_module_tests.sh 命令并保留日志。mod::名称匹配 runner 的 case 通过行和场景全部通过行。按独立用例映射 Go 和集成目标，避免混用一份日志。外部环境用单独账号，记录脱敏环境和使用的配置。不得将凭据写入报告。

GW-EVIDENCE 行继续遵守 GAME_HOTPATH_CONSTRAINTS.md。每个适用 path 全五阶段同名。plan 指标与实际 GW-METRIC 名称、单位、环境一致，按最差实测比较。模拟命令数、真实网络 RTT、集成压测的结论分开。禁止把退出码当性能指标。历史日志只用于对比，当前证据重新生成。

隔离服已经配置好且允许执行整套场景时，使用 capture --cases XX-S-01 --mod 模块名。该模式会运行对应整套 mod_test，只保留 runner 结果行。禁止在未隔离的账号上调用有写入的场景。
