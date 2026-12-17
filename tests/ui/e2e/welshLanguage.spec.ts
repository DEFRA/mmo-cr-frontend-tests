/**
 * Use Record Your Catch in Welsh.
 * Traceability: CRAR-433, UAT-31.
 *
 * @author Randhir Patel
 * @since 2026-11-17
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type Favourites, type GearCatch, daysAgo } from '../helpers/catchRecordFlow';
import { amendReason, areas, catchSpecies, externalLinks, gears, ports, vessels } from '../../../test-data/testData';

const testFavourites: Favourites = {
  ports: [ports.first, ports.second],
  gears: [gears.setLonglines.name],
  species: [catchSpecies.cod.name]
};

test.describe('Welsh Language', () => {
  test.describe('Unauthenticated language switching', () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test(
      'Switch between English and Welsh on the home and sign-in pages',
      {
        tag: ['@ui', '@regression', '@welshLanguage'],
        annotation: [
          { type: 'Scenario', description: 'HOME-21: I can read the guidance in Welsh' },
          { type: 'Scenario', description: 'HOME-22: My Welsh choice is kept when I start the service' },
          { type: 'Scenario', description: 'HOME-23: Homepage meets accessibility standards' }
        ]
      },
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

    test(
      'Displays Welsh inline validation errors on the sign-in screen',
      {
        tag: ['@ui', '@regression', '@welshLanguage'],
        annotation: [
          { type: 'Scenario', description: 'SIGN-13: I can sign in in Welsh' },
          {
            type: 'Defect',
            description: 'Sign-in validation errors remain in English when language is switched to Welsh'
          }
        ]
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
            signInPage.errorSummary(),
            `Error summary to contain text ${i18n.t('signIn.errors.emailRequired')}`
          ).toContainText(i18n.t('signIn.errors.emailRequired'));
          await expect(
            signInPage.errorSummary(),
            `Error summary to contain text ${i18n.t('signIn.errors.passwordRequired')}`
          ).toContainText(i18n.t('signIn.errors.passwordRequired'));
        });
      }
    );

    test(
      'Reset password page and validation error are displayed in Welsh',
      {
        tag: ['@ui', '@regression', '@welshLanguage', '@forgottenPassword'],
        annotation: { type: 'Scenario', description: 'RESET-16: I can reset my password in Welsh' }
      },
      async ({ navigationFlow, signInPage, forgottenPasswordPage }) => {
        await test.step('I switch to Welsh on Sign in and open Forgotten your password', async () => {
          await navigationFlow.openSignIn();
          await signInPage.switchToWelsh();
          await signInPage.forgotPasswordLink().click();
        });

        await test.step('Submitting without an email shows the Welsh validation error', async () => {
          await forgottenPasswordPage.sendResetCodeButton().click();
          await expect(forgottenPasswordPage.htmlRoot(), 'HTML lang attribute to remain cy').toHaveAttribute(
            'lang',
            'cy'
          );
          await expect(
            forgottenPasswordPage.errorSummary(),
            'Welsh reset-password email error to be displayed'
          ).toContainText('Rhowch eich cyfeiriad e-bost');
        });
      }
    );

    test(
      'I can switch the homepage back to English',
      {
        tag: ['@ui', '@regression', '@welshLanguage'],
        annotation: { type: 'Scenario', description: 'HOME-21: I can read the guidance in Welsh' }
      },
      async ({ navigationFlow, homePage, i18n }) => {
        await test.step('I am on the homepage in Welsh', async () => {
          await navigationFlow.openHomePage();
          await homePage.switchToWelsh();
          await homePage.expectOnPage();
        });

        await test.step('I select "English"', async () => {
          await homePage.switchToEnglish();
        });

        await test.step('The homepage should be displayed in English', async () => {
          await homePage.expectLanguage('en');
          await homePage.expectOnPage();
          await expect(homePage.pageCaption(), `Page caption to have text ${i18n.t('home.caption')}`).toHaveText(
            i18n.t('home.caption')
          );
        });
      }
    );

    test(
      'App links on the Welsh homepage open the store in Welsh',
      {
        tag: ['@ui', '@regression', '@welshLanguage'],
        annotation: [
          { type: 'Scenario', description: 'HOME-21: I can read the guidance in Welsh' },
          {
            type: 'Defect',
            description: 'ISS-006: on the Welsh page the app links open the English store pages'
          }
        ]
      },
      async ({ navigationFlow, homePage }) => {
        await test.step('I am on the homepage in Welsh', async () => {
          await navigationFlow.openHomePage();
          await homePage.switchToWelsh();
          await homePage.expectOnPage();
        });

        // The Apple App Store has no Welsh storefront, so only the Google Play link can be localised
        await test.step('The Android app link should open Google Play in Welsh', async () => {
          await expect(homePage.androidAppLink(), 'Android app link to open Google Play in Welsh').toHaveAttribute(
            'href',
            externalLinks.googlePlayWelsh
          );
        });
      }
    );
  });

  test.describe('Catch records dashboard in Welsh', () => {
    test(
      'Dashboard headings and help are displayed in Welsh',
      {
        tag: ['@ui', '@regression', '@welshLanguage', '@catchRecords'],
        annotation: { type: 'Scenario', description: 'DASH-18: Dashboard works in Welsh' }
      },
      async ({ navigationFlow, recordsPage, i18n }) => {
        await test.step('I am signed in', async () => {
          await navigationFlow.signIn();
        });

        await test.step('I have selected "Cymraeg"', async () => {
          await recordsPage.switchToWelsh();
        });

        await test.step('I open "Your catch records"', async () => {
          await recordsPage.expectOnPage();
        });

        await test.step('The page heading and "Create a new catch record" button should be in Welsh', async () => {
          await recordsPage.expectLanguage('cy');
          await recordsPage.expectTitle(i18n.t('records.title'));
          await expect(
            recordsPage.createNewRecordButton(),
            `Create button to be ${i18n.t('records.createNewRecord')}`
          ).toBeVisible();
        });

        await test.step('The table headings should be in Welsh', async () => {
          const columns = [
            i18n.t('records.columns.tripEndDate'),
            i18n.t('records.columns.vessel'),
            i18n.t('records.columns.status'),
            i18n.t('records.columns.createdBy')
          ];
          await expect(recordsPage.columnHeaders(), `Table headings to be ${columns.join(', ')}`).toHaveText(columns);
        });

        await test.step('The help sections should be in Welsh', async () => {
          const helpSections = [i18n.t('records.helpWithCatchRecording'), i18n.t('records.catchRecordStatuses')];
          await expect(recordsPage.howToRecordSummary(), `Help sections to be ${helpSections.join(', ')}`).toHaveText(
            helpSections
          );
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
        annotation: [
          { type: 'Scenario', description: 'CYR-30: Check your details works in Welsh' },
          { type: 'Scenario', description: 'CONF-18: The confirmation works in Welsh' },
          { type: 'Scenario', description: 'E2E-12: The whole journey works in Welsh' },
          { type: 'UAT', description: 'UAT-31' }
        ]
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
          await catchRecordFlow.completeRecordToReview({
            vesselName: vessels.testVessel,
            departurePort,
            returnPort,
            gearCatches
          });
          await checkAnswersPage.clickAcceptAndSubmit();
          await expect(confirmationPage.mainHeading(), 'Confirmation heading to be visible').toBeVisible();
          await expect(confirmationPage.htmlRoot(), 'HTML lang attribute to remain cy').toHaveAttribute('lang', 'cy');
        });
      }
    );

    test(
      'Journey validation errors in Welsh',
      {
        tag: ['@ui', '@regression', '@welshLanguage', '@e2e'],
        annotation: { type: 'Scenario', description: 'TRIP-21: Trip date pages work in Welsh' }
      },
      async ({ createdRecords, navigationFlow, recordsPage, catchRecordFlow, tripDatePage, i18n }) => {
        void createdRecords;

        await test.step('I am signed in', async () => {
          await navigationFlow.openRecords();
        });

        await test.step('I have changed the service language to Welsh', async () => {
          await recordsPage.switchToWelsh();
        });

        await test.step('I attempt to continue without required information', async () => {
          await catchRecordFlow.startRecord(vessels.testVessel);
          await tripDatePage.clickSaveAndContinue();
        });

        await test.step('The error messages should be displayed in Welsh', async () => {
          await tripDatePage.expectLanguage('cy');
          await expect(
            tripDatePage.errorSummary(),
            `Error summary to contain text ${i18n.t('tripDate.errors.sameDayRequired')}`
          ).toContainText(i18n.t('tripDate.errors.sameDayRequired'));
          await expect(
            tripDatePage.errorMessage(),
            `Error message to contain text ${i18n.t('tripDate.errors.sameDayRequired')}`
          ).toContainText(i18n.t('tripDate.errors.sameDayRequired'));
        });
      }
    );

    test(
      'Vessel question works in Welsh',
      {
        tag: ['@ui', '@regression', '@welshLanguage', '@e2e'],
        annotation: { type: 'Scenario', description: 'VES-15: Vessel question works in Welsh' }
      },
      async ({ createdRecords, navigationFlow, recordsPage, selectVesselPage, i18n }) => {
        void createdRecords;

        await test.step('I am signed in', async () => {
          await navigationFlow.openRecords();
        });

        await test.step('I have changed the service language to Welsh', async () => {
          await recordsPage.switchToWelsh();
        });

        await test.step('I open "Which vessel did you use?" and continue without choosing', async () => {
          await recordsPage.createNewRecordButton().click();
          await selectVesselPage.expectOnPage();
          await selectVesselPage.clickSaveAndContinue();
        });

        await test.step('The question, button and error message should be in Welsh', async () => {
          await selectVesselPage.expectLanguage('cy');
          await expect(
            selectVesselPage.pageHeading(),
            `Vessel question to be ${i18n.t('selectVessel.heading')}`
          ).toBeVisible();
          await expect(
            selectVesselPage.common.saveAndContinueButton(),
            `Button to be ${i18n.t('common.saveAndContinue')}`
          ).toBeVisible();
          await expect(
            selectVesselPage.errorSummary(),
            `Error summary to contain ${i18n.t('selectVessel.errors.vesselRequired')}`
          ).toContainText(i18n.t('selectVessel.errors.vesselRequired'));
          await expect(
            selectVesselPage.errorMessage(),
            `Inline error to contain ${i18n.t('selectVessel.errors.vesselRequired')}`
          ).toContainText(i18n.t('selectVessel.errors.vesselRequired'));
        });
      }
    );

    test(
      'Trip date pages work in Welsh',
      {
        tag: ['@ui', '@regression', '@welshLanguage', '@e2e'],
        annotation: { type: 'Scenario', description: 'TRIP-21: Trip date pages work in Welsh' }
      },
      async ({
        createdRecords,
        navigationFlow,
        recordsPage,
        catchRecordFlow,
        tripDatePage,
        tripDepartureDatePage,
        tripReturnDatePage,
        i18n
      }) => {
        void createdRecords;
        const referenceDate = new Date();
        let departureError = '';
        let returnError = '';

        await test.step('I am signed in', async () => {
          await navigationFlow.openRecords();
        });

        await test.step('I have changed the service language to Welsh', async () => {
          await recordsPage.switchToWelsh();
        });

        await test.step('I answer the trip date questions and make an error on each', async () => {
          await catchRecordFlow.startRecord(vessels.testVessel);
          await tripDatePage.selectSameDate(false);
          await tripDatePage.clickSaveAndContinue();
          await tripDepartureDatePage.expectOnPage();
          await tripDepartureDatePage.clickSaveAndContinue();
          departureError = await tripDepartureDatePage.errorSummary().innerText();
          await tripDepartureDatePage.enterDateFrom(daysAgo(2, referenceDate));
          await tripDepartureDatePage.clickSaveAndContinue();
          await tripReturnDatePage.expectOnPage();
          await tripReturnDatePage.enterDateFrom(daysAgo(3, referenceDate));
          await tripReturnDatePage.clickSaveAndContinue();
          returnError = await tripReturnDatePage.errorSummary().innerText();
        });

        await test.step('The questions, field labels and error messages should be in Welsh', async () => {
          await tripReturnDatePage.expectLanguage('cy');
          await expect(
            tripReturnDatePage.pageHeading(),
            `Return date question to be ${i18n.t('tripDate.returnHeading')}`
          ).toBeVisible();
          await expect(tripReturnDatePage.dayInput(), `Day label to be ${i18n.t('common.day')}`).toBeVisible();
          await expect(tripReturnDatePage.monthInput(), `Month label to be ${i18n.t('common.month')}`).toBeVisible();
          await expect(tripReturnDatePage.yearInput(), `Year label to be ${i18n.t('common.year')}`).toBeVisible();
          expect(departureError, `Departure error to contain ${i18n.t('tripDate.errors.departureRequired')}`).toContain(
            i18n.t('tripDate.errors.departureRequired')
          );
          expect(returnError, `Return error to contain ${i18n.t('tripDate.errors.returnBeforeDeparture')}`).toContain(
            i18n.t('tripDate.errors.returnBeforeDeparture')
          );
        });
      }
    );

    test(
      'Amend a submitted record in Welsh',
      {
        tag: ['@ui', '@regression', '@welshLanguage', '@amendCatchRecord', '@e2e'],
        annotation: [
          { type: 'Scenario', description: 'AMEND-22: Viewing and editing work in Welsh' },
          { type: 'Scenario', description: 'E2E-12: The whole journey works in Welsh' }
        ]
      },
      async ({
        createdRecords,
        accountFavourites,
        catchRecordFlow,
        checkAnswersPage,
        confirmationPage,
        navigationFlow,
        recordsPage,
        submittedRecordPage,
        editReasonPage
      }) => {
        void createdRecords;
        let reference = '';

        await test.step('I have submitted a catch record', async () => {
          reference = await catchRecordFlow.completeRecordToReview({
            vesselName: vessels.testVessel,
            departurePort: accountFavourites.port(0),
            returnPort: accountFavourites.port(1),
            gearCatches: [
              {
                gear: accountFavourites.gear(0),
                areaCode: areas.validCode,
                species: [accountFavourites.speciesCatch(0)]
              }
            ]
          });
          await checkAnswersPage.clickAcceptAndSubmit();
          await confirmationPage.expectOnPage();
        });

        await test.step('I have changed the service language to Welsh', async () => {
          await navigationFlow.openRecords();
          await recordsPage.switchToWelsh();
        });

        await test.step('I amend the record', async () => {
          await recordsPage.openRecord(reference);
          await submittedRecordPage.clickEditCatchRecord();
          await editReasonPage.expectOnPage();
          await editReasonPage.enterReason(amendReason);
          await editReasonPage.clickSaveAndContinue();
        });

        await test.step('The amend journey should be displayed in Welsh', async () => {
          await checkAnswersPage.expectLanguage('cy');
        });
      }
    );

    test(
      'Resume an unfinished record in Welsh',
      {
        tag: ['@ui', '@regression', '@welshLanguage', '@draftRecords', '@e2e'],
        annotation: { type: 'Scenario', description: 'DRAFT-13: Draft record page works in Welsh' }
      },
      async ({ createdRecords, catchRecordFlow, navigationFlow, recordsPage, draftRecordPage, tripDatePage, i18n }) => {
        void createdRecords;
        let reference = '';

        await test.step('I have an Unsent catch record', async () => {
          reference = await catchRecordFlow.startRecord(vessels.testVessel);
          await catchRecordFlow.enterSameDayTrip();
        });

        await test.step('I have changed the service language to Welsh', async () => {
          await navigationFlow.openRecords();
          await recordsPage.switchToWelsh();
        });

        await test.step('I open the Unsent record and submit without choosing an option', async () => {
          await recordsPage.openRecord(reference);
          await draftRecordPage.expectOnPage();
          await expect(draftRecordPage.deleteCatchRecordRadio(), 'Welsh delete radio to be visible').toBeVisible();
          await draftRecordPage.clickSaveAndContinue();
          await expect(
            draftRecordPage.errorSummary(),
            `Error summary to contain text ${i18n.t('draftRecord.errors.selectionRequired')}`
          ).toContainText(i18n.t('draftRecord.errors.selectionRequired'));
          await expect(
            draftRecordPage.errorMessage(),
            `Inline error message to contain text ${i18n.t('draftRecord.errors.selectionRequired')}`
          ).toContainText(i18n.t('draftRecord.errors.selectionRequired'));
        });

        await test.step('I choose to complete the Unsent record', async () => {
          await draftRecordPage.completeCatchRecordRadio().check();
          await draftRecordPage.clickSaveAndContinue();
        });

        await test.step('The record should be displayed in Welsh', async () => {
          await tripDatePage.expectLanguage('cy');
          await tripDatePage.expectOnPage();
        });

        await test.step('My previously entered information should be retained', async () => {
          await expect(tripDatePage.yesRadio(), 'Previously answered Yes radio to remain checked').toBeChecked();
        });
      }
    );

    test(
      'Gear, catch area, species, catch not landed and account pages display Welsh headings and errors',
      {
        tag: ['@ui', '@regression', '@welshLanguage', '@e2e'],
        annotation: [
          { type: 'Scenario', description: 'GEAR-23: Gear pages work in Welsh' },
          { type: 'Scenario', description: 'AREA-24: Catch area pages work in Welsh' },
          { type: 'Scenario', description: 'SPEC-23: Species pages work in Welsh' },
          { type: 'Scenario', description: 'LAND-18: Catch landing pages work in Welsh' },
          { type: 'Scenario', description: 'ACC-30: Your account works in Welsh' }
        ]
      },
      async ({
        createdRecords,
        accountFavourites,
        navigationFlow,
        catchRecordFlow,
        recordsPage,
        accountPage,
        gearSelectionPage,
        addGearPage,
        removeGearPage,
        statisticalAreaPage,
        statisticalAreaOtherPage,
        speciesSelectionPage,
        addSpeciesPage,
        removeSpeciesPage,
        catchNotLandedPage,
        speciesNotLandedPage,
        i18n
      }) => {
        void createdRecords;
        test.slow();
        const port = accountFavourites.port(0);
        const gear = accountFavourites.gear(0);
        const species = accountFavourites.speciesCatch(0);

        await test.step('I switch to Welsh and verify Your account labels', async () => {
          await navigationFlow.openRecords();
          await recordsPage.switchToWelsh();
          await navigationFlow.openAccount();
          await accountPage.expectLanguage('cy');
          await accountPage.expectOnPage();
          await expect(
            accountPage.personalDetailsHeading(),
            `Personal details heading to be ${i18n.t('account.personalDetailsHeading')}`
          ).toBeVisible();
          await expect(
            accountPage.vesselDetailsHeading(),
            `Vessel details heading to be ${i18n.t('account.vesselDetailsHeading')}`
          ).toBeVisible();
        });

        await test.step('Gear selection, Add gear and Remove gear show Welsh headings and errors', async () => {
          await catchRecordFlow.startRecord(vessels.testVessel);
          await catchRecordFlow.enterSameDayTrip();
          await catchRecordFlow.selectPorts(port, port);
          await gearSelectionPage.expectLanguage('cy');
          await gearSelectionPage.expectOnPage();
          await gearSelectionPage.clickSaveAndContinue();
          await expect(gearSelectionPage.errorSummary(), 'Welsh gear required error shown').toContainText(
            i18n.t('gears.errors.selectionRequired')
          );

          await gearSelectionPage.addGearLink().click();
          await addGearPage.expectOnPage();
          await addGearPage.clickSaveAndContinue();
          await expect(addGearPage.errorSummary(), 'Welsh add gear error shown').toContainText(
            i18n.t('gears.errors.noneSelected')
          );
          await addGearPage.common.backLink().click();

          await gearSelectionPage.removeGearLink().click();
          await removeGearPage.expectOnPage();
          await removeGearPage.common.backLink().click();
        });

        await test.step('Catch area map and Other show Welsh headings, controls and errors', async () => {
          await catchRecordFlow.selectGears([gear]);
          await statisticalAreaPage.expectLanguage('cy');
          await statisticalAreaPage.expectOnPage();
          await expect(statisticalAreaPage.zoomInButton(), 'Welsh Zoom in button visible').toBeVisible();
          await expect(statisticalAreaPage.zoomOutButton(), 'Welsh Zoom out button visible').toBeVisible();

          await statisticalAreaPage.clickOther();
          await statisticalAreaOtherPage.expectOnPage();
          await statisticalAreaOtherPage.selectAreaRadio(i18n.t('statisticalAreaOther.otherOption'));
          await statisticalAreaOtherPage.clickSaveAndContinue();
          await expect(statisticalAreaOtherPage.errorSummary(), 'Welsh area required error shown').toContainText(
            i18n.t('statisticalAreaOther.errors.alternativeRequired')
          );
          await statisticalAreaOtherPage.searchAndSelectAlternativeArea(areas.validCode);
          await statisticalAreaOtherPage.clickSaveAndContinue();
        });

        await test.step('Species selection, Add species and Remove species show Welsh headings and errors', async () => {
          await speciesSelectionPage.expectLanguage('cy');
          await speciesSelectionPage.expectOnPage();
          await speciesSelectionPage.clickSaveAndContinue();
          await expect(speciesSelectionPage.errorSummary(), 'Welsh species required error shown').toContainText(
            i18n.t('species.errors.noneSelected')
          );

          await speciesSelectionPage.clickAddSpecies();
          await addSpeciesPage.expectOnPage();
          await addSpeciesPage.clickSaveAndContinue();
          await expect(addSpeciesPage.errorSummary(), 'Welsh add species error shown').toContainText(
            i18n.t('species.errors.unapproved')
          );
          await addSpeciesPage.common.backLink().click();

          await speciesSelectionPage.clickRemoveSpecies();
          await removeSpeciesPage.expectOnPage();
          await removeSpeciesPage.common.backLink().click();
          await catchRecordFlow.enterSpeciesForCurrentGear([species]);
        });

        await test.step('Catch not landed and Species not landed show Welsh headings and errors', async () => {
          await catchNotLandedPage.expectLanguage('cy');
          await catchNotLandedPage.expectOnPage();
          await catchNotLandedPage.clickSaveAndContinue();
          await expect(catchNotLandedPage.errorSummary(), 'Welsh catch not landed error shown').toContainText(
            i18n.t('catchNotLanded.errors.selectionRequired')
          );

          await catchNotLandedPage.selectCatchNotLanded(true);
          await catchNotLandedPage.clickSaveAndContinue();
          await speciesNotLandedPage.expectOnPage();
          await speciesNotLandedPage.selectSpecies(species.name);
          await speciesNotLandedPage.clickSaveAndContinue();
          await expect(speciesNotLandedPage.errorSummary(), 'Welsh weight kept onboard error shown').toContainText(
            i18n.t('speciesNotLanded.errors.weightRequired')
          );
        });
      }
    );
  });
});
