# Plan、Test、Review、Run 与 Pipeline 的 HTML 输出

所有域报告、日审和续跑均复制 `doc/_report/checkup.html`，先读同名 Markdown、保留并按流程处理审阅补充。相对路径按输出文件所在目录计算。先加载 `REPORT_CSS` 指向 report-moduleboard.css，再加载 `CHECKUP_CSS` 指向 report-checkup.css。两层域和 daily 均为 ../../_report/。需要 Mermaid 时再插入同目录 mermaid-init.js 模块。无需在线字体。

## 当前验收视图

域内报告使用同一个 REQ 后缀。撰写业务章节后运行 python -B scripts/gw/resolve_resume.py 域 report，再运行 python -B scripts/gw/validate_report.py 域。gw-live.css 和 gw-live.js 由渲染器自动挂入。当前视图显示最新清单和执行证据，原文保留在可展开的历史区。不得把原文的旧统计复制到当前视图。补充导出到 .gw/，归档见 HTML_USER_NOTES.md。无域日审沿用本模板，首屏增加当日新增、已修改、已验证、剩余及较昨日变化。

## 首屏字段

- REPORT 为 plan、test、review、run 或 pipeline。REPORT_LABEL 分别为需求规划、测试设计、代码复审、执行验收或交付管线。TITLE、H1 写需求与报告类型。KICKER 写 REQ、域、轮次。META_ROW 保留时间、Git 产出人、工具和范围。NAV、FOOTER 包含同名 MD、README 和可用的关联报告链接，当前页用 aria-current="page"。无目标不造链接。
- STATUS 保留真实状态码及中文含义，VERDICT 用简短中文结论。TLDR 写首要影响、未满足的条件和下一步。TONE 选 bad（拒绝、阻塞、失败）、warn（部分完成、待确认）、good（通过）、neutral（不适用）。每处都有文字，不单靠颜色传达结果。任何分数不得覆盖阻塞。
- METRIC_LABEL、METRIC、UNIT、PERCENT、METRIC_NOTE 分别是侧栏指标名、短值、单位、弧线百分数（0 到 100 的纯数字）、口径说明。pipeline 优先用 §01 的综合分，历史报告无分时用通过阶段数 / 适用阶段数并明确标注。review 优先用可核验的已修 / 总发现数，可改用有分母的覆盖率。分母未知时值为 —、说明未统计、去掉彩色弧线。禁止虚构通过率或把未跑视作零问题。
- KPIS 固定四张可跳转数字卡。review 优先未关高风险、已修、需求覆盖、测试覆盖；pipeline 优先通过、部分完成、阻塞、开放问题。缺失时可选报告中有依据的其它统计量，否则用 — 并标明缺口。按问题 ID 去重，历史已关项不计入开放数量。移动端会收起仪表，关键结论和数字须在正文出现。
- FOCUS 提取最优先的 1–3 项，写明级别、影响、行动与可点击依据。无遗留问题时改为关键验证证据。其余问题保留在 MAIN。TOC 由直接指向章节的纯文本 a 组成。MAIN 保留 MD 各节与原始表格、历史记录、已修删除线及每节一个 gw-user-note；使用 gw-user-note-snippet.html。表格用 table.data。原文按 HTML 文本转义，禁止直接拼接未经处理的输入。

## 规划、用例和编号

- plan 以 README 与需求原文为依据，仪表无比例时使用 `class="dial plain"` 显示功能点数。卡片优先功能点、协议、任务票与待确认项。突出缺配置、设计边界与预算，保留 §4b、§4c、协议表和实现后对照。
- test 以实际用例表为准，卡片优先用例总数、关联功能点、待自动化项和高风险项。设计关联与实测结果分列。保留 TEST_TEMPLATE.md 的 §00–§12、追溯、原表和运行参数。旧报告只换版时忠实保留可用章节，不用虚构数据补齐。回填沿用同一模板。
- 保留模板脚本。需求编号用红底强调，轮次用紫色，已关用绿色，功能点、用例和记录编号用蓝色，关键数量用琥珀色下划底纹。状态和编号分开，正文中的 `resume#6 已关` 保持普通文字或 strong 标签。不要给文件名、代码、命令和审阅补充套标记。保留原始锚点。

## 可重复片段

```html
<a class="kpi bad" href="#c5"><div class="label">开放问题</div><strong class="num">3</strong><div class="hint">S1 两项 · S2 一项</div></a>
<div class="focus"><h2>优先处理</h2>
  <a href="#p7"><span class="pill bad">S1 · P-007</span><span>Gate 拒绝连接，需在隔离服联调。</span><small>查看依据 ↗</small></a>
</div>
```

颜色类 good / info / warn / bad / neutral 用于 kpi、pill 和 mod。示例数字及锚点必须替换。收口检查未替换占位、链接、状态一致性、四张卡、窄屏横向溢出和审阅补充的 data 属性。

### 逐节补充与选中反馈

当前视图的每个业务章节末尾保留可直接填写的补充框，展开条目还可使用“补充此条”。底部仅承担跨章节补充和归档。任一导出按钮收集本页所有非空补充，保留 report、section、label、skill、item（有条目时）和 text。相同内容在不同条目上分别保留。导出的 notes-*.json 放入域内 .gw/ 后再续跑，未导出前勿刷新。

验收时检查指标卡、表格行和可展开条目的悬停底色，移走指针后展开项仍有选中底色。至少同时填写两个章节和一个用例并验证导出位置。修改报告结构或 CSS 后运行 scripts/gw/check_report_ui.py，需本机 Playwright 和 Chromium。
