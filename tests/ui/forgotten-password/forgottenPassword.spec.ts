/**
 * Forgotten password screen controls, reset-code flow for unregistered emails, and resend-code behaviour.
 *
 * @author Randhir Patel
 * @since 2026-12-02
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { signInData } from '../../../test-data/testData';

test.describe('Forgotten password', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test.beforeEach(async ({ navigationFlow }) => {
    await test.step('The user is on the Reset your password page', async () => {
      await navigationFlow.openForgottenPassword();
    });
  });

  test(
    'Displays the required controls on Reset your password',
    { tag: ['@ui', '@smoke', '@forgottenPassword'] },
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
    { tag: ['@ui', '@regression', '@forgottenPassword'] },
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

  test.fixme(
    'Selecting Send a new code returns to Reset your password with a blank email address',
    {
      tag: ['@ui', '@regression', '@forgottenPassword'],
      annotation: {
        type: 'Defect',
        description:
          'AC11 mismatch: clicking Send a new code stays on /forgotten-password/code with a success banner instead of returning to /forgotten-password with a blank email field'
      }
    },
    async ({ forgottenPasswordPage, forgottenPasswordCodePage }) => {
      await test.step('The user has navigated to the Enter your reset code page', async () => {
        await forgottenPasswordPage.requestPasswordReset(signInData.unregisteredCredentials.email);
        await forgottenPasswordCodePage.expectOnPage();
      });

      await test.step('The user selects Send a new code', async () => {
        await forgottenPasswordCodePage.clickResendCode();
      });

      await test.step('The user is returned to the Reset your password page', async () => {
        await forgottenPasswordPage.expectOnPage();
      });

      await test.step('The Email address field is blank', async () => {
        await expect(forgottenPasswordPage.emailInput(), 'Email address input to be blank').toHaveValue('');
      });
    }
  );

  test(
    'Redirects back to Reset your password when reset steps are skipped directly',
    { tag: ['@ui', '@regression', '@forgottenPassword'] },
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
    { tag: ['@ui', '@regression', '@forgottenPassword'] },
    async ({ forgottenPasswordPage, forgottenPasswordCodePage }) => {
      await test.step('I open Reset your password at 320px width', async () => {
        await forgottenPasswordPage.page.setViewportSize({ width: 320, height: 568 });
        await forgottenPasswordPage.expectOnPage();
        const resetOverflow = await forgottenPasswordPage.page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth
        );
        expect(resetOverflow, 'Reset password page should not overflow horizontally at 320px').toBe(false);
      });

      await test.step('I proceed to Enter your reset code at 320px width', async () => {
        await forgottenPasswordPage.requestPasswordReset(signInData.unregisteredCredentials.email);
        await forgottenPasswordCodePage.expectOnPage();
        const codeOverflow = await forgottenPasswordCodePage.page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth
        );
        expect(codeOverflow, 'Enter reset code page should not overflow horizontally at 320px').toBe(false);
      });
    }
  );
});
