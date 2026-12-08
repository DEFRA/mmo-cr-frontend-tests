/**
 * Display the home page.
 * Verify the home page provides the required guidance, controls, language options and links.
 *
 * @author Randhir Patel
 * @since 2026-11-16
 */
import { expect, test } from '../../fixtures/commonfixture';

test.describe('Home page', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test(
    'Displays the required controls and guidance on the home page',
    { tag: ['@ui', '@smoke', '@homePage'] },
    async ({ navigationFlow, homePage }) => {
      await test.step('Displays the required controls and content', async () => {
        await navigationFlow.openHomePage();

        await expect(homePage.mainContent(), 'Home page main content to match aria snapshot').toMatchAriaSnapshot(`
          - main:
            - text: Guidance
            - heading "How to record your catch" [level=1]
            - paragraph: A catch record includes details of the fish caught, including the species, weight, date and location of the catch. You must create a catch record for every fishing trip.
            - paragraph:
              - text: "From:"
              - link "Department for Environment, Food & Rural Affairs"
              - text: and
              - link "Marine Management Organisation"
            - text: Applies to England
            - paragraph: Contents
            - navigation "Contents":
              - list:
                - listitem:
                  - link "What we need from you":
                    - /url: "#what-we-need-from-you"
                - listitem:
                  - link "When to create your record":
                    - /url: "#when-to-create-your-record"
                - listitem:
                  - link "Special cases":
                    - /url: "#special-cases-ices-areas"
                - listitem:
                  - link "How to create a record":
                    - /url: "#how-to-create-a-record"
                - listitem:
                  - link "Get help":
                    - /url: "#get-help-with-your-record"
            - button "Print this page"
            - heading "What we need from you" [level=2]
            - heading "When to create your record" [level=2]
            - strong: Warning You need to create a catch record within 24 hours of landing your catch.
            - 'heading "Special cases: ICES areas" [level=2]'
            - heading "How to create a record" [level=2]
            - button "Start now"
            - heading "Get help with your record" [level=2]
        `);

        await expect(homePage.pageCaption(), 'Page caption to have text Guidance').toHaveText('Guidance');
        await expect(homePage.phaseBanner(), 'Phase banner to be visible').toBeVisible();
        await expect(homePage.languageSwitcher.container(), 'Container to be visible').toBeVisible();
        await expect(homePage.languageSwitcher.english(), 'English to be visible').toBeVisible();
        await expect(homePage.languageSwitcher.welsh(), 'Welsh to be visible').toBeVisible();

        await expect(homePage.startNowButton(), 'Start now button to have attribute').toHaveAttribute(
          'href',
          '/sign-in'
        );
        await expect(homePage.privacyPolicyLink(), 'Privacy policy link to be visible').toBeVisible();
        await expect(homePage.privacyPolicyLink(), 'Privacy policy link to have attribute').toHaveAttribute(
          'href',
          '/privacy-notice'
        );
        await expect(homePage.govukLogoLink(), 'GOV.UK header logo link to be visible').toBeVisible();
        await expect(homePage.govukLogoLink(), 'GOV.UK header logo link to point to GOV.UK').toHaveAttribute(
          'href',
          /gov\.uk/
        );
        await expect(homePage.serviceNameLink(), 'Service name link to point to homepage').toHaveAttribute('href', '/');

        // HOME-09, HOME-12, HOME-14: key guidance and helpline copy
        await expect(homePage.mainContent(), 'Guidance explains trip details and live weight').toContainText(
          'We need your trip details and the estimated live weight of your catch.'
        );
        await expect(homePage.mainContent(), 'Guidance explains ICES areas 4c, 7d or 7e and offline app').toContainText(
          /4c,\s*7d\s*or\s*7e/i
        );
        await expect(
          homePage.mainContent(),
          'Guidance states mobile app is required for offline recording'
        ).toContainText('You must use the mobile app for offline recording.');
        await expect(homePage.mainContent(), 'Help section displays phone number and opening hours').toContainText(
          '0300 020 3788'
        );
        await expect(homePage.mainContent(), 'Help section displays Monday to Friday 9am to 5pm').toContainText(
          'Monday to Friday, 9am to 5pm'
        );
        await expect(homePage.mainContent(), 'Help section explains call cost and automated line').toContainText(
          'Calls to 03 numbers cost the same as 01 or 02 calls.'
        );
        await expect(homePage.mainContent(), 'Help section mentions automated line').toContainText(
          'Outside these hours, leave a catch record on our automated line.'
        );

        // HOME-20: footer links
        await expect(homePage.footer.licenceLink(), 'Open Government Licence link to be visible').toBeVisible();
        await expect(homePage.footer.copyrightLink(), 'Crown copyright link to be visible').toBeVisible();
        await expect(homePage.footer.feedbackLink(), 'Footer feedback link to be visible').toBeVisible();
        await expect(
          homePage.footer.accessibilityStatementLink(),
          'Accessibility statement link to be visible'
        ).toBeVisible();
      });

      await test.step('Meets WCAG 2.2 AA accessibility standards', async () => {
        await homePage.expectNoAccessibilityViolations();
      });
    }
  );

  test(
    'Navigates to the corresponding section when a guidance link is selected',
    { tag: ['@ui', '@regression', '@homePage'] },
    async ({ navigationFlow, homePage }) => {
      await test.step('Guidance links navigate to the corresponding section', async () => {
        await navigationFlow.openHomePage();

        const testCases = [
          {
            link: homePage.guidanceContents.whatWeNeedFromYouLink(),
            heading: homePage.guidanceHeadings.whatWeNeedFromYouHeading(),
            hash: '#what-we-need-from-you'
          },
          {
            link: homePage.guidanceContents.whenToCreateYourRecordLink(),
            heading: homePage.guidanceHeadings.whenToCreateYourRecordHeading(),
            hash: '#when-to-create-your-record'
          },
          {
            link: homePage.guidanceContents.specialCasesLink(),
            heading: homePage.guidanceHeadings.specialCasesHeading(),
            hash: '#special-cases-ices-areas'
          },
          {
            link: homePage.guidanceContents.howToCreateARecordLink(),
            heading: homePage.guidanceHeadings.howToCreateARecordHeading(),
            hash: '#how-to-create-a-record'
          },
          {
            link: homePage.guidanceContents.getHelpLink(),
            heading: homePage.guidanceHeadings.getHelpWithYourRecordHeading(),
            hash: '#get-help-with-your-record'
          }
        ];

        for (const testCase of testCases) {
          await testCase.link.click();
          await expect(testCase.heading, 'Heading to be in viewport').toBeInViewport();
        }
      });
    }
  );

  test(
    'Opens the sign-in page when Start now is selected',
    { tag: ['@ui', '@smoke', '@homePage'] },
    async ({ navigationFlow, homePage, signInPage }) => {
      await test.step('Clicking Start now button navigates to sign-in page', async () => {
        await navigationFlow.openHomePage();
        await homePage.startNowButton().click();
        await signInPage.expectOnPage();
      });
    }
  );

  test(
    'Supports skip link and keyboard navigation across homepage controls',
    { tag: ['@ui', '@regression', '@homePage', '@accessibility'] },
    async ({ navigationFlow, homePage }) => {
      await test.step('I open the homepage and press Tab to reach Skip to main content', async () => {
        await navigationFlow.openHomePage();
        await homePage.tabUntilFocused(homePage.skipLink(), 5);
        await expect(homePage.skipLink(), 'Skip link to target main content').toHaveAttribute('href', '#main-content');
      });

      await test.step('I can reach contents links, Print this page and Start now using the keyboard', async () => {
        await homePage.tabUntilFocused(homePage.guidanceContents.whatWeNeedFromYouLink(), 20);
        await homePage.tabUntilFocused(homePage.printButton(), 15);
        await homePage.tabUntilFocused(homePage.startNowButton(), 15);
      });
    }
  );

  test(
    'Displays homepage without horizontal overflow on a 320px mobile screen',
    { tag: ['@ui', '@regression', '@homePage'] },
    async ({ navigationFlow, homePage }) => {
      await test.step('I open the homepage at 320px width', async () => {
        await homePage.page.setViewportSize({ width: 320, height: 568 });
        await navigationFlow.openHomePage();
      });

      await test.step('The guidance, language switcher and Start now are usable without sideways scrolling', async () => {
        await expect(homePage.languageSwitcher.container(), 'Language switcher to be visible').toBeVisible();
        await expect(homePage.startNowButton(), 'Start now button to be visible').toBeVisible();
        const hasHorizontalOverflow = await homePage.page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth
        );
        expect(hasHorizontalOverflow, 'Homepage should not overflow horizontally at 320px').toBe(false);
      });
    }
  );
});

test.describe('Home page header when signed in', () => {
  test(
    'Displays Home, Your account and Sign out navigation links when signed in',
    { tag: ['@ui', '@regression', '@homePage'] },
    async ({ createdRecords, navigationFlow, homePage }) => {
      void createdRecords;

      await test.step('I am signed in and open the homepage', async () => {
        await navigationFlow.openHomePage();
      });

      await test.step('Header displays Home, Your account and Sign out links', async () => {
        await expect(homePage.header.homeLink(), 'Home header link to be visible').toBeVisible();
        await expect(homePage.header.accountLink(), 'Your account header link to be visible').toBeVisible();
        await expect(homePage.header.signOutButton(), 'Sign out button to be visible').toBeVisible();
      });
    }
  );
});
