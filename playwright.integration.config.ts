import { defineConfig, devices } from '@playwright/test';
import { frontendBaseUrl } from './tests/integration/support/stack';

/**
 * Web frontend integration tests: runs against the local Docker stack in compose.integration.yml,
 * never against a CDP environment. See tests/integration/README.md.
 */
export default defineConfig({
  testDir: './tests/integration',
  testMatch: /.*\.spec\.ts/,
  timeout: 60_000,
  globalSetup: './tests/integration/global-setup.ts',
  globalTeardown: './tests/integration/global-teardown.ts',
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report-integration', open: 'never' }]],
  use: {
    baseURL: frontendBaseUrl,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure'
  },
  projects: [
    {
      name: 'integration',
      testIgnore: /resilience\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], channel: 'chrome', viewport: { width: 1920, height: 1080 } }
    },
    {
      // Stops and restarts containers, so it runs only after every other integration test
      name: 'resilience',
      testMatch: /resilience\.spec\.ts/,
      dependencies: ['integration'],
      use: { ...devices['Desktop Chrome'], channel: 'chrome', viewport: { width: 1920, height: 1080 } }
    }
  ]
});
