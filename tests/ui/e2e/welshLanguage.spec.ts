/**
 * Use Record Your Catch in Welsh.
 * Traceability: CRAR-433, UAT-31.
 *
 * @author Randhir Patel
 * @since 2026-11-17
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type Favourites, type GearCatch } from '../helpers/catchRecordFlow';
import { areas, catchSpecies, gears, ports, vessels } from '../../../test-data/testData';

const testFavourites: Favourites = {
  ports: [ports.first, ports.second],
  gears: [gears.pots.name],
  species: [catchSpecies.cod.name]
};

test.describe('Welsh Language', () => {
  test.describe('Unauthenticated language switching', () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test(
      'Switch between English and Welsh on the home and sign-in pages',
      { tag: ['@ui', '@regression', '@welshLanguage'] },
      async ({ navigationFlow, homePage, signInPage, i18n }) => {
        await test.step('I am on the home page', async () => {
          await navigationFlow.openHomePage();
        });

        await test.step('I change the service language to Welsh', async () => {
          await homePage.switchToWelsh();
        });

        await test.step('The page language should be Welsh', async () => {
          await homePage.expectLanguage('cy');
        });

        await test.step('The home page should be displayed in Welsh', async () => {
          await homePage.expectOnPage();
          await expect(homePage.pageCaption(), `Page caption to have text ${i18n.t('home.caption')}`).toHaveText(
            i18n.t('home.caption')
          );
          await expect(homePage.startNowButton(), 'Welsh Start now button to be visible').toBeVisible();
        });

        await test.step('The Welsh home page should meet WCAG 2.2 AA accessibility standards', async () => {
          await homePage.expectNoAccessibilityViolations();
        });

        await test.step('I navigate to the sign-in page', async () => {
          await homePage.startNowButton().click();
        });

        await test.step('The sign-in page should be displayed in Welsh', async () => {
          await signInPage.expectLanguage('cy');
          await signInPage.expectOnPage();
          await expect(
            signInPage.signInHeading(),
            `Sign in heading to have text ${i18n.t('signIn.heading')}`
          ).toHaveText(i18n.t('signIn.heading'));
        });

        await test.step('I change the service language to English', async () => {
          await signInPage.switchToEnglish();
        });

        await test.step('The page language should be English', async () => {
          await signInPage.expectLanguage('en');
        });

        await test.step('The sign-in page should be displayed in English', async () => {
          await signInPage.expectOnPage();
        });
      }
    );

    // Blocked: test environment auth stub redirects to /records without validating credentials (same as signInErrors.spec.ts)
    test.fixme(
      'Displays Welsh inline validation errors on the sign-in screen',
      {
        tag: ['@ui', '@regression', '@welshLanguage'],
        annotation: {
          type: 'Defect',
          description: 'Sign-in validation errors bypassed by test environment auth stub'
        }
      },
      async ({ navigationFlow, signInPage, i18n }) => {
        await test.step('I am on the sign-in screen in Welsh', async () => {
          await navigationFlow.openSignIn();
          await signInPage.switchToWelsh();
          await signInPage.expectOnPage();
        });

        await test.step('I attempt to sign in without entering credentials', async () => {
          await signInPage.signInButton().click();
        });

        await test.step('Welsh sign-in validation errors should be displayed', async () => {
          await expect(
            signInPage.errorMessage(),
            `Error message to contain text ${i18n.t('signIn.errors.emailRequired')}`
          ).toContainText(i18n.t('signIn.errors.emailRequired'));
          await expect(
            signInPage.errorMessage(),
            `Error message to contain text ${i18n.t('signIn.errors.passwordRequired')}`
          ).toContainText(i18n.t('signIn.errors.passwordRequired'));
        });
      }
    );
  });

  test.describe('Authenticated catch-recording journey in Welsh', () => {
    test.use({ testFavourites, reuseExistingFavourites: true });

    test(
      'Use service in Welsh',
      {
        tag: ['@ui', '@regression', '@welshLanguage', '@e2e'],
        annotation: { type: 'UAT', description: 'UAT-31' }
      },
      async ({
        createdRecords,
        accountFavourites,
        navigationFlow,
        catchRecordFlow,
        recordsPage,
        checkAnswersPage,
        confirmationPage,
        i18n
      }) => {
        const departurePort = accountFavourites.port(0);
        const returnPort = accountFavourites.port(1);
        const gear = accountFavourites.gear(0);
        const species = accountFavourites.speciesCatch(0);
        const gearCatches: GearCatch[] = [{ gear, areaCode: areas.validCode, species: [species] }];

        await test.step('I am signed in', async () => {
          void createdRecords;
          await navigationFlow.openRecords();
        });

        await test.step('I change the service language to Welsh', async () => {
          await recordsPage.switchToWelsh();
        });

        await test.step('The service should be displayed in Welsh', async () => {
          await recordsPage.expectLanguage('cy');
          await recordsPage.expectOnPage();
          await recordsPage.expectTitle(i18n.t('records.title'));
        });

        await test.step('I should be able to complete the catch-recording journey in Welsh', async () => {
          const reference = await catchRecordFlow.completeRecordToReview({
            vesselName: vessels.testVessel,
            departurePort,
            returnPort,
            gearCatches
          });
          createdRecords.push(reference);
          await checkAnswersPage.clickAcceptAndSubmit();
          await expect(confirmationPage.mainHeading(), 'Confirmation heading to be visible').toBeVisible();
          const confirmationText = (await confirmationPage.mainHeading().innerText()).trim();
          console.log('LIVE WELSH CONFIRMATION H1:', confirmationText);
          await expect(confirmationPage.htmlRoot(), 'HTML lang attribute to remain cy').toHaveAttribute('lang', 'cy');
        });
      }
    );
  });
});
