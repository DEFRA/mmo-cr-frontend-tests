/**
 * Sign In screen content, email and password entry, successful and unsuccessful sign in,
 * and navigation to the Forgot Password screen.
 * @author Randhir Patel
 * @since 2026-11-13
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { errorMessages, signInData } from '../../../test-data/testData';

const missingCredentialsReason = 'CATCH_RECORDING_EMAIL and CATCH_RECORDING_PASSWORD must be set in .env';

test.describe('Sign in form', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test.beforeEach(async ({ navigationFlow }) => {
    await test.step('The user is on the Sign In screen', async () => {
      await navigationFlow.openSignIn();
    });
  });

  test('Sign-in page displays the required controls', { tag: ['@ui', '@smoke', '@signIn'] }, async ({ signInPage }) => {
    await test.step('The application logo is displayed', async () => {
      await expect(signInPage.appLogo(), 'App logo to be visible').toBeVisible();
    });

    await test.step('The "Sign in" heading is displayed', async () => {
      await expect(signInPage.signInHeading(), 'Sign in heading to have text Sign in').toHaveText('Sign in');
    });

    await test.step('The Email address and Password fields are displayed', async () => {
      await expect(signInPage.emailInput(), 'Email input to be visible').toBeVisible();
      await expect(signInPage.passwordInput(), 'Password input to be visible').toBeVisible();
    });

    await test.step('The Sign in button is displayed', async () => {
      await expect(signInPage.signInButton(), 'Sign in button to be visible').toBeVisible();
    });

    await test.step('The "Having trouble signing in?" section is displayed', async () => {
      await expect(signInPage.troubleHeading(), 'Trouble heading to be visible').toBeVisible();
    });

    await test.step('The "Forgotten your password?" and "Create an account" links are displayed', async () => {
      await expect(signInPage.forgotPasswordLink(), 'Forgot password link to have attribute').toHaveAttribute(
        'href',
        '/forgotten-password'
      );
      await expect(signInPage.registerLink(), 'Register link to be visible').toBeVisible();
    });
  });

  test(
    'Entered email address is shown in the Email field',
    { tag: ['@ui', '@regression', '@signIn'] },
    async ({ signInPage }) => {
      await test.step('The user enters an email address', async () => {
        await signInPage.emailInput().fill(signInData.unregisteredCredentials.email);
      });

      await test.step('The entered value is displayed in the Email field', async () => {
        await expect(
          signInPage.emailInput(),
          `Email input to have value ${signInData.unregisteredCredentials.email}`
        ).toHaveValue(signInData.unregisteredCredentials.email);
      });
    }
  );

  test(
    'Leading and trailing spaces in the email address are removed',
    { tag: ['@ui', '@regression', '@signIn'] },
    async ({ testAccount, signInPage, recordsPage }) => {
      test.skip(!testAccount?.email || !testAccount?.password, missingCredentialsReason);

      await test.step('The user signs in with a valid email address surrounded by spaces', async () => {
        await signInPage.login(`  ${testAccount!.email}  `, testAccount!.password);
      });

      await test.step('The user is signed in and taken to the home screen', async () => {
        await recordsPage.expectOnPage();
      });
    }
  );

  test('Password is masked when entered', { tag: ['@ui', '@regression', '@signIn'] }, async ({ signInPage }) => {
    await test.step('The user enters a password', async () => {
      await signInPage.passwordInput().fill(signInData.unregisteredCredentials.password);
    });

    await test.step('The password is masked', async () => {
      await expect(signInPage.passwordInput(), 'Password input to have attribute').toHaveAttribute('type', 'password');
    });
  });

  test(
    'Opens the records page when sign-in credentials are valid',
    { tag: ['@ui', '@smoke', '@signIn'] },
    async ({ testAccount, signInPage, recordsPage }) => {
      test.skip(!testAccount?.email || !testAccount?.password, missingCredentialsReason);

      await test.step('The user enters valid credentials and taps Sign in', async () => {
        await signInPage.login(testAccount!.email, testAccount!.password);
      });

      await test.step('The user is taken to the application home screen', async () => {
        await recordsPage.expectOnPage();
      });
    }
  );

  // Blocked: test environment auth stub redirects to /records without validating credentials (same as UAT-02)
  test.fixme(
    'Displays an error when sign-in credentials are invalid',
    {
      tag: ['@ui', '@regression', '@signIn'],
      annotation: {
        type: 'Defect',
        description: 'Sign-in credential validation bypassed by test environment auth stub'
      }
    },
    async ({ signInPage }) => {
      await test.step('The user enters incorrect credentials and taps Sign in', async () => {
        await signInPage.login(signInData.unregisteredCredentials.email, signInData.unregisteredCredentials.password);
      });

      await test.step('The user remains on the Sign In screen', async () => {
        await signInPage.expectOnPage();
      });

      await test.step(`"${errorMessages.signIn.invalidCredentials}" is displayed`, async () => {
        await expect(
          signInPage.errorMessage(),
          `Error message to contain text ${errorMessages.signIn.invalidCredentials}`
        ).toContainText(errorMessages.signIn.invalidCredentials);
      });
    }
  );

  test(
    'Forgotten password link opens the Forgot Password screen',
    { tag: ['@ui', '@regression', '@signIn'] },
    async ({ signInPage, forgottenPasswordPage }) => {
      await test.step('The user taps "Forgotten your password?"', async () => {
        await signInPage.forgotPasswordLink().click();
      });

      await test.step('The Forgot Password screen is opened', async () => {
        await forgottenPasswordPage.expectOnPage();
        await expect(forgottenPasswordPage.emailInput(), 'Email input to be visible').toBeVisible();
        await expect(
          forgottenPasswordPage.sendResetCodeButton(),
          'Send reset code button to be visible'
        ).toBeVisible();
      });
    }
  );
});
