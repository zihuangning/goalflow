# 离线报告

先生成原有同名 MD/HTML 业务章节，再用 resolve_resume.py 域 report 生成当前视图并执行 validate_report.py 域。不要手写或复制 GW-LIVE 与 GW-TABLE 块。自定义内容写在生成区外。原文在历史展开区保留，更新原文前先归档补充。日审无域时沿用 Checkup 设计，展示当日新增、修复、验证、剩余、复发与趋势。

首屏按报告突出需求决策、用例缺口、历史审查、实测预算或阶段阻塞。数字区分去重功能、独立用例、场景、映射目标、断言签核、目标通过、开放票。REQ/Fxx 使用蓝色，轮次变化紫色，已验证绿色，待验证琥珀色，失败红色，未运行灰色。数字和文字同时标记。长字段折叠，失败可筛选，功能和用例可深链。高风险、变化、未完成和失败均能筛选。

本地浏览器检查 390px 和 1440px、明暗主题、目录定位、命令复制、展开、折叠、用户补充导出。禁止引入外部字体或需要联网才能读取的报告数据。

综合、Plan、Test 首屏沿用 Review 的顶部导航、左侧进度仪表和章节目录、主标题与结论、四项指标。桌面滚动保留左栏，窄屏目录移到正文上方。三页分别优先展示阶段待办、已确认决策、四类用例的目标通过与断言复核差异。生成区必须直接展示这些内容，不能仅在原报告折叠区保留。

五页正文一级章节按显示顺序从 01 连续编号，目录与标题使用相同编号和色标，相邻章节底色不同。模块保留 M-ID，编号不写入意见标签或锚点。窄屏保留编号，明暗两套配色均要保留状态徽章及选中反馈。

### 当前报告的统一数据契约

首屏先给结论、影响和可执行的下一步。保留左侧导航、章节编号和底色、行悬停与展开色、逐条及章节草稿。图表用本地 CSS / SVG，嵌入已有业务章节。第二次执行先合并新增材料，按稳定 ID 保留用户补充，再从源数据重建五页。单纯改展示用 report，不推进快照或签核。

- Plan 从 .gw/plan.json 的 flows 画模块与共享依赖。涉及跨角色关系时补 states（从 0 起的枚举名）、transitions（双方初态、操作、双方终态、约束）和 sequence（title、roles、steps、note）。steps 每行是发送方下标、接收方下标和简短事件。核实写入顺序、事务边界、失败恢复和独立反向状态。
- Test 在 .gw/report.json 的 journeys 列出关键用例 ID，复用 cases 中的 before、action、effect、retry，说明各角色变化和无关角色不变量。设计预期和实测分开。Code 补实际调用链、状态归属、失败路径及断言映射。
- Review 用 reviews 的 impact、path、analysis、fix 和审查证据说明症状、影响、原因、处理和复验。推测显式标为待核实。actions.review 分开写代码复核和存量数据处置，actions.pipeline 分开写交付前动作和后续回归。历史快照只统计当时的状态，旁列当前工作区数量。
- Run 只用校验摘要后的日志。耗时条取同批顶层测试，区分测试事件与独立用例。对比同路径、指标和测试目标的整包实测，缺基线留空。命令数、输入边界和性能分开，正预算用尽标橙，零预算满足标绿，超限标红。延迟分位数、吞吐与分配须有同环境同负载证据，缺测写明，不用测试耗时推算。


有 .gw/manifest.json 的需求域优先执行本节。保留五页现有导航、侧栏、仪表、四卡、章节、折叠、补充和主题。旧模板中的章节号用于核对内容，允许按场景重组。无需重复排版或复制同一表格。日审与无域报告沿用原规则。

手写输入包括 README 的功能与用例、Review/Run/Pipeline 的 MD 记录、requirements-source、.gw/plan.json、manifest.json、report.json 和执行日志。冲突先核对真源，不得用生成物倒推验证结论。用 report 或 delta 从同一次 evaluate 生成 CURRENT.md、README 验收表和五页 HTML。CURRENT.md 按章节存放 JSONL，每行一个 id/data，供 AI 定位。读取先看 pipeline 的 gaps、queue、tickets，再按 features → cases → issues → run.records 取证。MD 与 HTML 必须共享编号、边界、计数、状态、证据和版本，允许表述及阅读顺序不同。历史正文保留原始时间与结论。禁止手改自动生成区或把旧签核当成本轮结论。

- Plan 展示原文、决策、配置差异、模块职责、复用与异常。功能点链接 Pipeline 的 q-impl-Fxx 和 Test 场景。
- Pipeline 按 F-ID 汇总实际改动、入口、调用链、提交策略、测试、关联审查与有效日志。代码阶段补全 modules.edit、path、chain 和 GW-EVIDENCE，设计取舍写 decisions，说明限制、选择理由和备选代价。按需记录 Redis、RPC、锁、复杂度、生命周期与恢复预算。缺实测保留缺口。
- Test 将功能覆盖、自动化映射、目标通过、当前版本实现复核分别统计。真实环境验收须有独立证据。缺用例、缺映射、已实现未执行、断言待核、证据过期分别核查。Review 已修待验、复发、过期与当前验证分开。Run 明确真实环境、未验证项、原始日志和性能口径。
- 执行 python -B scripts/gw/validate_report.py <域> 和 python -B scripts/gw/check_report_ui.py <域>。公共改动额外运行 python -B scripts/gw/check_report_ui.py friend/base --friend。检查全页资源和重复锚点，结构化记录漂移或当前视图不一致必须修复。业务未通过时保留原判定。

### 逐节补充与选中反馈

当前视图的每个业务章节末尾保留可直接填写的补充框，展开条目还可使用“补充此条”。底部仅承担跨章节补充和归档。任一导出按钮收集本页所有非空补充，保留 report、section、label、skill、item（有条目时）和 text。相同内容在不同条目上分别保留。导出的 notes-*.json 放入域内 .gw/ 后再续跑，浏览器草稿仅保存于当前文件与浏览器。存储不可用时离开前必须导出。

验收时检查指标卡、表格行和可展开条目的悬停底色，移走指针后展开项仍有选中底色。至少同时填写两个章节和一个用例并验证导出位置。修改报告结构或 CSS 后运行 scripts/gw/check_report_ui.py，需本机 Playwright 和 Chromium。

### 单阶段重跑与报告修复

每次执行任一阶段或 pipeline，先读 verify 的业务缺口、HTML 警告和用户补充。核实各阶段正文，优先修复源数据，再运行 delta。报告修复不改变业务判定。delta 重建五份报告的当前区域并校验。只更新展示且不推进基线时用 report。恢复版本以同域同编号为准，多个后缀冲突时先核对原始需求号。破损原件备份在 .gw/repair。缺少审查或执行原文时须补写真实记录，不得生成虚假结论。再次执行不应重复追加正文或事件。

Plan 维护 .gw/plan.json，示例见 doc/friend/base/.gw/plan.json。source_sha256 取 requirements-source 的 UTF-8 去 BOM、换行归一为 LF 后的 SHA256。stories 逐组写 start、end（原文行号，从 1 开始，包含两端）、title、summary、features。保留原始口径，提炼时标明配置差异、D-ID 和冲突。modules 按不同基础能力分组，每项写 title、reuse、scope、path 和 features。两组分别覆盖全部 F-ID。原文修改后必须重新阅读并校正映射，不能只刷摘要。验证原文、功能、模块的双向跳转和分区补充。旧域首次续跑根据实际文档和代码补齐映射。

Plan 将每个功能点的详细信息放在首次关联的需求下方，保留 F-ID 锚点供其他章节和报告跳转，省去单独的功能点索引。基础模块按归属和职责分章，标题注明具体模块和业务用途。每章补充 owner 所属模块、question 玩家场景、reuse 复用能力、scope 业务处理、failure 异常边界、example 验收示例、chain 调用流程与 path 代码入口。拆分模块时保持已有编号稳定。

### 分阶段报告数据和回归要求

1. 参照 doc/friend/base/.gw/plan.json 和 report.json 的结构，在目标域内写入该项目的真实信息。不得复制示例中的数据或运行结论。脚本只负责渲染、核对和标记缺口，不能根据主题推测调用链。
2. plan.json 中 modules 按既有 M-ID 顺序保留，补 role、edit、ownership。flows 每条为名称、四个节点、边界说明，M-编号链接回独立章节，参数依赖使用并列分支。differences 记录功能、原文、现状和决策依据。protocol 每行记录动作、Req、字段类型、Res 和异常兼容策略，protocol_note 写明协议文件及生成影响。
3. report.json 中 cases 以用例 ID 为键，包含 before、action、effect、retry、env。verified 为功能 → 风险 → 用例 ID，verified_build 是复核时的 build。只有本轮已查实的断言可入表。版本变动须重新复核，严禁仅替换指纹。reviews 按 R-ID 记录 level、kind、cases、path、impact、fix、history，状态始终来自 manifest。保留分级依据，建议等级须标注。
4. 整包回归另存 race 字段，含 build、log、sha256、command、environment、cluster（集群测试函数，可选）、scope、blocked。可比较的历史日志用 previous 和 previous_sha256。日志须在域内 assets 下，校验文件摘要、包级事件和用例状态。先复核三方依赖与敏感字段，再归档。计数含子测试，不合并重叠测试。其他运行证据沿用 manifest.runs。
5. 保留蓝色编号、紫色轮次、红色失败、绿色通过、琥珀色待核、灰色未测、悬停与展开底色、明暗主题、侧栏目录和各章节补充。禁止跨报告复制关联明细，使用目标页和稳定条目锚点，跳转必须打开父级。导出分区意见保留责任阶段，处理后用 resolve --note N-编号 --proof 关联证据，已有结论重新打开用 --proof REOPEN。修订保留原意见与原编号。
6. 检查 verify 输出、delta、validate_report.py；报告问题不因业务阻塞而跳过。公共脚本变动运行 python -B -m unittest discover -s scripts/gw -p "test_*.py" 及 python -B scripts/gw/check_report_ui.py。后者以 friend/base 为回归样本，新增域另检验真实数据。现场抽查数据来源、窄屏表格、草稿恢复、归属、过滤与直接锚点。

### Plan 数据与存储设计

涉及有状态功能时，在 .gw/plan.json 增加 model（summary、objects、example）及 storage（summary、keys、rules、module）。objects 每行按结构、归属、字段、约束给出，example 用一个双视角实例说明状态变化与落库结果。keys 每行说明逻辑键、类型、值和生命周期。rules 列出读写、原子边界、缓存失效、失败恢复和迁移。module 引用已有存储模块序号。按实际代码和配置核实字段与时间单位，不编造持久化方式。
Plan 正文及目录排除“实现与调用链”“执行与预算”和末尾“用户补充”，保留架构、改动范围、数据模型、存储、原文、决策、协议、模块等章节，测试仅从功能点链接到对应场景。保留逐项逐节补充和顶部草稿管理；详细调用链与实测证据链接到对应报告。其他阶段布局不变。

### 单页职责与验收
五份报告各自生成本阶段内容，不用同一批章节换序或折叠。Plan 只呈现需求和设计，F-ID 定位回原文，FR-ID 直达 Test。Test 只保留测试设计、矩阵、场景断言和未完成场景的联调步骤；调用链与命令放在具体用例内。Review 重点给出开放问题的关闭标准和需要的材料。Run 记录复现前提、验证范围、实测结果、预算与日志。Pipeline 给出阻塞原因、交付证据、轮次变化和责任阶段。report.json 的 acceptance 以待复核场景 ID 为键，填写 setup、action、check、proof。证据链接使用实际目标页锚点。禁止生成“展开关联明细”或跨阶段附录。保留旧版草稿并测试分区导出。

### 真实协议与日志验收

有真实客户端场景的域在 manifest.gate_scenarios 维护场景名到业务说明的映射。report.json 的 gate 指向域内 assets 下的脱敏 JSON 及 SHA256。按 build 校验每条场景的 client、server、replies、logged、errors。回包失败、无日志、计数不符、过期、缺场景分别记录为阻塞。Run 延用现有章节和卡片，绿色通过、红色失败、琥珀待核、灰色未运行、蓝色编号、紫色版本和预算，必须附文字。
