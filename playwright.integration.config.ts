import { defineConfig, devices } from '@playwright/test';
import { frontendBaseUrl } from './tests/integration/support/stack';

/**
 * Web frontend integration tests: runs against the local Docker stack in compose.integration.yml,
 * never against a CDP environment. See tests/integration/README.md.
 */
// INTEGRATION_REUSE_STACK=1 runs against a stack left up by INTEGRATION_KEEP_STACK=1, skipping setup and teardown
const reuseStack = process.env.INTEGRATION_REUSE_STACK === '1';

export default defineConfig({
  testDir: './tests/integration',
  testMatch: /.*\.spec\.ts/,
  timeout: 60_000,
  ...(reuseStack
    ? {}
    : {
        globalSetup: './tests/integration/support/global-setup.ts',
        globalTeardown: './tests/integration/support/global-teardown.ts'
      }),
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
