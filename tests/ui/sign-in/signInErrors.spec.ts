/**
 * Sign In validation errors for empty and incorrectly formatted email and password.
 * @author Randhir Patel
 * @since 2026-11-13
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { errorMessages, signInData } from '../../../test-data/testData';

const signInErrorCases = [
  {
    title: 'Displays an error when the email address is empty',
    stepLabel: 'The user taps Sign in with the email field empty',
    email: '',
    password: signInData.unregisteredCredentials.password,
    expectedErrors: [errorMessages.signIn.emailRequired],
    expectInlineErrors: true,
    scenario: 'SIGN-04: Email address and password are required; SIGN-15: Sign in meets accessibility standards'
  },
  {
    title: 'Displays an error when the password is empty',
    stepLabel: 'The user taps Sign in with the password field empty',
    email: signInData.unregisteredCredentials.email,
    password: '',
    expectedErrors: [errorMessages.signIn.passwordRequired],
    expectInlineErrors: true,
    scenario: 'SIGN-04: Email address and password are required; SIGN-15: Sign in meets accessibility standards'
  },
  {
    title: 'Displays both errors when email and password are empty',
    stepLabel: 'The user taps Sign in with both fields empty',
    email: '',
    password: '',
    expectedErrors: [errorMessages.signIn.emailRequired, errorMessages.signIn.passwordRequired],
    expectInlineErrors: true,
    scenario: 'SIGN-04: Email address and password are required; SIGN-15: Sign in meets accessibility standards'
  },
  {
    title: 'Displays an error when the email address format is invalid',
    stepLabel: 'The user taps Sign in with an incorrectly formatted email',
    email: signInData.invalidEmailFormat,
    password: signInData.unregisteredCredentials.password,
    expectedErrors: [errorMessages.signIn.emailInvalid],
    expectInlineErrors: false,
    scenario: 'SIGN-06: Email address in the wrong format; SIGN-15: Sign in meets accessibility standards'
  }
];

test.describe('Sign in error scenarios', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test.beforeEach(async ({ navigationFlow }) => {
    await test.step('The user is on the Sign In screen', async () => {
      await navigationFlow.openSignIn();
    });
  });

  for (const { title, stepLabel, email, password, expectedErrors, expectInlineErrors, scenario } of signInErrorCases) {
    test(
      title,
      {
        tag: ['@ui', '@regression', '@signIn'],
        annotation: { type: 'Scenario', description: scenario }
      },
      async ({ signInPage }) => {
        await test.step(stepLabel, async () => {
          await signInPage.login(email, password);
        });

        await test.step('The user remains on the Sign In screen', async () => {
          await signInPage.expectOnPage();
        });

        await test.step('Expected validation message(s) displayed', async () => {
          for (const [index, message] of expectedErrors.entries()) {
            await expect(signInPage.errorSummary(), `Error summary to contain text ${message}`).toContainText(message);
            if (expectInlineErrors) {
              await expect(
                signInPage.errorMessage().nth(index),
                `Inline error message to contain text ${message}`
              ).toContainText(message);
            }
          }
        });

        await test.step('Entered email is preserved and password is cleared', async () => {
          await expect(signInPage.emailInput(), `Email input to have value "${email}"`).toHaveValue(email);
          await expect(signInPage.passwordInput(), 'Password input to be cleared').toHaveValue('');
        });

        await test.step('The Sign In screen meets WCAG 2.2 AA accessibility standards', async () => {
          await signInPage.expectNoAccessibilityViolations();
        });
      }
    );
  }
});
