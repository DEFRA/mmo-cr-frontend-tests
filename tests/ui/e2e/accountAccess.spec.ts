/**
 * Sign out of Record Your Catch and confirm the account is no longer accessible.
 * Traceability: UAT-30 (CRAR ticket TBC).
 *
 * @author Randhir Patel
 * @since 2026-11-17
 */
import { expect, test } from '../../../fixtures/commonfixture';

test.describe('Account Access', () => {
  // Sign-out must run with an isolated session so it does not invalidate shared storageState
  test.use({ storageState: { cookies: [], origins: [] } });

  test(
    'Sign out',
    {
      tag: ['@ui', '@regression', '@signOut', '@e2e'],
      annotation: { type: 'UAT', description: 'UAT-30' }
    },
    async ({ navigationFlow, recordsPage, signInPage }) => {
      await test.step('I am signed in', async () => {
        await navigationFlow.signIn();
      });

      await test.step('I choose Sign out', async () => {
        await recordsPage.header.signOutButton().click();
      });

      await test.step('I should see that I have been signed out', async () => {
        await expect(signInPage.signedOutHeading(), 'Signed out heading to be visible').toBeVisible();
      });

      await test.step('Attempting to open a protected page redirects to Sign in', async () => {
        await navigationFlow.openProtectedPage('/records');
        await signInPage.expectOnPage();
      });
    }
  );
});
