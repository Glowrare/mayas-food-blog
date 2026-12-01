const { defineConfig, devices } = require('@playwright/test');
const { resolve } = require('node:path');

module.exports = defineConfig({
  testDir: './tests',
  testMatch: '**/newsletter.spec.js',
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:3108',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    },
  ],
  webServer: {
    command: 'npm run dev -- --port 3108',
    url: 'http://localhost:3108',
    reuseExistingServer: false,
    timeout: 120_000,
    env: { NEWSLETTER_DB_PATH: resolve('test-temp/newsletter-browser.sqlite') },
  },
});
