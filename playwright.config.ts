import 'dotenv/config';
import { defineConfig, devices } from '@playwright/test';

const PORT = process.env.PORT ?? '3100';
const isCI = !!process.env.CI;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true, // tests inside a file also run in parallel
  workers: isCI ? 4 : undefined, // locally: Playwright picks a sensible number
  forbidOnly: isCI, // fail CI if someone left test.only in
  retries: isCI ? 2 : 1,
  reporter: [
    ['list'],
    ['html', { open: 'never' }], // playwright-report/
    ['junit', { outputFile: 'test-results/junit.xml', embedAnnotationsAsProperties: true }], // for CI + Xray import
  ],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry', // a trace is recorded only when a test is retried
    screenshot: 'only-on-failure',
  },
  // Start the demo app before the tests (reuse it if you already have `npm start` running).
  webServer: {
    command: 'npx tsx app/server.ts',
    url: `http://localhost:${PORT}/health`,
    reuseExistingServer: !isCI,
    env: { DB_PATH: process.env.DB_PATH ?? 'data/test.db' },
  },
  projects: [
    { name: 'setup', testDir: './tests/ui', testMatch: /auth\.setup\.ts/ },
    {
      name: 'ui',
      testDir: './tests/ui',
      testIgnore: /auth\.setup\.ts/,
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'], storageState: 'playwright/.auth/alice.json' },
    },
    { name: 'api', testDir: './tests/api', testMatch: /.*\.api\.spec\.ts/ },
  ],
});
