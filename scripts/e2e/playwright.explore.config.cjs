/* 探索性 manual 套件：node_modules 与 playwright.config.cjs 共用，仅放宽 testMatch */
const base = require('./playwright.config.cjs');
module.exports = {
  ...base,
  testMatch: '**/*.manual.cjs',
  reporter: [['list']],
};