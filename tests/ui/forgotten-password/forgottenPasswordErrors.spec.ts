/**
 * Validation errors on Reset your password and Enter your reset code screens.
 *
 * @author Randhir Patel
 * @since 2026-12-02
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { errorMessages, forgottenPasswordData, signInData } from '../../../test-data/testData';

const emailErrorCases = [
  {
    caseName: 'the email address is blank',
    email: '',
    errorMessage: errorMessages.forgottenPassword.emailRequired,
    scenario:
      'RESET-02: Email address is required to reset my password; RESET-17: Reset password pages meet accessibility standards'
  },
  {
    caseName: 'the email format is invalid',
    email: signInData.invalidEmailFormat,
    errorMessage: errorMessages.forgottenPassword.emailInvalid,
    scenario:
      'RESET-03: Email address must be in the right format; RESET-17: Reset password pages meet accessibility standards'
  }
];

const resetCodeErrorCases = [
  {
    caseName: 'the reset code is blank',
    code: '',
    errorMessage: errorMessages.forgottenPasswordCode.codeRequired,
    scenario: 'RESET-07: Reset code is required; RESET-17: Reset password pages meet accessibility standards'
  },
  {
    caseName: 'the reset code is wrong',
    code: forgottenPasswordData.incorrectResetCode,
    errorMessage: errorMessages.forgottenPasswordCode.codeIncorrect,
    scenario: 'RESET-08: Incorrect reset code is rejected; RESET-17: Reset password pages meet accessibility standards'
  }
];

test.describe('Forgotten password validation errors', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test.beforeEach(async ({ navigationFlow }) => {
    await test.step('The user is on the Reset your password page', async () => {
      await navigationFlow.openForgottenPassword();
    });
  });

  for (const { caseName, email, errorMessage, scenario } of emailErrorCases) {
    test(
      `Displays validation error on Reset your password when ${caseName}`,
      {
        tag: ['@ui', '@regression', '@forgottenPassword'],
        annotation: { type: 'Scenario', description: scenario }
      },
      async ({ forgottenPasswordPage }) => {
        await test.step(`The user submits the Reset your password form with "${email}"`, async () => {
          await forgottenPasswordPage.requestPasswordReset(email);
        });

        await test.step('The user remains on the Reset your password page', async () => {
          await forgottenPasswordPage.expectOnPage();
        });

        await test.step(`The expected email validation error "${errorMessage}" is displayed`, async () => {
          await expect(
            forgottenPasswordPage.errorSummary(),
            `Error summary to contain text ${errorMessage}`
          ).toContainText(errorMessage);
          await expect(
            forgottenPasswordPage.errorMessage(),
            `Inline error message to contain text ${errorMessage}`
          ).toContainText(errorMessage);
        });

        await test.step(`The Email address field retains "${email}"`, async () => {
          await expect(forgottenPasswordPage.emailInput(), `Email input to have value "${email}"`).toHaveValue(email);
        });

        await test.step('The Reset your password page meets WCAG 2.2 AA accessibility standards', async () => {
          await forgottenPasswordPage.expectNoAccessibilityViolations();
        });
      }
    );
  }

  for (const { caseName, code, errorMessage, scenario } of resetCodeErrorCases) {
    test(
      `Displays validation error on Enter your reset code when ${caseName}`,
      {
        tag: ['@ui', '@regression', '@forgottenPassword'],
        annotation: { type: 'Scenario', description: scenario }
      },
      async ({ forgottenPasswordPage, forgottenPasswordCodePage }) => {
        await test.step('The user is on the Enter your reset code page', async () => {
          await forgottenPasswordPage.requestPasswordReset(signInData.unregisteredCredentials.email);
          await forgottenPasswordCodePage.expectOnPage();
        });

        await test.step(`The user submits the Enter your reset code form with "${code}"`, async () => {
          await forgottenPasswordCodePage.submitResetCode(code);
        });

        await test.step('The user remains on the Enter your reset code page', async () => {
          await forgottenPasswordCodePage.expectOnPage();
        });

        await test.step(`The expected reset code validation error "${errorMessage}" is displayed`, async () => {
          await expect(
            forgottenPasswordCodePage.errorSummary(),
            `Error summary to contain text ${errorMessage}`
          ).toContainText(errorMessage);
          await expect(
            forgottenPasswordCodePage.errorMessage(),
            `Inline error message to contain text ${errorMessage}`
          ).toContainText(errorMessage);
        });

        await test.step('The Reset code field is cleared', async () => {
          await expect(forgottenPasswordCodePage.codeInput(), 'Reset code input to be cleared').toHaveValue('');
        });

        await test.step('The Enter your reset code page meets WCAG 2.2 AA accessibility standards', async () => {
          await forgottenPasswordCodePage.expectNoAccessibilityViolations();
        });
      }
    );
  }
});
