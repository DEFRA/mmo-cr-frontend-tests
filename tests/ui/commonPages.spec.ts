/**
 * Verify common public pages and cross-service footer/error/language persistence behaviour.
 * Traceability: HOME-28, E2E-18, E2E-19, E2E-20, E2E-21, E2E-22, E2E-23.
 *
 * @author Randhir Patel
 * @since 2026-12-17
 */
import { expect, test } from '../../fixtures/commonfixture';

test.describe('Common pages', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test(
    'I can read the privacy notice without signing in, including in Welsh',
    {
      tag: ['@ui', '@regression', '@commonPages'],
      annotation: { type: 'Scenario', description: 'E2E-19: I can read the privacy notice without signing in' }
    },
    async ({ navigationFlow, homePage, privacyNoticePage, i18n }) => {
      await test.step('I am not signed in on the homepage', async () => {
        await navigationFlow.openHomePage();
      });

      await test.step('I select "Privacy policy"', async () => {
        await homePage.footer.privacyPolicyLink().click();
      });

      await test.step('I should see the Privacy notice explaining MMO data handling', async () => {
        await privacyNoticePage.expectOnPage();
        await expect(privacyNoticePage.mainContent(), 'Privacy notice mentions MMO').toContainText(
          /Marine Management Organisation|MMO/i
        );
      });

      await test.step('It should be available in Welsh', async () => {
        await privacyNoticePage.switchToWelsh();
        await privacyNoticePage.expectLanguage('cy');
        await expect(
          privacyNoticePage.mainHeading(),
          `Welsh privacy notice heading to be ${i18n.t('commonPages.privacyNoticeHeading')}`
        ).toHaveText(i18n.t('commonPages.privacyNoticeHeading'));
      });
    }
  );

  test(
    'I can read about essential cookies and their durations',
    {
      tag: ['@ui', '@regression', '@commonPages'],
      annotation: [
        { type: 'Scenario', description: 'HOME-28: I can find out which cookies the service uses' },
        { type: 'Scenario', description: 'E2E-20: I can read about cookies' }
      ]
    },
    async ({ navigationFlow, cookiesPage }) => {
      await test.step('I open the cookies page', async () => {
        await navigationFlow.openPath('/cookies');
      });

      await test.step('I should see the service uses only essential cookies', async () => {
        await cookiesPage.expectOnPage();
        await expect(cookiesPage.cookiesTable(), 'Cookies table to be visible').toBeVisible();
        await expect(cookiesPage.mainContent(), 'Cookies page mentions essential cookies').toContainText(/essential/i);
      });

      await test.step('I should see session lasts 4 hours and lang lasts 1 year', async () => {
        await expect(cookiesPage.cookiesTable(), 'Cookies table lists session cookie').toContainText('session');
        await expect(cookiesPage.cookiesTable(), 'Cookies table lists 4 hours duration').toContainText(/4 hours/i);
        await expect(cookiesPage.cookiesTable(), 'Cookies table lists lang cookie').toContainText('lang');
        await expect(cookiesPage.cookiesTable(), 'Cookies table lists 1 year duration').toContainText(/1 year/i);
      });
    }
  );

  test(
    'Footer has a Cookies link on service pages',
    {
      tag: ['@ui', '@regression', '@commonPages'],
      annotation: [
        { type: 'Scenario', description: 'E2E-21: I can find the cookies page from every page' },
        { type: 'Defect', description: 'GAP-E01: footer does not include a Cookies link' }
      ]
    },
    async ({ navigationFlow, homePage }) => {
      await test.step('I am on the homepage', async () => {
        await navigationFlow.openHomePage();
      });

      await test.step('The footer should have a "Cookies" link to /cookies', async () => {
        await expect(homePage.footer.cookiesLink(), 'Footer Cookies link to be visible').toBeVisible();
        await expect(homePage.footer.cookiesLink(), 'Footer Cookies link to target /cookies').toHaveAttribute(
          'href',
          '/cookies'
        );
      });
    }
  );

  test(
    'A wrong address shows a helpful page not found',
    {
      tag: ['@ui', '@regression', '@commonPages'],
      annotation: [
        { type: 'Scenario', description: 'E2E-22: A wrong address shows a helpful page not found' },
        { type: 'Defect', description: 'GAP-E08: unknown routes show "404" heading with no help text' }
      ]
    },
    async ({ navigationFlow, notFoundPage }) => {
      await test.step('I open an address that does not exist in the service', async () => {
        await navigationFlow.openPath('/page-does-not-exist');
      });

      await test.step('I should see "Page not found" as the heading and helpful guidance', async () => {
        await notFoundPage.expectOnPage();
        await expect(notFoundPage.mainContent(), 'Not found page tells user to check the address').toContainText(
          /check the (web )?address/i
        );
      });
    }
  );

  test(
    'My Welsh language choice is remembered across pages and reloads',
    {
      tag: ['@ui', '@regression', '@commonPages', '@welshLanguage'],
      annotation: { type: 'Scenario', description: 'E2E-23: My language choice is remembered' }
    },
    async ({ navigationFlow, homePage, privacyNoticePage, signInPage }) => {
      await test.step('I select "Cymraeg" on the homepage', async () => {
        await navigationFlow.openHomePage();
        await homePage.switchToWelsh();
        await homePage.expectLanguage('cy');
      });

      await test.step('When I visit another page and return, the service stays in Welsh', async () => {
        await homePage.footer.privacyPolicyLink().click();
        await privacyNoticePage.expectLanguage('cy');
        await navigationFlow.openPath('/');
        await homePage.expectLanguage('cy');
        await homePage.reload();
        await homePage.expectLanguage('cy');
        await homePage.startNowButton().click();
        await signInPage.expectLanguage('cy');
      });
    }
  );
});
