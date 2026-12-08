import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/browser',
  timeout: 150_000,
  expect: { timeout: 25_000 },
  use: { baseURL: 'http://127.0.0.1:3100' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  workers: 1,
  webServer: {
    command: 'npm run review:app',
    url: 'http://127.0.0.1:3100',
    timeout: 150_000,
  },
});
