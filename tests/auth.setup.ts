/**
 * Authenticate once per configured test account before UI projects and save browser storageState.
 *
 * @author Randhir Patel
 * @since 2026-11-30
 */
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { expect, test as setup } from '../fixtures/commonfixture';
import { getAuthFilePath, getConfiguredTestAccounts, getEnvironmentName } from '../utils/testAccounts';

const environmentName = getEnvironmentName();
const configuredAccounts = getConfiguredTestAccounts();

setup.use({ storageState: { cookies: [], origins: [] } });
setup.describe.configure({ mode: 'serial' });

// With no configured accounts nothing is written; tests that need sign-in fail with a clear configuration error
if (configuredAccounts.length > 0) {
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
