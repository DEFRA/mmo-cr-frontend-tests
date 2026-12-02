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
    expectedErrors: [errorMessages.signIn.emailRequired]
  },
  {
    title: 'Displays an error when the password is empty',
    stepLabel: 'The user taps Sign in with the password field empty',
    email: signInData.unregisteredCredentials.email,
    password: '',
    expectedErrors: [errorMessages.signIn.passwordRequired]
  },
  {
    title: 'Displays both errors when email and password are empty',
    stepLabel: 'The user taps Sign in with both fields empty',
    email: '',
    password: '',
    expectedErrors: [errorMessages.signIn.emailRequired, errorMessages.signIn.passwordRequired]
  },
  {
    title: 'Displays an error when the email address format is invalid',
    stepLabel: 'The user taps Sign in with an incorrectly formatted email',
    email: signInData.invalidEmailFormat,
    password: signInData.unregisteredCredentials.password,
    expectedErrors: [errorMessages.signIn.emailInvalid]
  }
];

test.describe(
  'Sign in error scenarios',
  {
    annotation: { type: 'Defect', description: 'Sign-in validation errors bypassed by test environment auth stub' }
  },
  () => {
    test.use({ storageState: { cookies: [], origins: [] } });
    test.fixme();

    test.beforeEach(async ({ navigationFlow }) => {
      await test.step('The user is on the Sign In screen', async () => {
        await navigationFlow.openSignIn();
      });
    });

    for (const { title, stepLabel, email, password, expectedErrors } of signInErrorCases) {
      test(title, { tag: ['@ui', '@regression', '@signIn'] }, async ({ signInPage }) => {
        await test.step(stepLabel, async () => {
          await signInPage.login(email, password);
        });

        await test.step(`Expected validation message(s) displayed`, async () => {
          for (const message of expectedErrors) {
            await expect(signInPage.errorMessage(), `Error message to contain text ${message}`).toContainText(message);
          }
        });
      });
    }
  }
);
