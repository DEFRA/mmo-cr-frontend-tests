/**
 * Sign In screen content, email and password entry, successful and unsuccessful sign in,
 * session persistence, protected-page redirects, and navigation to the Forgot Password screen.
 * @author Randhir Patel
 * @since 2026-11-13
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { errorMessages, signInData } from '../../../test-data/testData';

const missingCredentialsReason = 'CATCH_RECORDING_EMAIL and CATCH_RECORDING_PASSWORD must be set in .env';
const errorTitlePattern = /^Error: /;

const protectedRouteScenarios: Record<string, string> = {
  '/records': 'SIGN-10: Pages with catch information ask me to sign in first; DASH-14: Dashboard requires sign-in',
  '/account':
    'SIGN-10: Pages with catch information ask me to sign in first; ACC-29: I must be signed in to see my account',
  '/select-vessel': 'VES-14: Vessel question requires sign-in',
  '/check-answers': 'CYR-28: I must be signed in to review a record',
  '/confirmation': 'CONF-17: I must be signed in to see a confirmation'
};

test.describe('Sign in form', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test(
    'Sign-in page displays the required controls',
    {
      tag: ['@ui', '@smoke', '@signIn'],
      annotation: [
        { type: 'Scenario', description: 'SIGN-01: Sign in page shows the fields and help I need' },
        { type: 'Scenario', description: 'SIGN-15: Sign in meets accessibility standards' }
      ]
    },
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
    {
      tag: ['@ui', '@regression', '@signIn'],
      annotation: { type: 'Scenario', description: 'SIGN-01: Sign in page shows the fields and help I need' }
    },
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
    {
      tag: ['@ui', '@regression', '@signIn'],
      annotation: { type: 'Scenario', description: 'SIGN-03: Registered fisher signs in' }
    },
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
    {
      tag: ['@ui', '@regression', '@signIn'],
      annotation: {
        type: 'Scenario',
        description: 'SIGN-07: My password is hidden and my browser can fill in my details'
      }
    },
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
    {
      tag: ['@ui', '@smoke', '@signIn'],
      annotation: { type: 'Scenario', description: 'SIGN-03: Registered fisher signs in' }
    },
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
    {
      tag: ['@ui', '@regression', '@signIn'],
      annotation: { type: 'Scenario', description: 'SIGN-05: Incorrect sign-in details are rejected' }
    },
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
    {
      tag: ['@ui', '@regression', '@signIn'],
      annotation: { type: 'Scenario', description: 'RESET-01: I can ask to reset a forgotten password' }
    },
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

  for (const path of [...signInData.protectedRoutes, ...signInData.additionalProtectedRoutes]) {
    test(
      `Redirects unauthenticated user to Sign In from ${path}`,
      {
        tag: ['@ui', '@regression', '@signIn'],
        annotation: {
          type: 'Scenario',
          description: protectedRouteScenarios[path] ?? 'SIGN-10: Pages with catch information ask me to sign in first'
        }
      },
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
    'After signing in I return to the protected page I originally requested',
    {
      tag: ['@ui', '@regression', '@signIn'],
      annotation: [
        { type: 'Scenario', description: 'SIGN-11: After signing in I return to the page I asked for' },
        { type: 'Decision', description: 'DEC-008: verify post-login redirect returns to /account' }
      ]
    },
    async ({ testAccount, navigationFlow, signInPage, accountPage }) => {
      test.skip(!testAccount?.email || !testAccount?.password, missingCredentialsReason);

      await test.step('I am signed out and request "Your account" directly', async () => {
        await navigationFlow.openProtectedPage('/account');
        await signInPage.expectOnPage();
      });

      await test.step('I sign in with valid credentials', async () => {
        await signInPage.login(testAccount!.email, testAccount!.password);
      });

      await test.step('I should be taken directly to "Your account"', async () => {
        await accountPage.expectOnPage();
      });
    }
  );

  test(
    'Displays the Sign in page without horizontal overflow on a 320px mobile screen',
    {
      tag: ['@ui', '@regression', '@signIn'],
      annotation: { type: 'Scenario', description: 'SIGN-16: Sign in works on a small mobile screen' }
    },
    async ({ navigationFlow, signInPage }) => {
      await test.step('I open the Sign in page at 320px width', async () => {
        await signInPage.setMobileViewport();
        await navigationFlow.openSignIn();
      });

      await test.step('All form controls fit without horizontal scrolling', async () => {
        await expect(signInPage.emailInput(), 'Email input to be visible').toBeVisible();
        await expect(signInPage.passwordInput(), 'Password input to be visible').toBeVisible();
        await expect(signInPage.signInButton(), 'Sign in button to be visible').toBeVisible();
        await signInPage.expectNoHorizontalOverflow();
      });
    }
  );

  test(
    'My browser can fill in my sign-in details',
    {
      tag: ['@ui', '@regression', '@signIn'],
      annotation: {
        type: 'Scenario',
        description: 'SIGN-07: My password is hidden and my browser can fill in my details'
      }
    },
    async ({ navigationFlow, signInPage }) => {
      await test.step('I am on the "Sign in" page', async () => {
        await navigationFlow.openSignIn();
      });

      await test.step('My browser or password manager should be able to fill in my email address', async () => {
        await expect(signInPage.emailInput(), 'Email input to allow autofill').toHaveAttribute(
          'autocomplete',
          signInData.autocomplete.email
        );
      });

      await test.step('My browser or password manager should be able to fill in my password', async () => {
        await expect(signInPage.passwordInput(), 'Password input to allow autofill').toHaveAttribute(
          'autocomplete',
          signInData.autocomplete.password
        );
      });
    }
  );

  test(
    'Back link returns me to the homepage',
    {
      tag: ['@ui', '@regression', '@signIn'],
      annotation: [
        { type: 'Scenario', description: 'SIGN-09: Back link returns me to the homepage' },
        { type: 'Defect', description: 'ISS-007: Back goes to /guidance, which shows "Page not found"' }
      ]
    },
    async ({ navigationFlow, signInPage, homePage }) => {
      await test.step('I opened the "Sign in" page from the homepage', async () => {
        await navigationFlow.openSignIn();
      });

      await test.step('I select "Back"', async () => {
        await signInPage.common.backLink().click();
      });

      await test.step('I should return to the homepage "How to record your catch"', async () => {
        await homePage.expectOnPage();
      });
    }
  );

  test(
    'Sign in page with an error is announced as an error',
    {
      tag: ['@ui', '@regression', '@signIn'],
      annotation: [
        { type: 'Scenario', description: 'SIGN-14: Error pages are announced as errors' },
        { type: 'Defect', description: 'ISS-009: the browser title does not start with "Error:"' }
      ]
    },
    async ({ navigationFlow, signInPage }) => {
      await test.step('I am on the "Sign in" page', async () => {
        await navigationFlow.openSignIn();
      });

      await test.step('I submit the form with an error', async () => {
        await signInPage.signInButton().click();
        await signInPage.expectOnPage();
      });

      await test.step('The browser tab title should start with "Error:"', async () => {
        await signInPage.expectTitle(errorTitlePattern);
      });
    }
  );
});
