/**
 * Sign In screen content, email and password entry, successful and unsuccessful sign in,
 * session persistence, protected-page redirects, and navigation to the Forgot Password screen.
 * @author Randhir Patel
 * @since 2026-11-13
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { errorMessages, signInData } from '../../../test-data/testData';

const missingCredentialsReason = 'CATCH_RECORDING_EMAIL and CATCH_RECORDING_PASSWORD must be set in .env';

test.describe('Sign in form', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test(
    'Sign-in page displays the required controls',
    { tag: ['@ui', '@smoke', '@signIn'] },
    async ({ navigationFlow, signInPage }) => {
      await test.step('The user is on the Sign In screen', async () => {
        await navigationFlow.openSignIn();
      });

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

      await test.step('The Sign In screen meets WCAG 2.2 AA accessibility standards', async () => {
        await signInPage.expectNoAccessibilityViolations();
      });
    }
  );

  test(
    'Entered email address is shown in the Email field',
    { tag: ['@ui', '@regression', '@signIn'] },
    async ({ navigationFlow, signInPage }) => {
      await test.step('The user is on the Sign In screen', async () => {
        await navigationFlow.openSignIn();
      });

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
    async ({ testAccount, navigationFlow, signInPage, recordsPage }) => {
      test.skip(!testAccount?.email || !testAccount?.password, missingCredentialsReason);

      await test.step('The user is on the Sign In screen', async () => {
        await navigationFlow.openSignIn();
      });

      await test.step('The user signs in with a valid email address surrounded by spaces', async () => {
        await signInPage.login(`  ${testAccount!.email}  `, testAccount!.password);
      });

      await test.step('The user is signed in and taken to the home screen', async () => {
        await recordsPage.expectOnPage();
      });
    }
  );

  test(
    'Password is masked when entered',
    { tag: ['@ui', '@regression', '@signIn'] },
    async ({ navigationFlow, signInPage }) => {
      await test.step('The user is on the Sign In screen', async () => {
        await navigationFlow.openSignIn();
      });

      await test.step('The user enters a password', async () => {
        await signInPage.passwordInput().fill(signInData.unregisteredCredentials.password);
      });

      await test.step('The password is masked', async () => {
        await expect(signInPage.passwordInput(), 'Password input to have attribute').toHaveAttribute(
          'type',
          'password'
        );
      });
    }
  );

  test(
    'Opens the records page when sign-in credentials are valid',
    { tag: ['@ui', '@smoke', '@signIn'] },
    async ({ testAccount, navigationFlow, signInPage, recordsPage, accountPage }) => {
      test.skip(!testAccount?.email || !testAccount?.password, missingCredentialsReason);

      await test.step('The user is on the Sign In screen', async () => {
        await navigationFlow.openSignIn();
      });

      await test.step('The user enters valid credentials and taps Sign in', async () => {
        await signInPage.login(testAccount!.email, testAccount!.password);
      });

      await test.step('The user is taken to the application home screen', async () => {
        await recordsPage.expectOnPage();
      });

      await test.step('The authenticated session persists when reloading and opening the account page', async () => {
        await recordsPage.reload();
        await recordsPage.expectOnPage();
        await navigationFlow.openAccount();
        await accountPage.expectOnPage();
        await expect(accountPage.header.signOutButton(), 'Sign out button to be visible').toBeVisible();
      });
    }
  );

  test(
    'Displays an error when sign-in credentials are invalid',
    { tag: ['@ui', '@regression', '@signIn'] },
    async ({ navigationFlow, signInPage }) => {
      await test.step('The user is on the Sign In screen', async () => {
        await navigationFlow.openSignIn();
      });

      await test.step('The user enters incorrect credentials and taps Sign in', async () => {
        await signInPage.login(signInData.unregisteredCredentials.email, signInData.unregisteredCredentials.password);
      });

      await test.step('The user remains on the Sign In screen', async () => {
        await signInPage.expectOnPage();
      });

      await test.step(`"${errorMessages.signIn.invalidCredentials}" is displayed`, async () => {
        await expect(
          signInPage.errorSummary(),
          `Error summary to contain text ${errorMessages.signIn.invalidCredentials}`
        ).toContainText(errorMessages.signIn.invalidCredentials);
      });

      await test.step('The entered email address remains populated and the password field is cleared', async () => {
        await expect(
          signInPage.emailInput(),
          `Email input to keep value ${signInData.unregisteredCredentials.email}`
        ).toHaveValue(signInData.unregisteredCredentials.email);
        await expect(signInPage.passwordInput(), 'Password input to be cleared').toHaveValue('');
      });
    }
  );

  test(
    'Forgotten password link opens the Forgot Password screen',
    { tag: ['@ui', '@regression', '@signIn'] },
    async ({ navigationFlow, signInPage, forgottenPasswordPage }) => {
      await test.step('The user is on the Sign In screen', async () => {
        await navigationFlow.openSignIn();
      });

      await test.step('The user taps "Forgotten your password?"', async () => {
        await signInPage.forgotPasswordLink().click();
      });

      await test.step('The Forgot Password screen is opened', async () => {
        await forgottenPasswordPage.expectOnPage();
        await expect(forgottenPasswordPage.emailInput(), 'Email input to be visible').toBeVisible();
        await expect(forgottenPasswordPage.sendResetCodeButton(), 'Send reset code button to be visible').toBeVisible();
      });
    }
  );

  for (const path of signInData.protectedRoutes) {
    test(
      `Redirects unauthenticated user to Sign In from ${path}`,
      { tag: ['@ui', '@regression', '@signIn'] },
      async ({ navigationFlow, signInPage }) => {
        await test.step(`The user navigates directly to "${path}"`, async () => {
          await navigationFlow.openProtectedPage(path);
        });

        await test.step('The user is redirected to the Sign In screen', async () => {
          await signInPage.expectOnPage();
        });
      }
    );
  }

  test(
    'Displays the Sign in page without horizontal overflow on a 320px mobile screen',
    { tag: ['@ui', '@regression', '@signIn'] },
    async ({ navigationFlow, signInPage }) => {
      await test.step('I open the Sign in page at 320px width', async () => {
        await signInPage.page.setViewportSize({ width: 320, height: 568 });
        await navigationFlow.openSignIn();
      });

      await test.step('All form controls fit without horizontal scrolling', async () => {
        await expect(signInPage.emailInput(), 'Email input to be visible').toBeVisible();
        await expect(signInPage.passwordInput(), 'Password input to be visible').toBeVisible();
        await expect(signInPage.signInButton(), 'Sign in button to be visible').toBeVisible();
        const hasHorizontalOverflow = await signInPage.page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth
        );
        expect(hasHorizontalOverflow, 'Sign in page should not overflow horizontally at 320px').toBe(false);
      });
    }
  );
});
