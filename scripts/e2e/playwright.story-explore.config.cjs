const base = require('./playwright.config.cjs');
module.exports = {
  ...base,
  testMatch: '**/story-explore-run.manual.cjs',
  timeout: 45 * 60 * 1000,
  expect: { timeout: 25000 },
};