/**
 * Display the home page.
 * Verify the home page provides the required guidance, controls, language options and links.
 *
 * @author Randhir Patel
 * @since 2026-11-16
 */
import { expect, test } from '../../fixtures/commonfixture';
import { escapeRegExp } from '../../pages/shared/basePage';
import { type HomePage } from '../../pages/account/homePage';
import { externalLinks } from '../../test-data/testData';

type LinkCase = {
  name: string;
  destination: string;
  link: (homePage: HomePage) => ReturnType<HomePage['defraLink']>;
  expectedHref: string | RegExp;
  scenario: string;
  defect?: string;
};

const publisherLinks: LinkCase[] = [
  {
    name: 'Department for Environment, Food & Rural Affairs',
    destination: 'the GOV.UK Department for Environment, Food & Rural Affairs page',
    link: (homePage) => homePage.defraLink(),
    expectedHref: externalLinks.defra,
    scenario: 'HOME-05: Publisher links open the organisation pages'
  },
  {
    name: 'Marine Management Organisation',
    destination: 'the GOV.UK Marine Management Organisation page',
    link: (homePage) => homePage.mmoLink(),
    expectedHref: externalLinks.mmo,
    scenario: 'HOME-05: Publisher links open the organisation pages'
  }
];

const appStoreLinks: LinkCase[] = [
  {
    name: 'Android',
    destination: 'Google Play',
    link: (homePage) => homePage.androidAppLink(),
    expectedHref: externalLinks.googlePlay,
    scenario: 'HOME-17: App links take me to the mobile app in the store',
    defect: 'ISS-001: the Android link opens a Google Play "Not Found" page'
  },
  {
    name: 'Apple',
    destination: 'the Apple App Store',
    link: (homePage) => homePage.appleAppLink(),
    expectedHref: externalLinks.appleAppStore,
    scenario: 'HOME-17: App links take me to the mobile app in the store'
  }
];

const footerLinks: LinkCase[] = [
  {
    name: 'Feedback',
    destination: 'the service feedback page',
    link: (homePage) => homePage.footer.feedbackLink(),
    expectedHref: externalLinks.feedbackPage,
    scenario: 'HOME-20: Footer links open the right pages; E2E-18: Footer links work on every page',
    defect: 'ISS-002: the footer Feedback link is "#" and does not go anywhere'
  },
  {
    name: 'Accessibility Statement',
    destination: 'the accessibility statement for Record your catch',
    link: (homePage) => homePage.footer.accessibilityStatementLink(),
    expectedHref: externalLinks.serviceAccessibilityStatement,
    scenario: 'HOME-20: Footer links open the right pages; E2E-18: Footer links work on every page',
    defect: 'ISS-004: Accessibility Statement opens the general GOV.UK statement'
  },
  {
    name: 'Open Government Licence v3.0',
    destination: 'the licence on The National Archives',
    link: (homePage) => homePage.footer.licenceLink(),
    expectedHref: externalLinks.openGovernmentLicence,
    scenario: 'HOME-20: Footer links open the right pages'
  },
  {
    name: '© Crown copyright',
    destination: 'the Crown copyright guidance on The National Archives',
    link: (homePage) => homePage.footer.copyrightLink(),
    expectedHref: externalLinks.crownCopyright,
    scenario: 'HOME-20: Footer links open the right pages'
  }
];

const buildAnnotations = (scenario: string, defect?: string) => ({
  annotation: [
    { type: 'Scenario', description: scenario },
    ...(defect ? [{ type: 'Defect', description: defect }] : [])
  ]
});

test.describe('Home page', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test(
    'Displays the required controls and guidance on the home page',
    {
      tag: ['@ui', '@smoke', '@homePage'],
      annotation: [
        { type: 'Scenario', description: 'HOME-01: Homepage shows the correct title and introduction' },
        { type: 'Scenario', description: 'HOME-02: Header shows GOV.UK and the service name when signed out' },
        { type: 'Scenario', description: 'HOME-06: Homepage says the guidance applies to England' },
        { type: 'Scenario', description: 'HOME-07: Contents lists every guidance section' },
        { type: 'Scenario', description: 'HOME-09: Guidance explains what information is needed' },
        { type: 'Scenario', description: 'HOME-11: Homepage warns me to record within 24 hours of landing' },
        { type: 'Scenario', description: 'HOME-12: Guidance explains the ICES area special cases' },
        { type: 'Scenario', description: 'HOME-14: Guidance shows how to get help' },
        { type: 'Scenario', description: 'HOME-15: Start now asks me to sign in when I am signed out' },
        { type: 'Scenario', description: 'HOME-20: Footer links open the right pages' },
        { type: 'Scenario', description: 'HOME-23: Homepage meets accessibility standards' }
      ]
    },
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
    {
      tag: ['@ui', '@regression', '@homePage'],
      annotation: { type: 'Scenario', description: 'HOME-08: Contents links take me to the right section' }
    },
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
    {
      tag: ['@ui', '@smoke', '@homePage'],
      annotation: { type: 'Scenario', description: 'HOME-15: Start now asks me to sign in when I am signed out' }
    },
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
    {
      tag: ['@ui', '@regression', '@homePage', '@accessibility'],
      annotation: [
        { type: 'Scenario', description: 'HOME-24: I can skip straight to the main content' },
        { type: 'Scenario', description: 'HOME-25: I can use the whole page with a keyboard' }
      ]
    },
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
    {
      tag: ['@ui', '@regression', '@homePage'],
      annotation: { type: 'Scenario', description: 'HOME-26: Homepage works on a small mobile screen' }
    },
    async ({ navigationFlow, homePage }) => {
      await test.step('I open the homepage at 320px width', async () => {
        await homePage.setMobileViewport();
        await navigationFlow.openHomePage();
      });

      await test.step('The guidance, language switcher and Start now are usable without sideways scrolling', async () => {
        await expect(homePage.languageSwitcher.container(), 'Language switcher to be visible').toBeVisible();
        await expect(homePage.startNowButton(), 'Start now button to be visible').toBeVisible();
        await homePage.expectNoHorizontalOverflow();
      });
    }
  );

  test(
    'Beta banner lets me give feedback',
    {
      tag: ['@ui', '@regression', '@homePage'],
      annotation: [
        { type: 'Scenario', description: 'HOME-04: Beta banner lets me give feedback' },
        {
          type: 'Defect',
          description: 'ISS-002: the Beta banner feedback link is "#" and does not go anywhere'
        }
      ]
    },
    async ({ navigationFlow, homePage, i18n }) => {
      await test.step('I am on the homepage', async () => {
        await navigationFlow.openHomePage();
      });

      await test.step(`I should see the "Beta" banner saying "${i18n.t('common.phaseBannerText')}"`, async () => {
        await expect(homePage.phaseBanner(), 'Beta banner to explain the service is new').toContainText(
          i18n.t('common.phaseBannerText')
        );
      });

      await test.step('Its "feedback" link should take me to the service feedback page', async () => {
        await expect(
          homePage.common.phaseBannerFeedbackLink(),
          'Beta banner feedback link to go to a feedback page'
        ).toHaveAttribute('href', externalLinks.feedbackPage);
      });
    }
  );

  for (const { name, destination, link, expectedHref, scenario } of publisherLinks) {
    test(
      `Publisher link "${name}" opens ${destination}`,
      { tag: ['@ui', '@regression', '@homePage'], ...buildAnnotations(scenario) },
      async ({ navigationFlow, homePage }) => {
        await test.step('I am on the homepage', async () => {
          await navigationFlow.openHomePage();
        });

        await test.step(`The "${name}" link should take me to ${destination}`, async () => {
          await expect(link(homePage), `${name} link to go to ${expectedHref}`).toHaveAttribute('href', expectedHref);
        });
      }
    );
  }

  test(
    'Guidance explains when to create a record',
    {
      tag: ['@ui', '@regression', '@homePage'],
      annotation: [
        { type: 'Scenario', description: 'HOME-10: Guidance explains when to create a record' },
        {
          type: 'Defect',
          description:
            'ISS-003: condition reads "…while fishing animal productivity"; DEC-002 confirms the wording and whether the non-quota condition belongs in this list'
        }
      ]
    },
    async ({ navigationFlow, homePage, i18n }) => {
      const conditions = [
        i18n.t('home.whenToCreate.quotaCondition'),
        i18n.t('home.whenToCreate.icesCondition'),
        i18n.t('home.whenToCreate.nonQuotaCondition')
      ];

      await test.step('I am on the homepage', async () => {
        await navigationFlow.openHomePage();
      });

      await test.step('I read the "When to create your record" section', async () => {
        await homePage.guidanceContents.whenToCreateYourRecordLink().click();
        await expect(
          homePage.guidanceHeadings.whenToCreateYourRecordHeading(),
          'When to create your record heading to be in viewport'
        ).toBeInViewport();
      });

      await test.step(`I should be told "${i18n.t('home.whenToCreate.intro')}"`, async () => {
        await expect(homePage.whenToCreateIntro(), 'When to create intro to be visible').toBeVisible();
      });

      await test.step('I should see the conditions for creating a record before moving the catch', async () => {
        // Full-text match (optional trailing full stop) so extra words such as ISS-003 are caught
        await expect(homePage.whenToCreateConditions(), `Conditions to be ${conditions.join('; ')}`).toHaveText(
          conditions.map((condition) => new RegExp(`^${escapeRegExp(condition)}\\.?$`))
        );
      });
    }
  );

  test(
    'Guidance explains how to create a record',
    {
      tag: ['@ui', '@regression', '@homePage'],
      annotation: { type: 'Scenario', description: 'HOME-13: Guidance explains how to create a record' }
    },
    async ({ navigationFlow, homePage, i18n }) => {
      await test.step('I am on the homepage', async () => {
        await navigationFlow.openHomePage();
      });

      await test.step('I read the "How to create a record" section', async () => {
        await homePage.guidanceContents.howToCreateARecordLink().click();
        await expect(
          homePage.guidanceHeadings.howToCreateARecordHeading(),
          'How to create a record heading to be in viewport'
        ).toBeInViewport();
      });

      await test.step(`I should be told "${i18n.t('home.howToCreate.intro')}"`, async () => {
        await expect(homePage.howToCreateIntro(), 'How to create intro to be visible').toBeVisible();
      });

      await test.step('I should see a "Start now" button', async () => {
        await expect(homePage.startNowButton(), 'Start now button to be visible').toBeVisible();
      });
    }
  );

  for (const { name, destination, link, expectedHref, scenario, defect } of appStoreLinks) {
    test(
      `${name} app link takes me to the Record your catch app in ${destination}`,
      { tag: ['@ui', '@regression', '@homePage'], ...buildAnnotations(scenario, defect) },
      async ({ navigationFlow, homePage }) => {
        let destinationStatus = 0;

        await test.step('I am on the homepage', async () => {
          await navigationFlow.openHomePage();
        });

        await test.step(`I follow the "${name}" app link in the "How to create a record" section`, async () => {
          destinationStatus = await homePage.linkDestinationStatus(link(homePage));
        });

        await test.step(`I should be taken to the Record your catch app in ${destination}`, async () => {
          await expect(link(homePage), `${name} link to go to ${destination}`).toHaveAttribute('href', expectedHref);
          expect(destinationStatus, `${destination} app page to be found`).toBe(200);
        });
      }
    );
  }

  test(
    'I can print the guidance',
    {
      tag: ['@ui', '@regression', '@homePage'],
      annotation: { type: 'Scenario', description: 'HOME-18: I can print the guidance' }
    },
    async ({ navigationFlow, homePage }) => {
      await test.step('I am on the homepage', async () => {
        await navigationFlow.openHomePage();
        await homePage.interceptPrintDialog();
      });

      await test.step('I select "Print this page"', async () => {
        await homePage.printButton().click();
      });

      await test.step("My browser's print window should open", async () => {
        await expect
          .poll(() => homePage.wasPrintDialogRequested(), { message: 'Browser print dialog to be requested' })
          .toBe(true);
      });
    }
  );

  for (const { name, destination, link, expectedHref, scenario, defect } of footerLinks) {
    test(
      `Footer link "${name}" opens ${destination}`,
      { tag: ['@ui', '@regression', '@homePage'], ...buildAnnotations(scenario, defect) },
      async ({ navigationFlow, homePage }) => {
        await test.step('I am on the homepage', async () => {
          await navigationFlow.openHomePage();
        });

        await test.step(`The "${name}" link in the page footer should take me to ${destination}`, async () => {
          await expect(link(homePage), `${name} footer link to go to ${expectedHref}`).toHaveAttribute(
            'href',
            expectedHref
          );
        });
      }
    );
  }
});

test.describe('Home page header when signed in', () => {
  test(
    'Displays Home, Your account and Sign out navigation links when signed in',
    {
      tag: ['@ui', '@regression', '@homePage'],
      annotation: { type: 'Scenario', description: 'HOME-03: Header shows navigation links when signed in' }
    },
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

  test(
    'Start now takes me to my catch records when I am signed in',
    {
      tag: ['@ui', '@regression', '@homePage'],
      annotation: [
        { type: 'Scenario', description: 'HOME-16: Start now takes me to my catch records when I am signed in' },
        {
          type: 'Defect',
          description: 'Start now opens the Sign in page even when signed in (found 14 Dec 2026; HOME-16)'
        }
      ]
    },
    async ({ createdRecords, navigationFlow, homePage, recordsPage, signInPage }) => {
      void createdRecords;

      await test.step('I am signed in', async () => {
        await navigationFlow.signIn();
      });

      await test.step('I am on the homepage', async () => {
        await navigationFlow.openHomePage();
      });

      await test.step('I select "Start now"', async () => {
        await homePage.startNowButton().click();
      });

      await test.step('I should be taken to "Your catch records"', async () => {
        await recordsPage.expectOnPage();
      });

      await test.step('I should not be asked to sign in again', async () => {
        await expect(signInPage.pageHeading(), 'Sign in heading to be hidden').toBeHidden();
      });
    }
  );
});
