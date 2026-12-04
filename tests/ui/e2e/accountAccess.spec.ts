/**
 * Sign out of Record Your Catch and confirm the account is no longer accessible.
 * Traceability: UAT-30 (CRAR ticket TBC).
 *
 * @author Randhir Patel
 * @since 2026-11-17
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { vessels } from '../../../test-data/testData';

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

  // UNVERIFIED (OQ-G6): confirm session timeout duration, timeout page (/session-timeout), and Unsent vs Draft status
  test.fixme(
    'Session expires while creating a catch record',
    { tag: ['@ui', '@regression', '@signOut', '@draftRecords', '@e2e'] },
    async ({ createdRecords, navigationFlow, catchRecordFlow, tripDatePage, signInPage, recordsPage }) => {
      void createdRecords;
      let reference = '';

      await test.step('I have started a catch record', async () => {
        await navigationFlow.signIn();
        reference = await catchRecordFlow.startRecord(vessels.testVessel);
      });

      await test.step('My session expires', async () => {
        // Blocked (OQ-G6): trigger or simulate session expiry cleanly
      });

      await test.step('I attempt to continue', async () => {
        await tripDatePage.clickSaveAndContinue();
      });

      await test.step('I should be asked to sign in again', async () => {
        await signInPage.expectOnPage();
      });

      await test.step('After signing in my draft should appear as Unsent in my catch records', async () => {
        await navigationFlow.signIn();
        await expect(recordsPage.recordRow(reference), `Draft ${reference} to remain visible`).toBeVisible();
      });
    }
  );
});
