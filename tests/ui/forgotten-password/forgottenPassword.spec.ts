/**
 * Forgotten password screen controls, reset-code flow for unregistered emails, resend-code behaviour,
 * Back navigation and error page titles.
 *
 * @author Randhir Patel
 * @since 2026-12-02
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { signInData } from '../../../test-data/testData';

const errorTitlePattern = /^Error: /;

test.describe('Forgotten password', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test.beforeEach(async ({ navigationFlow }) => {
    await test.step('The user is on the Reset your password page', async () => {
      await navigationFlow.openForgottenPassword();
    });
  });

  test(
    'Displays the required controls on Reset your password',
    {
      tag: ['@ui', '@smoke', '@forgottenPassword'],
      annotation: [
        { type: 'Scenario', description: 'RESET-01: I can ask to reset a forgotten password' },
        { type: 'Scenario', description: 'RESET-17: Reset password pages meet accessibility standards' }
      ]
    },
    async ({ forgottenPasswordPage }) => {
      await test.step('The Reset your password heading is displayed', async () => {
        await expect(forgottenPasswordPage.pageHeading(), 'Reset your password heading to be visible').toBeVisible();
      });

      await test.step('The supporting instructions for entering the sign-in email address are displayed', async () => {
        await expect(forgottenPasswordPage.instructions(), 'Reset password instructions to be visible').toBeVisible();
      });

      await test.step('The Email address field and hint are displayed', async () => {
        await expect(forgottenPasswordPage.emailInput(), 'Email address input to be visible').toBeVisible();
        await expect(forgottenPasswordPage.emailHint(), 'Email address hint to be visible').toBeVisible();
      });

      await test.step('The Send reset code button is displayed', async () => {
        await expect(forgottenPasswordPage.sendResetCodeButton(), 'Send reset code button to be visible').toBeVisible();
      });

      await test.step('The Reset your password page meets WCAG 2.2 AA accessibility standards', async () => {
        await forgottenPasswordPage.expectNoAccessibilityViolations();
      });
    }
  );

  test(
    'Proceeds to Enter your reset code when an unregistered valid-format email is submitted',
    {
      tag: ['@ui', '@regression', '@forgottenPassword'],
      annotation: [
        { type: 'Scenario', description: 'RESET-04: Reset does not reveal whether an account exists' },
        { type: 'Scenario', description: 'RESET-06: Enter your reset code page explains what to do' },
        { type: 'Scenario', description: 'RESET-17: Reset password pages meet accessibility standards' }
      ]
    },
    async ({ forgottenPasswordPage, forgottenPasswordCodePage }) => {
      await test.step('The user enters an unregistered valid-format email address and selects Send reset code', async () => {
        await forgottenPasswordPage.requestPasswordReset(signInData.unregisteredCredentials.email);
      });

      await test.step('The Enter your reset code page is displayed', async () => {
        await forgottenPasswordCodePage.expectOnPage();
      });

      await test.step('The Reset code field, supporting instructions, expiry notice, Continue button and Send a new code button are displayed', async () => {
        await expect(forgottenPasswordCodePage.instructions(), 'Reset code instructions to be visible').toBeVisible();
        await expect(forgottenPasswordCodePage.expiryNotice(), 'Reset code expiry notice to be visible').toBeVisible();
        await expect(forgottenPasswordCodePage.codeInput(), 'Reset code input to be visible').toBeVisible();
        await expect(forgottenPasswordCodePage.continueButton(), 'Continue button to be visible').toBeVisible();
        await expect(
          forgottenPasswordCodePage.resendCodeButton(),
          'Send a new code button to be visible'
        ).toBeVisible();
      });

      await test.step('The Enter your reset code page meets WCAG 2.2 AA accessibility standards', async () => {
        await forgottenPasswordCodePage.expectNoAccessibilityViolations();
      });
    }
  );

  test(
    'I can request a new reset code',
    {
      tag: ['@ui', '@regression', '@forgottenPassword'],
      annotation: { type: 'Scenario', description: 'RESET-10: I can request a new reset code' }
    },
    async ({ forgottenPasswordPage, forgottenPasswordCodePage, i18n }) => {
      await test.step('I have requested a reset code', async () => {
        await forgottenPasswordPage.requestPasswordReset(signInData.unregisteredCredentials.email);
        await forgottenPasswordCodePage.expectOnPage();
      });

      await test.step('I select "Send a new code"', async () => {
        await forgottenPasswordCodePage.clickResendCode();
      });

      await test.step(`I should see a success message "${i18n.t('forgottenPasswordCode.resendSuccessMessage')}"`, async () => {
        await expect(
          forgottenPasswordCodePage.resendSuccessBanner(),
          'Resend success banner to be visible'
        ).toBeVisible();
      });

      await test.step('I should stay on the "Enter your reset code" page', async () => {
        await forgottenPasswordCodePage.expectOnPage();
      });
    }
  );

  test(
    'Back link returns me to Sign in',
    {
      tag: ['@ui', '@regression', '@forgottenPassword'],
      annotation: { type: 'Scenario', description: 'RESET-01: I can ask to reset a forgotten password' }
    },
    async ({ forgottenPasswordPage, signInPage }) => {
      await test.step('I select "Back"', async () => {
        await forgottenPasswordPage.common.backLink().click();
      });

      await test.step('I should return to the "Sign in" page', async () => {
        await signInPage.expectOnPage();
      });
    }
  );

  test(
    'Reset your password page with an error is announced as an error',
    {
      tag: ['@ui', '@regression', '@forgottenPassword'],
      annotation: [
        { type: 'Scenario', description: 'SIGN-14: Error pages are announced as errors' },
        { type: 'Defect', description: 'ISS-009: the browser title does not start with "Error:"' }
      ]
    },
    async ({ forgottenPasswordPage }) => {
      await test.step('I select "Send reset code" without entering an email address', async () => {
        await forgottenPasswordPage.sendResetCodeButton().click();
        await forgottenPasswordPage.expectOnPage();
      });

      await test.step('The browser tab title should start with "Error:"', async () => {
        await forgottenPasswordPage.expectTitle(errorTitlePattern);
      });
    }
  );

  test(
    'Enter your reset code page with an error is announced as an error',
    {
      tag: ['@ui', '@regression', '@forgottenPassword'],
      annotation: [
        { type: 'Scenario', description: 'SIGN-14: Error pages are announced as errors' },
        { type: 'Defect', description: 'ISS-009: the browser title does not start with "Error:"' }
      ]
    },
    async ({ forgottenPasswordPage, forgottenPasswordCodePage }) => {
      await test.step('I have requested a reset code', async () => {
        await forgottenPasswordPage.requestPasswordReset(signInData.unregisteredCredentials.email);
        await forgottenPasswordCodePage.expectOnPage();
      });

      await test.step('I select "Continue" without entering a code', async () => {
        await forgottenPasswordCodePage.continueButton().click();
        await forgottenPasswordCodePage.expectOnPage();
      });

      await test.step('The browser tab title should start with "Error:"', async () => {
        await forgottenPasswordCodePage.expectTitle(errorTitlePattern);
      });
    }
  );

  test(
    'Redirects back to Reset your password when reset steps are skipped directly',
    {
      tag: ['@ui', '@regression', '@forgottenPassword'],
      annotation: { type: 'Scenario', description: 'RESET-11: I cannot skip steps in the reset journey' }
    },
    async ({ forgottenPasswordPage }) => {
      for (const path of ['/forgotten-password/code', '/forgotten-password/new-password']) {
        await test.step(`Navigating directly to ${path} redirects to Reset your password`, async () => {
          await forgottenPasswordPage.goto(path);
          await forgottenPasswordPage.expectOnPage();
        });
      }
    }
  );

  test(
    'Displays Reset your password and Enter your reset code without horizontal overflow at 320px',
    {
      tag: ['@ui', '@regression', '@forgottenPassword'],
      annotation: { type: 'Scenario', description: 'RESET-17: Reset password pages meet accessibility standards' }
    },
    async ({ forgottenPasswordPage, forgottenPasswordCodePage }) => {
      await test.step('I open Reset your password at 320px width', async () => {
        await forgottenPasswordPage.setMobileViewport();
        await forgottenPasswordPage.expectOnPage();
        await forgottenPasswordPage.expectNoHorizontalOverflow();
      });

      await test.step('I proceed to Enter your reset code at 320px width', async () => {
        await forgottenPasswordPage.requestPasswordReset(signInData.unregisteredCredentials.email);
        await forgottenPasswordCodePage.expectOnPage();
        await forgottenPasswordCodePage.expectNoHorizontalOverflow();
      });
    }
  );
});
