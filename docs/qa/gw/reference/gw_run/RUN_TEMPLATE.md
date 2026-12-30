# GW Run 报告体例

域交付的 Markdown 摘要单独一行写 `<!-- gw:run PASS -->`，按实测替换为 PASS、PARTIAL、FAIL 或 BLOCKED。按 §4c 对照预算、实测、命令/退出码、实际命中和跳过项、执行环境与未覆盖范围。HTML 结论一致。


落盘：`doc/<大模块>/<小模块>/run-<REQ-ID>-<reqSlug>-<YYYYMMDD>.html`，并配对同名 Markdown。

## HTML 章节（Checkup）

| § | 标题 | 内容 |
|---|------|------|
| §00 | 相关文件 | README、test-*.html、plan 链接；本次输入（mod / 用例 ID / Fxx / 域） |
| §01 | 摘要 | **PASS** / **FAIL**；单测 x/y；mod_test x/y；耗时 |
| §02 | 执行命令 | 完整 `run_module_tests.sh` 一行 + 环境（Gate IP、APP_ENV、mod_test 是否 `-tags debug` 构建） |
| §03 | 失败明细 | 表：层级（unit/mod）/ 包或 target / 名称 / 首条错误 / 关联用例 ID |
| §04 | 用例对照 | 请求的 ID 或 Fxx → 实际执行的 Test* 或 mod_test → 结果 |
| §05 | 日志指引 | `logs/run.log` 的 grep 示例（`[模块名]` 前缀）；不内联大段 proto body |
| §06 | 回填记录 | 若执行了回填：改了哪些表行、覆盖度摘要前后（无则写「未回填」） |

meta-row：**产出时间** · **产出人**（`git config user.name`，禁止 `Cursor gw_run`） · **工具 gw_run** · **域** `season/xxx`

## Markdown 摘要（域交付必填）

同目录 `run-YYYYMMDD.md`：§01 + §02 + §03 表格，便于 `doc/_review/daily` 引用。

## 回填检查清单（§4 启用时）

- [ ] 仅「本次命令跑到且通过」的行改自动化状态
- [ ] 覆盖地图 / 覆盖度摘要 / test HTML KPI 数字一致
- [ ] 未降低仍为 `待 gw_code` 的 P0 行状态