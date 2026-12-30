# GoalFlow GW 使用与迁移约定

在仓库根目录运行 `./scripts/dev/link-project-skills.ps1`。例如输入 `/gw_test 今日池/预算，覆盖跨日和多项目切换`。单个入口只做指定阶段。完整流程用 `/gw_pipeline 模块/功能`，沿用本仓六阶段中的需求确认、用例评审、验证和复盘。只分析时不写文件。

## 一句话跑测

| 对话 | 本地命令 | 范围 |
|---|---|---|
| /gw_run | node scripts/gw.cjs | 全部 unit、flow 和 checks |
| /gw_run 快速 | node scripts/gw.cjs quick | 全部 unit 和 flow |
| /gw_run 属性测试 | node scripts/gw.cjs property | fast-check 收件箱与异步响应、rapid 双 Owner 存储状态机 |
| /gw_run 收件箱 排期 | node scripts/gw.cjs inbox plan | 合并匹配的套件，去重执行 |
| /gw_run 浏览器 | node scripts/gw.cjs e2e | 调用现有 QA 流水线并开启 Playwright |
| /gw_run 发版 | node scripts/gw.cjs release | QA、E2E、Story Pack，失败步骤阻断 |

模块可组合：收件箱 inbox、今日 today、项目与排期 plan、洞察 insights、同步与存储 data、界面 ui。模块仅按套件文件名筛选，跨模块改动先选测再全量。ui 只跑 Node 测试，涉及交互需加浏览器验证。长任务按 AGENTS.md 后台观察。未指定模块或无法可靠映射时跑默认全量。浏览器报告读取 artifacts/goalflow-qa 下本轮结果。未执行的层单列，不将选测计为全量。

### 属性测试与失败重放

首次用 npm ci --prefix scripts/e2e 安装测试依赖，并准备 Go。property 独立执行，不要求启动浏览器、外部 Redis 或配置 AI 密钥。默认 Node 回归仍不依赖 npm。改收件箱、异步拆解或同步版本时追加 property，发版时单独记录结果。

- fast-check 每项 100 轮，失败时保存种子、path 和缩减后的输入。用 `node scripts/e2e/gw-property.cjs inbox 1234 0` 替换示例 seed 和 path，异步顺序用 race。0/1 切换项目，2/3 分别兑现两个响应，最后补齐未兑现的响应。
- Go 使用 `go -C server test ./internal/goalflow -run TestStoreRevisionModel -count=1 '-rapid.seed=1234'`，替换为失败输出的种子。缩减后优先使用 rapid 打印的 -rapid.failfile 参数，在同一包执行。保留最小反例作为固定回归。

## 入口和按需加载

以本仓 AGENTS.md、用户范围和本适配表为准。entries 是安装源，reference 是 ProjectBreak 的参考快照，按阶段查阅方法和章节，不把里面的项目指令、绝对路径或外部服务配置当作 GoalFlow 的默认配置。所有相对 Skill 引用以 docs/qa/gw/reference 为根，GoalFlow 原有 Skill 走本项目发现目录。无需访问原工作副本。

| 命令 | 交付 | 依据 |
|---|---|---|
| [/gw_pipeline](entries/gw_pipeline.md) | 缺口、决策、五阶段进度、下一步 | [汇总模板](reference/gw_pipeline/PIPELINE_REPORT_TEMPLATE.md)、[清单](reference/gw_pipeline/PIPELINE_CHECKLIST.md) |
| [/gw_plan](entries/gw_plan.md) | 原文行号 → F 编号 → 验收标准、影响范围 | [需求模板](reference/gw_plan/DOC_TEMPLATE.md)，工程评审优先用 gw_plan §7 |
| [/gw_test](entries/gw_test.md) | 功能与用例映射、风险、可观察预期 | [测试模板](reference/gw_test/TEST_TEMPLATE.md)、[覆盖地图](reference/lemon-checkpoints/references/coverage-map.md)、[分析模型](reference/lemon-checkpoints/references/analysis-model.md) |
| [/gw_test_scenario](entries/gw_test_scenario.md) | 迁移对、规则组合、恢复序列 | [专项设计](../../dev/test-design-methods.md) |
| [/gw_code](entries/gw_code.md) | 复现、实现、回归与变更清单 | [阶段契约](reference/gw_pipeline/STAGE_CONTRACTS.md)，实现回填功能表 |
| [/gw_review](entries/gw_review.md) | 双向核对、历史问题、证据 | [复审模板](reference/gw_review/REVIEW_TEMPLATE.md) |
| [/gw_run](entries/gw_run.md) | 真实执行记录与未测项 | [运行模板](reference/gw_run/RUN_TEMPLATE.md)、[证据规则](reference/gw_pipeline/EVIDENCE_RULES.md) |
| [/gw_dsh](entries/gw_dsh.md) | 可选编排映射 | [源阶段清单](reference/gw-skills-by-stage.list)，本地默认不依赖 DSH |

## 执行映射

- 先读本地 openmemory.md、docs/spec 和已有用例。存在 .codegraph 时先查 CodeGraph。Game、GM、proto、帧循环与 mod_test 不适用时明确写 N/A 和理由。界面用操作输入、可见输出、localStorage 前后差异、刷新读回和 Story 探针替代协议字段。涉及 server 才做 HTTP 与 Go 检查。
- 保持 GF 用例 ID。N 对应 NORMAL，S 对应 DATA 或状态路径，E 对应 ERROR/BOUND，P 作为性能标签附加到原用例。T/R/P 专项编号单列，避免与性能标签、复审问题编号混淆。用例示例：F01 → GF-CAP-BOUND-001 → 决策 R1 → 预算提示与刷新读回 → 脚本及断言行 → 本轮结果。无实际结果填未运行。
- 需求冲突标待确认。设计获准后再改套件。前端运行 node scripts/tests/run.cjs --with-checks，UI 走 scripts/goalflow-story-pack-run.ps1，Go 在 server 下按需执行 go test ./...。遵守 AGENTS.md 超时和观察规则。未取得独立审查时注明自查，禁止虚构签核。

## 输出与续跑

1. 复用 docs/spec 与 docs/TEST-CASES.md 真源。需落盘的独立报告放 docs/qa/gw/work/<模块>/<功能>/，README.md 登记原文位置、D/F/GF/R 编号、关联文件、执行时间与证据。按需求固定 REQ 后缀，plan、test、review、run、pipeline 各自同名 .md 和 .html。单独场景回填 test，实现回填 README。缺阶段写未执行。
2. 依据上表模板写 MD，HTML 读取 [_report/checkup.html](_report/checkup.html) 与 [字段说明](_report/CHECKUP.md)。从上述功能目录引用 ../../../_report/report-moduleboard.css 和 ../../../_report/report-checkup.css。替换全部占位，正文转义，首屏写结论、分母和待处理事项。每章附[审阅区](_report/gw-user-note-snippet.html)，仅链接实存文件。旧版 template.html 和 example-* 仅参考布局，默认不加载远程资源。
3. 续跑先备份原报告，按[审阅意见规则](reference/gw_pipeline/HTML_USER_NOTES.md)逐条归档原文、章节、处理状态和关联 ID。仅处理确认项，保留未决意见。按[续跑规则](reference/gw_pipeline/RESUME_RULES.md)比对需求、实现、用例和证据。变更影响的旧通过标 STALE，按缺口重跑，记录本轮增量。无执行日志不得标通过。
4. 本次移植为 Skill、参考资料和输出模板。ProjectBreak 的 scripts/gw/*.py、自动签核、GW-LIVE 生成、容器与定时执行未接入。此处按上面步骤人工核对并维护 MD/HTML，不运行源仓脚本或声称机器验证通过。

## 维护

源为 ProjectBreak 服务根的 .cursor/skills、doc/_report 和 scripts/dsh/gw-skills-*.list。保留原始参考文档，配套 Skill 可按路径读取，无需全局激活。更新入口时对比中央库 skills/goalflow-gw 下对应 SKILL.md，安装脚本遇差异会停止以保护本地修改。运行 node scripts/dev/check-gw-skills.cjs 检查迁移内容，加 --installed 复查三处挂载。
