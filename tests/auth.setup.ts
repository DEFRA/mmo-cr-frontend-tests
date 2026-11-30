/**
 * Authenticate once per configured test account before UI projects and save browser storageState.
 *
 * @author Randhir Patel
 * @since 2026-11-30
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { test as setup } from '../fixtures/commonfixture';
import { getAuthFilePath, getConfiguredTestAccounts } from '../utils/testAccounts';

const environmentName = process.env.CATCH_RECORDING_ENV ?? 'test';
const configuredAccounts = getConfiguredTestAccounts();

setup.use({ storageState: { cookies: [], origins: [] } });

if (configuredAccounts.length === 0) {
  setup('Authenticate test user and save storageState', { tag: ['@smoke', '@regression', '@e2e'] }, async () => {
    const authFile = getAuthFilePath(environmentName, 0);
    mkdirSync(dirname(authFile), { recursive: true });
    writeFileSync(authFile, JSON.stringify({ cookies: [], origins: [] }));
  });
} else {
  for (const [index, account] of configuredAccounts.entries()) {
    const title =
      configuredAccounts.length === 1
        ? 'Authenticate test user and save storageState'
        : `Authenticate test user ${index + 1} and save storageState`;

    setup(
      title,
      { tag: ['@smoke', '@regression', '@e2e'] },
      async ({ page, navigationFlow, signInPage, recordsPage }) => {
        const authFile = getAuthFilePath(environmentName, index);
        mkdirSync(dirname(authFile), { recursive: true });

        await navigationFlow.openSignIn();
        await signInPage.login(account.email, account.password);
        await recordsPage.expectOnPage();
        await page.context().storageState({ path: authFile });
      }
    );
  }
}
