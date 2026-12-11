const base = require('./playwright.config.cjs');
module.exports = {
  ...base,
  testMatch: '**/story-explore-run.manual.cjs',
  timeout: 45 * 60 * 1000,
  expect: { timeout: 25000 },
  /* Pack 已有逐步截图；trace 在长跑 + Windows 上偶发 ENOENT 拷贝失败并误杀整包 */
  use: { ...base.use, trace: 'off' },
};