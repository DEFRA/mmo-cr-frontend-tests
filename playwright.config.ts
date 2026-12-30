import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, devices } from '@playwright/test';
import { apiAuthHeaders } from './services/apiContext';
import {
  ensureAuthStorageFile,
  getAuthFilePath,
  getConfiguredTestAccounts,
  getEnvironmentName
} from './utils/testAccounts';

const envFile = resolve(__dirname, '.env');

if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

const environmentUrls = {
  dev: 'https://mmo-cr-external-frontend.dev.cdp-int.defra.cloud',
  test: 'https://mmo-cr-external-frontend.test.cdp-int.defra.cloud',
  prod: 'https://mmo-cr-external-frontend.prod.cdp-int.defra.cloud'
} as const;

const environmentName = getEnvironmentName();
const baseURL =
  process.env.CATCH_RECORDING_BASE_URL ||
  environmentUrls[environmentName as keyof typeof environmentUrls] ||
  `https://mmo-cr-external-frontend.${environmentName}.cdp-int.defra.cloud`;

/* Falls back to the frontend baseURL when the API is served from the same host. */
const apiBaseURL = process.env.CATCH_RECORDING_API_BASE_URL || baseURL;

const isContainer = existsSync('/.dockerenv') || process.getuid?.() === 0;
const chromeLaunchOptions = isContainer ? { args: ['--disable-dev-shm-usage', '--no-sandbox'] } : undefined;

const hdViewport = { width: 1920, height: 1080 };
const configuredAccounts = getConfiguredTestAccounts();
// Favourites are scoped by vessel in the backend and test accounts share the same vessels, so UI tests run sequentially.
const parallelWorkers = Number(process.env.PLAYWRIGHT_WORKERS) || 1;

/* Ensure storageState files exist for every configured account even when --grep skips setup. */
if (configuredAccounts.length === 0) {
  ensureAuthStorageFile(getAuthFilePath(environmentName, 'user1'));
} else {
  for (const account of configuredAccounts) {
    ensureAuthStorageFile(getAuthFilePath(environmentName, account.id));
  }
}

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './tests',
  timeout: 90_000,
  globalSetup: ['./allure-setup.ts'],
  fullyParallel: parallelWorkers > 1,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  workers: parallelWorkers,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: [
    [
      'allure-playwright',
      {
        detail: true,
        suiteTitle: true,
        environmentInfo: {
          Environment: environmentName,
          BaseURL: baseURL,
          'Node.js': process.version
        }
      }
    ],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['junit', { outputFile: 'test-results/junit.xml' }]
  ],
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    baseURL,
    ignoreHTTPSErrors: true,
    screenshot: 'only-on-failure',

    /* Collect trace when retrying the failed test on CI, or retain failures locally. See https://playwright.dev/docs/trace-viewer */
    trace: process.env.CI ? 'on-first-retry' : 'retain-on-failure'
  },

  /* Configure projects for the supported desktop browsers. */
  projects: [
    {
      name: 'setup',
      testDir: './tests',
      testMatch: /auth\.setup\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome',
        viewport: hdViewport,
        ...(chromeLaunchOptions ? { launchOptions: chromeLaunchOptions } : {})
      }
    },
    {
      name: 'Chrome',
      testDir: './tests/ui',
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome',
        viewport: hdViewport,
        ...(chromeLaunchOptions ? { launchOptions: chromeLaunchOptions } : {})
      }
    },
    {
      name: 'Edge',
      testDir: './tests/ui',
      dependencies: ['setup'],
      use: { ...devices['Desktop Edge'], channel: 'msedge', viewport: hdViewport }
    },
    {
      name: 'Firefox',
      testDir: './tests/ui',
      dependencies: ['setup'],
      use: { ...devices['Desktop Firefox'], viewport: hdViewport }
    },
    {
      name: 'Safari',
      testDir: './tests/ui',
      dependencies: ['setup'],
      use: { ...devices['Desktop Safari'], viewport: hdViewport }
    },
    {
      name: 'api',
      testDir: './tests/api',
      use: {
        baseURL: apiBaseURL,
        extraHTTPHeaders: apiAuthHeaders()
      }
    }
  ]
});
