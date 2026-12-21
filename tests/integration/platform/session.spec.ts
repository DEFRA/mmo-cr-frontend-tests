/**
 * Session handling against the real frontend session store (Redis) and backend token validation:
 * signing out ends the server-side session, protected pages need a session, and a token the
 * backends reject signs the user out.
 *
 * @since 2026-12-13
 */
import { expect, test } from '../../../fixtures/integrationFixture';
import { readSession } from '../support/session';

const protectedPaths = ['/records', '/account', '/select-vessel', '/add-port', '/check-answers'];
const publicPaths = ['/', '/cookies', '/privacy-notice'];

test.describe('Session', { tag: '@integration' }, () => {
  test('signing out ends the server-side session', async ({ page, recordsPage, sessionId, signInPage }) => {
    await page.goto('/records');
    await recordsPage.expectOnPage();
    expect(await readSession(sessionId)).toMatchObject({ signedIn: true });

    await recordsPage.header.signOutButton().click();
    await expect(page).toHaveURL(/\/signed-out$/);
    expect(await readSession(sessionId), 'the Redis session is deleted').toBeNull();

    await page.goto('/records');
    await signInPage.expectOnPage();
  });

  test.describe('when signed out', () => {
    test.use({ signedIn: false });

    test('protected pages redirect to sign in and public pages are available', async ({ page, signInPage }) => {
      for (const path of protectedPaths) {
        await page.goto(path);
        await signInPage.expectOnPage();
      }
      await signInPage.expectNoAccessibilityViolations();

      for (const path of publicPaths) {
        const response = await page.goto(path);
        expect(response?.status(), path).toBe(200);
        await expect(signInPage.pageHeading(), path).toHaveCount(0);
      }
    });
  });

  test.describe('with a token the backends do not trust', () => {
    test.use({ sessionToken: 'untrusted' });

    test('the user is signed out and asked to sign in again', async ({ page, sessionId, signInPage }) => {
      await page.goto('/records');

      await signInPage.expectOnPage();
      await expect(signInPage.mainContent()).toContainText('Your session has expired. Sign in again to continue.');
      expect(await readSession(sessionId), 'the Redis session is deleted').toBeNull();
    });
  });
});
