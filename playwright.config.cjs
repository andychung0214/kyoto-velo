const { defineConfig } = require('@playwright/test');
module.exports = defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.cjs',
  workers: 1,
  timeout: 120000,
  expect: { timeout: 30000 },
  use: {
    baseURL: process.env.VELO_URL || 'http://127.0.0.1:4827/kyoto-velo/',
    launchOptions:
      process.env.VELO_GPU === '1'
        ? { channel: 'chromium', args: ['--enable-gpu', '--use-angle=d3d11'] }
        : { args: ['--enable-unsafe-swiftshader'] },
    screenshot: 'only-on-failure',
  },
  webServer: process.env.VELO_URL
    ? undefined
    : {
        command: 'node tests/serve.cjs',
        url: 'http://127.0.0.1:4827/kyoto-velo/',
        reuseExistingServer: !process.env.CI,
      },
});
