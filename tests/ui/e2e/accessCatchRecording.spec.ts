/**
 * Sign in to Record Your Catch end to end and reach the catch records.
 * Traceability: UAT-01, UAT-02 (CRAR ticket TBC).
 *
 * @author Randhir Patel
 * @since 2026-11-17
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { errorMessages, signInData } from '../../../test-data/testData';

const missingCredentialsReason = 'CATCH_RECORDING_EMAIL and CATCH_RECORDING_PASSWORD must be set in .env';

test.describe('Access Catch Recording', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test(
    'Fisher signs in successfully',
    {
      tag: ['@ui', '@smoke', '@signIn', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'SIGN-03: Registered fisher signs in' },
        { type: 'UAT', description: 'UAT-01' }
      ]
    },
    async ({ testAccount, navigationFlow, signInPage, recordsPage }) => {
      await test.step('I am a registered user', async () => {
        test.skip(!testAccount?.email || !testAccount?.password, missingCredentialsReason);
      });

      await test.step('I am on the Sign in screen', async () => {
        await navigationFlow.openSignIn();
      });

      await test.step('I enter valid sign-in details', async () => {
        await signInPage.emailInput().fill(testAccount!.email);
        await signInPage.passwordInput().fill(testAccount!.password);
      });

      await test.step('I select Sign in', async () => {
        await signInPage.signInButton().click();
      });

      await test.step('I should access the Catch Recording service', async () => {
        await recordsPage.expectOnPage();
        await recordsPage.expectTitle(signInData.recordsPageTitle);
      });

      await test.step('I should see my catch records', async () => {
        await expect(recordsPage.catchRecordsTable(), 'Catch records table to be visible').toBeVisible();
      });

      await test.step('I should be able to create a new catch record', async () => {
        await expect(recordsPage.createNewRecordButton(), 'Create new record button to be enabled').toBeEnabled();
      });
    }
  );

  test(
    'Incorrect sign-in details',
    {
      tag: ['@ui', '@regression', '@signIn', '@e2e'],
      annotation: [
        { type: 'Scenario', description: 'SIGN-05: Incorrect sign-in details are rejected' },
        { type: 'UAT', description: 'UAT-02' }
      ]
    },
    async ({ navigationFlow, signInPage }) => {
      await test.step('I am on the Sign in screen', async () => {
        await navigationFlow.openSignIn();
      });

      await test.step('I enter incorrect sign-in details', async () => {
        await signInPage.emailInput().fill(signInData.unregisteredCredentials.email);
        await signInPage.passwordInput().fill(signInData.unregisteredCredentials.password);
      });

      await test.step('I select Sign in', async () => {
        await signInPage.signInButton().click();
      });

      await test.step('I should remain on the Sign in screen', async () => {
        await signInPage.expectOnPage();
        await expect(signInPage.signInHeading(), `Sign in heading to have text ${signInData.signInHeading}`).toHaveText(
          signInData.signInHeading
        );
      });

      await test.step('I should see a clear error message', async () => {
        await expect(
          signInPage.errorSummary(),
          `Error summary to contain text ${errorMessages.signIn.invalidCredentials}`
        ).toContainText(errorMessages.signIn.invalidCredentials);
      });

      await test.step('I should be able to correct my details and try again', async () => {
        await expect(signInPage.emailInput(), 'Email input to be editable').toBeEditable();
        await expect(signInPage.passwordInput(), 'Password input to be editable').toBeEditable();
        await expect(signInPage.signInButton(), 'Sign in button to be enabled').toBeEnabled();
      });
    }
  );

  // UNVERIFIED (OQ-G5): requires disposable account and email/API reset-code retrieval
  test.fixme(
    'Reset a forgotten password and sign in',
    {
      tag: ['@ui', '@regression', '@forgottenPassword', '@signIn', '@e2e'],
      annotation: { type: 'Scenario', description: 'RESET-13: I can create a new password' }
    },
    async ({ navigationFlow, forgottenPasswordPage, forgottenPasswordCodePage, recordsPage }) => {
      await test.step('I am a registered user who has forgotten my password', async () => {
        await navigationFlow.openForgottenPassword();
      });

      await test.step('I request a password reset code', async () => {
        await forgottenPasswordPage.expectOnPage();
        await forgottenPasswordCodePage.expectOnPage();
      });

      await test.step('I enter the code and a new password', async () => {
        // Blocked (OQ-G5): retrieve OTP from test inbox/API and complete Create your new password
      });

      await test.step('I should be able to sign in with the new password', async () => {
        // Blocked (OQ-G5): submit signInPage with updated password
      });

      await test.step('I should see my catch records', async () => {
        await recordsPage.expectOnPage();
        await expect(recordsPage.catchRecordsTable(), 'Catch records table to be visible').toBeVisible();
      });
    }
  );
});
