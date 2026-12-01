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
});
