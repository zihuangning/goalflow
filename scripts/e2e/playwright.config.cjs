/* Playwright 双视口：桌面 1280 / 移动 390（与 ≤900px 断点配套）
   运行：GF_E2E=1 node scripts/e2e/run.cjs */
const path = require('path');

const baseURL = process.env.GF_BASE_URL || `http://127.0.0.1:${+(process.env.GF_E2E_PORT || 4173)}`;

module.exports = {
  testDir: __dirname,
  testMatch: '**/*.spec.cjs',
  timeout: 90000,
  expect: { timeout: 15000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
};