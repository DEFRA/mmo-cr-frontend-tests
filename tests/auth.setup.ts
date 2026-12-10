/**
 * Authenticate once per configured test account before UI projects and save browser storageState.
 *
 * @author Randhir Patel
 * @since 2026-11-30
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { expect, test as setup } from '../fixtures/commonfixture';
import { getAuthFilePath, getConfiguredTestAccounts } from '../utils/testAccounts';

const environmentName = process.env.CATCH_RECORDING_ENV ?? process.env.ENVIRONMENT ?? 'test';
const configuredAccounts = getConfiguredTestAccounts();

setup.use({ storageState: { cookies: [], origins: [] } });
setup.describe.configure({ mode: 'serial' });

if (configuredAccounts.length === 0) {
  setup('Authenticate test user and save storageState', { tag: ['@smoke', '@regression', '@e2e'] }, async () => {
    const authFile = getAuthFilePath(environmentName, 'user1');
    mkdirSync(dirname(authFile), { recursive: true });
    writeFileSync(authFile, JSON.stringify({ cookies: [], origins: [] }));
  });
} else {
  for (const account of configuredAccounts) {
    const title =
      configuredAccounts.length === 1
        ? 'Authenticate test user and save storageState'
        : `Authenticate ${account.id} and save storageState`;

    setup(
      title,
      { tag: ['@smoke', '@regression', '@e2e'] },
      async ({ page, navigationFlow, favouritesFlow, signInPage, recordsPage }) => {
        setup.slow();
        const authFile = getAuthFilePath(environmentName, account.id);
        mkdirSync(dirname(authFile), { recursive: true });

        await navigationFlow.openSignIn();
        await signInPage.login(account.email, account.password);
        await expect(
          recordsPage.pageHeading().or(signInPage.errorSummary()),
          `Expected records page or sign-in error summary for ${account.id}`
        ).toBeVisible();
        if (await signInPage.errorSummary().isVisible()) {
          const errorText = (await signInPage.errorSummary().innerText()).trim();
          throw new Error(`Authentication setup failed for "${account.id}" at ${page.url()}: ${errorText}`);
        }
        await recordsPage.expectOnPage();
        await navigationFlow.openAccount();
        await favouritesFlow.removeAllFavourites();
        await page.context().storageState({ path: authFile });
      }
    );
  }
}
