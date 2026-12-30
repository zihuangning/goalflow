# GW 域验收契约 v2

在服务根执行。新需求先建 doc/<大>/<小>/requirements-source.txt 或 .md。历史域先备份未处理的 HTML 意见，保留稳定 ID、手写章节和证据。以下命令用 friend/base 举例，Windows 可用 python，Linux 可用 python3。

    python -B scripts/gw/resolve_resume.py friend/base verify --json
    python -B scripts/gw/resolve_resume.py friend/base init
    python -B scripts/gw/resolve_resume.py friend/base delta
    python -B scripts/gw/validate_report.py friend/base

verify 只读。首次 init 只建缺失的 .gw/manifest.json，不覆盖已有数据。每个子技能进入前读取 verify 输出和本阶段 gaps，离开时更新事实并执行 delta、验证报告。单独调用只做用户指定范围，未执行的下游保持待办。Pipeline 按 plan → test → code → review → run 调度。禁止绕过用户指定的执行范围。无域审查只使用审查规则，不强建虚假域。

## 产物分工

- README.md 保存业务说明、有效需求、代码摸底、功能索引、验收标准、用例表、实现后对照。GW-TABLE 区由脚本独占。
- .gw/manifest.json 保存 watch、decisions、features、cases、issues、验证指纹、运行索引。修改规则只写对应字段，保留历史。初始化后新增的 ID 必须增量登记。不要手抄生成区数字。
- review、run 和 pipeline 保留同名 MD 与 HTML。单域同一 REQ 后缀，日期沿用首次文件名，时间进记录。每份报告链接回 README。机器检查使用现有 GW-EVIDENCE 行及真实日志。
- .gw/history.jsonl 是去重快照。§05 保留每次实际执行的阶段、时间、理由、关闭和新增 ID、证据路径。快照号、resume 轮次和 Git 提交是三个不同概念。
- .gw/notes*.json 和 .gw/notes.md 是用户输入。原始记录、处理结果与关联 ID 归档，详见 HTML_USER_NOTES.md。

## 五阶段退出条件

1. plan 核对最新用户确认、决策 D-ID、策划原文、现有实现，按此顺序解决冲突。每个 Fxx 写明前置、操作、返回、双方影响、幂等、失败恢复、协议约束、owner、consistency、failure、accept。列出已废弃和待确认条目。确认 watch 覆盖后将 verify --json 的 requirements 值记入 plan_stamp。
2. test 建独立 N/S/E/P 用例和必要状态迁移。风险、断言和执行入口按 COVERAGE_RULES.md 维护。禁止以 ID 存在宣告已经覆盖。
3. code 先列复用、只补测、只回填、需实现、需删除、阻塞清单，再沿真实入口实施。复核协议、注册、脚本、生产调用链、断言、旧实现和依赖。执行 compile。全部适用项满足后才将当前 build 写入 code_stamp 并更新唯一 gw:code PASS 声明。其余为 PARTIAL/BLOCKED。脚本仍独立计算缺口。
4. review 独立检查需求到实现、实现到需求、实现到测试、测试到需求。逐项复核历史问题、受影响调用者及新增 diff。issues 使用稳定 R-ID、title、status、proof，VERIFIED 另填当前 stamp。OPEN / FIXED / REOPENED 均未关闭，ACCEPTED 需用户原始确认，OBSOLETE 需决策依据。独立审查通过后才写 review_stamp=当前 build 和 gw:review APPROVE。
5. run 按 EVIDENCE_RULES.md 执行。必要用例、集成、性能均通过且证据有效才写 gw:run PASS。没有测试、部分跳过、依赖不可用、证据失效分别处理。

验收需 verify 和 validate_report 同时返回 0。1 表示缺口，2 表示历史缺证需迁移。不得通过改标签、删除用例、放宽预算或复制旧日志使结果变绿。自动检查只能验证结构及可观测事实，语义签核必须阅读源码和实际断言。
