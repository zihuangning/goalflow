const base = require('./playwright.config.cjs');
module.exports = {
  ...base,
  testMatch: '**/full-explore-crawl.manual.cjs',
  timeout: 60 * 60 * 1000,
  expect: { timeout: 20000 },
};