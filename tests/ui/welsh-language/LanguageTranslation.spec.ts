/**
 * Switch Record Your Catch between English and Cymraeg, keep the chosen language and show pages in that language.
 * Covers switching and persistence, Welsh pages and shared components, and the signed-in journey in Welsh.
 * Traceability: CRAR-433, UAT-31. One file with nested groups and a PascalCase name at the user's request (exceptions).
 * History: signed-in tests from tests/ui/e2e/welshLanguage.spec.ts (UAT-31, Randhir Patel, 2026-11-17; extended for
 * CRAR-433 on 2026-11-25); other tests from languageSwitching.spec.ts and welshPagesAndComponents.spec.ts (2026-11-25).
 *
 * @author Hemasrivani07
 * @since 2026-11-27
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { HomePage } from '../../../pages/homePage';
import {
  daysAgo,
  type CatchRecordData,
  type Favourites,
  type GearData,
  type SpeciesCatch
} from '../helpers/catchRecordFlow';
import {
  checkWelshPage,
  checkWelshLabels,
  expectAnnouncement,
  expectNoBrokenTranslations,
  expectPageInLanguage,
  expectWelshPublicPage,
  expectWelshSharedComponents,
  languageScenarios,
  openHomeInLanguage,
  openInWelsh,
  selectLanguage,
  translationCopy,
  welshPages,
  type LanguageCode
} from '../helpers/languageAssertions';

const {
  homePageTitle,
  welshHomePageHeading,
  welshSignIn,
  welshPrivacyNotice,
  cookiesPageCopy,
  missingPagePath,
  notFoundHeading,
  notFoundCopy,
  welshRecordsPage,
  welshDateInputLabels,
  welshWarningText,
  welshRecordsListDate,
  welshPagination,
  welshMenuButton,
  welshSpeciesSearch,
  welshMap
} = translationCopy;

const english: LanguageCode = 'en';
const welsh: LanguageCode = 'cy';
const unsupportedLanguage = 'fr';
const languageCookieName = 'lang';
// The home page with no query string; the lang parameter is removed by a redirect
const homePageUrl = /^https:\/\/[^/]+\/$/;
const cookiesPageUrl = /\/cookies$/;
const privacyNoticeUrl = /\/privacy-notice$/;
// English text confirmed in tests/ui/sign-in/signInForm.spec.ts; the Welsh text is not yet known (OQ 2)
const englishEmailRequiredMessage = 'Please enter your email address.';

// Signed-in journey data, confirmed by tests/ui/e2e/unfinishedRecords.spec.ts and tripInformation.spec.ts
const vesselName = 'ACHILLES';
const plymouth = 'Plymouth';
const lowestoft = 'Lowestoft';
const pots: GearData = { name: 'Pots' };
const cod: SpeciesCatch = { name: 'Atlantic cod (COD)', code: 'COD', weight: '100' };
const testFavourites: Favourites = { ports: [plymouth, lowestoft], gears: [pots.name], species: [cod.name] };
const sameDayRecord: CatchRecordData = {
  vesselName,
  departurePort: plymouth,
  returnPort: plymouth,
  gearCatches: [{ gear: pots, species: [cod] }]
};
const departurePortSearchPath = '/add-port?for=departure&entry=1';
// The redirect removes only the lang parameter, so the journey parameters stay in place
const departurePortSearchUrl = /\/add-port\?for=departure&entry=1$/;
const accountUrl = /\/account$/;
const recordsUrl = /\/records$/;
const tripDepartureDateUrl = /\/trip-departure-date$/;
const englishErrorSummaryTitle = 'There is a problem';
const narrowScreen = { width: 375, height: 800 };
const addSpeciesFromAccountPath = '/add-species?return=/account';
const speciesSearchTerm = 'cod';
const unknownSpeciesSearchTerm = 'zzzqqq';

test.describe('Language translation', { tag: ['@ui', '@welshLanguage'] }, () => {
  test.describe('Language switching', () => {
    test('Pages load in English by default', { tag: '@smoke' }, async ({ homePage }) => {
      await test.step('I open the home page without choosing a language', () => homePage.goto('/'));

      await expectPageInLanguage(homePage, { code: english, title: homePageTitle.en });
    });

    test('Choosing Cymraeg reloads the same page in Welsh', { tag: '@smoke' }, async ({ homePage }) => {
      await test.step('I am on the home page in English', () => homePage.goto('/'));

      await selectLanguage(homePage, welsh);

      await test.step('I am still on the home page', () => homePage.expectUrl(homePageUrl));

      await expectPageInLanguage(homePage, {
        code: welsh,
        title: homePageTitle.cy,
        heading: welshHomePageHeading
      });
    });

    test(
      'The chosen language persists when moving between pages',
      { tag: '@regression' },
      async ({ homePage, signInPage, privacyNoticePage }) => {
        await openInWelsh(homePage, '/');

        await test.step('I open the sign-in page', () => signInPage.goto('/sign-in'));

        await expectPageInLanguage(signInPage, { code: welsh, ...welshSignIn });

        await test.step('I select the "Polisi preifatrwydd" footer link', () =>
          signInPage.footer.link(welshPrivacyNotice.footerLink).click());

        await test.step('The privacy notice is shown in Welsh', () => privacyNoticePage.expectUrl(privacyNoticeUrl));
        await expectPageInLanguage(privacyNoticePage, { code: welsh, ...welshPrivacyNotice });
      }
    );

    test(
      'The chosen language is remembered on a later visit',
      { tag: '@regression' },
      async ({ browser, baseURL, homePage }) => {
        // A new context with only persistent cookies behaves like a browser that was closed and reopened
        const laterVisit = await browser.newContext(baseURL ? { baseURL } : {});
        try {
          const laterVisitHomePage = new HomePage(await laterVisit.newPage());

          await openInWelsh(homePage, '/');

          await test.step('I come back to the service in a new browser session', async () => {
            await laterVisit.addCookies(await homePage.persistentCookies());
            await laterVisitHomePage.goto('/');
          });

          await expectPageInLanguage(laterVisitHomePage, { code: welsh, title: homePageTitle.cy });
        } finally {
          await laterVisit.close();
        }
      }
    );

    test('Choosing English switches back', { tag: '@regression' }, async ({ cookiesPage, homePage }) => {
      await openInWelsh(cookiesPage, '/cookies');
      await selectLanguage(cookiesPage, english);

      await test.step('I am still on the cookies page', () => cookiesPage.expectUrl(cookiesPageUrl));

      await expectPageInLanguage(cookiesPage, { code: english, ...cookiesPageCopy.en });

      await test.step('I open the home page', () => homePage.goto('/'));

      await expectPageInLanguage(homePage, { code: english, title: homePageTitle.en });
    });

    for (const { language, code, homePageTitle: expectedTitle } of languageScenarios) {
      test(
        `An unsupported language value is ignored when the page is in ${language}`,
        { tag: '@regression' },
        async ({ homePage }) => {
          await openHomeInLanguage(homePage, code);

          await test.step('I open the home page with "?lang=fr"', () => homePage.goto(`/?lang=${unsupportedLanguage}`));

          await expectPageInLanguage(homePage, { code, title: expectedTitle });
        }
      );
    }
  });

  test.describe('Welsh pages and shared components', () => {
    for (const {
      language,
      code,
      otherCode,
      notFound: { title, message }
    } of languageScenarios) {
      test(
        `The page not found screen is shown in ${language}`,
        { tag: '@regression' },
        async ({ homePage, notFoundPage }) => {
          await openHomeInLanguage(homePage, code);

          await test.step('I open a page that does not exist', () => notFoundPage.goto(missingPagePath));

          await test.step(`The page not found screen is shown in ${language}`, async () => {
            await notFoundPage.expectTitle(title);
            await expect(notFoundPage.common.mainHeading()).toHaveText(notFoundHeading);
            await expect(notFoundPage.message()).toHaveText(message);
          });

          await selectLanguage(notFoundPage, otherCode);
          await test.step("The language switch keeps me on the missing page's address", async () => {
            await expect(notFoundPage.page).toHaveURL((url) => url.pathname === missingPagePath);
            await notFoundPage.expectTitle(notFoundCopy[otherCode].title);
            await expect(notFoundPage.message()).toHaveText(notFoundCopy[otherCode].message);
          });
        }
      );
    }

    for (const welshPage of welshPages) {
      test(
        `Shared components are shown in Welsh on the ${welshPage.name}`,
        { tag: '@regression' },
        async ({ homePage }) => {
          await openInWelsh(homePage, '/');

          await test.step(`I open the ${welshPage.name}`, () => homePage.goto(welshPage.path));
          await expectWelshPublicPage(homePage, welshPage);
        }
      );
    }

    test('GOV.UK warning text is shown in Welsh on the home page', { tag: '@regression' }, async ({ homePage }) => {
      await openInWelsh(homePage, '/');

      await test.step('The warning text is shown in Welsh', () =>
        expect(homePage.warningText()).toContainText(welshWarningText));
    });

    // Welsh sign-in validation is not implemented by the dev team yet.
    test.fixme('Sign-in validation errors are shown in Welsh', { tag: '@regression' }, async ({ signInPage }) => {
      await openInWelsh(signInPage, '/sign-in');

      await test.step('I select "Mewngofnodi" without entering my details', () => signInPage.submitButton().click());

      await test.step('The validation error is shown in Welsh', async () => {
        // UNVERIFIED (OQ 2): replace with the confirmed Welsh message before changing test.fixme to test
        await expect(signInPage.errorMessage()).toBeVisible();
        await expect(signInPage.errorMessage()).not.toContainText(englishEmailRequiredMessage);
      });
    });

    for (const {
      language,
      code,
      cookies: { title, heading, purpose, expiry }
    } of languageScenarios) {
      test(
        `The cookies page lists the "lang" cookie in ${language}`,
        { tag: '@regression' },
        async ({ homePage, cookiesPage }) => {
          await openHomeInLanguage(homePage, code);

          await test.step('I open the cookies page', () => cookiesPage.goto('/cookies'));

          await expectPageInLanguage(cookiesPage, { code, title, heading });

          await test.step(`The "lang" cookie is listed with its purpose and expiry in ${language}`, () =>
            expect(cookiesPage.cookieCells(languageCookieName)).toHaveText([languageCookieName, purpose, expiry]));
        }
      );
    }
  });

  test.describe('Welsh in the signed-in journey', { tag: '@e2e' }, () => {
    // Scoped to this group: groups 1 and 2 stay unauthenticated with no favourites set-up
    test.use({ testFavourites });

    test.afterEach(async ({ recordsPage }) => {
      await test.step('Teardown: reset the service language to English', async () => {
        // Runs before the createdRecords teardown, whose draft clean-up matches English page text
        await recordsPage.resetLanguageToEnglish();
      });
    });

    test(
      'Use service in Welsh',
      {
        tag: '@regression',
        annotation: { type: 'UAT', description: 'UAT-31' }
      },
      async ({ navigationFlow, recordsPage }) => {
        await test.step('I am signed in', () => navigationFlow.signIn());

        await test.step('I change the service language to Welsh', () => recordsPage.switchToWelsh());

        await test.step('The service should be displayed in Welsh', async () => {
          await recordsPage.expectTitle(welshRecordsPage.title);
          await expect(recordsPage.header.menuItems()).toHaveText(welshRecordsPage.menuItems);
        });
      }
    );

    test(
      'Choosing Cymraeg on a journey page keeps the journey query parameters',
      { tag: '@regression' },
      async ({ createdRecords, catchRecordFlow, addPortPage, departurePortPage }) => {
        await test.step('I have started a same-day catch record for "ACHILLES"', async () => {
          createdRecords.push(await catchRecordFlow.startRecord(vesselName));
          await catchRecordFlow.enterSameDayTrip();
        });

        await test.step('I am on the departure port search screen', () => addPortPage.goto(departurePortSearchPath));

        await test.step('I select "Cymraeg"', () => addPortPage.switchToWelsh());

        await test.step('The departure port search screen is reloaded with its journey query parameters', () =>
          addPortPage.expectUrl(departurePortSearchUrl));

        await test.step('I go to the "Select the port you set off from" screen', () =>
          departurePortPage.goto('/departure-port'));

        await test.step('The page language is still Welsh', () => expectWelshSharedComponents(departurePortPage));

        await test.step('"Plymouth" and "Lowestoft" are still shown as port options', async () => {
          await expect(departurePortPage.portRadio(plymouth)).toBeVisible();
          await expect(departurePortPage.portRadio(lowestoft)).toBeVisible();
        });
      }
    );

    test(
      'Reference data is not translated when Welsh is selected',
      { tag: '@regression' },
      async ({ createdRecords, navigationFlow, accountPage }) => {
        // Requesting createdRecords signs in and saves testFavourites; this test creates no drafts.
        void createdRecords;

        await test.step('I am on my account page', () => navigationFlow.openAccount());

        await checkWelshLabels(accountPage, accountPage.summaryKeys(), 'account summary row labels');

        await test.step('My account page is shown in Welsh', async () => {
          await accountPage.expectUrl(accountUrl);
          await expect(accountPage.pageHeading()).not.toHaveText('Your account');
        });

        await test.step('The vessel "ACHILLES" is still shown', () =>
          expect(accountPage.vesselNameHeading(vesselName)).toBeVisible());

        // Exact items in the summary values, so a saved value that only contains the name does not count
        await test.step('The ports "Plymouth" and "Lowestoft" are still shown', async () => {
          await expect.poll(() => accountPage.getSummaryValueItems()).toContain(plymouth);
          await expect.poll(() => accountPage.getSummaryValueItems()).toContain(lowestoft);
        });

        await test.step('The gear "Pots" is still shown', () =>
          expect.poll(() => accountPage.getSummaryValueItems()).toContain(pots.name));

        await test.step('The species "Atlantic cod (COD)" is still shown', () =>
          expect.poll(() => accountPage.getSummaryValueItems()).toContain(cod.name));
      }
    );

    test(
      'The records page and signed-in header are shown in Welsh',
      { tag: '@regression' },
      async ({ navigationFlow, recordsPage }) => {
        await test.step('I am signed in and on the records page', () => navigationFlow.signIn());

        await checkWelshLabels(recordsPage, recordsPage.recordsColumnHeaders(), 'table headers');

        await test.step('The records page is shown in Welsh', async () => {
          await recordsPage.expectUrl(recordsUrl);
          await recordsPage.expectTitle(welshRecordsPage.title);
        });

        await test.step('The header menu is shown in Welsh', () =>
          expect(recordsPage.header.menuItems()).toHaveText(welshRecordsPage.menuItems));
      }
    );

    test(
      'Shared components are shown in Welsh throughout the signed-in journey',
      { tag: '@regression' },
      async ({
        createdRecords,
        navigationFlow,
        catchRecordFlow,
        accountPage,
        recordsPage,
        selectVesselPage,
        tripDatePage,
        tripDepartureDatePage,
        tripReturnDatePage,
        departurePortPage,
        returnPortPage,
        gearSelectionPage,
        statisticalAreaPage,
        speciesSelectionPage,
        catchNotLandedPage,
        checkAnswersPage,
        addPortPage,
        addGearPage,
        addSpeciesPage,
        removePortPage,
        removeGearPage,
        removeSpeciesPage
      }) => {
        test.slow();

        await checkWelshPage(accountPage, 'account page', () => navigationFlow.openAccount());
        await checkWelshPage(recordsPage, 'records page', () => recordsPage.goto('/records'));
        await checkWelshPage(selectVesselPage, 'vessel selection page', () =>
          recordsPage.createNewRecordButton().click()
        );
        await checkWelshPage(tripDatePage, 'trip date page', async () => {
          await selectVesselPage.selectVessel(vesselName);
          await selectVesselPage.clickSaveAndContinue();
          const reference = await catchRecordFlow.readRecordReference();
          createdRecords.push(reference);
          navigationFlow.createdRecordReferences.add(reference);
        });
        await checkWelshPage(tripDepartureDatePage, 'trip departure date page', async () => {
          await tripDatePage.selectSameDate(false);
          await tripDatePage.clickSaveAndContinue();
        });
        await checkWelshPage(tripReturnDatePage, 'trip return date page', async () => {
          await tripDepartureDatePage.enterDateFrom(daysAgo(2));
          await tripDepartureDatePage.clickSaveAndContinue();
        });
        await checkWelshPage(departurePortPage, 'departure port page', async () => {
          await tripReturnDatePage.enterDateFrom(daysAgo(1));
          await tripReturnDatePage.clickSaveAndContinue();
        });
        await checkWelshPage(returnPortPage, 'return port page', async () => {
          await departurePortPage.selectPort(plymouth);
          await departurePortPage.clickSaveAndContinue();
        });
        await checkWelshPage(gearSelectionPage, 'gear selection page', async () => {
          await returnPortPage.selectPort(plymouth);
          await returnPortPage.clickSaveAndContinue();
        });
        await checkWelshPage(statisticalAreaPage, 'statistical area page', () => catchRecordFlow.selectGears([pots]));
        await checkWelshPage(speciesSelectionPage, 'species selection page', () =>
          catchRecordFlow.selectAreaFromMapForCurrentGear()
        );
        await checkWelshPage(catchNotLandedPage, 'catch not landed page', () =>
          catchRecordFlow.enterSpeciesForCurrentGear([cod])
        );
        await checkWelshPage(checkAnswersPage, 'check answers page', () => catchRecordFlow.confirmAllCatchLanded());

        const accountManagementPages = [
          { name: 'add port', page: addPortPage, link: accountPage.addPortLink },
          { name: 'add gear', page: addGearPage, link: accountPage.addGearLink },
          { name: 'add species', page: addSpeciesPage, link: accountPage.addSpeciesLink },
          { name: 'remove port', page: removePortPage, link: accountPage.removePortLink },
          { name: 'remove gear', page: removeGearPage, link: accountPage.removeGearLink },
          { name: 'remove species', page: removeSpeciesPage, link: accountPage.removeSpeciesLink }
        ];

        for (const { name, page, link } of accountManagementPages) {
          await checkWelshPage(page, `${name} page`, async () => {
            await accountPage.goto('/account');
            await link().click();
          });
        }
      }
    );

    test(
      'Date input labels and the error summary are shown in Welsh',
      { tag: '@regression' },
      async ({ createdRecords, catchRecordFlow, tripDatePage, tripDepartureDatePage }) => {
        await test.step('I have started a catch record for "ACHILLES" with a trip over more than one day', async () => {
          createdRecords.push(await catchRecordFlow.startRecord(vesselName));
          await tripDatePage.selectSameDate(false);
          await tripDatePage.clickSaveAndContinue();
        });

        await test.step('I am on the "Which date did you set off on your trip?" screen', () =>
          tripDepartureDatePage.expectUrl(tripDepartureDateUrl));

        await test.step('I select "Cymraeg"', () => tripDepartureDatePage.switchToWelsh());

        await test.step('The day, month and year labels are shown in Welsh', () =>
          expect(tripDepartureDatePage.dateInputLabels()).toHaveText(welshDateInputLabels));

        await test.step('I select "Cadw a pharhau" without entering a date', () =>
          tripDepartureDatePage.submitButton().click());

        await test.step('The error summary is shown in Welsh', async () => {
          await expect(tripDepartureDatePage.errorSummary()).toBeVisible();
          await expect(tripDepartureDatePage.errorSummary()).not.toContainText(englishErrorSummaryTitle);
          await expectNoBrokenTranslations(tripDepartureDatePage);
        });
      }
    );

    test(
      'Pagination and the menu button are shown in Welsh',
      { tag: '@regression' },
      async ({ navigationFlow, recordsPage }) => {
        await test.step('I am signed in and on the records page', async () => {
          await navigationFlow.signIn();
          await recordsPage.goto('/records');
        });

        await test.step('I select "Cymraeg"', () => recordsPage.switchToWelsh());

        await test.step('The results count and pagination are shown in Welsh', async () => {
          await expect(recordsPage.recordsResultsText()).toContainText(welshPagination.resultsPrefix);
          await expect(recordsPage.pagination()).toBeVisible();
          await expect(recordsPage.paginationNextLink(welshPagination.next)).toBeVisible();
          await expect(recordsPage.paginationNextLink(welshPagination.next)).toHaveText(welshPagination.next);
        });

        await test.step('I view the records page on a narrow screen', () =>
          recordsPage.resizeViewportAndReload(narrowScreen.width, narrowScreen.height));

        await test.step('The menu button is shown in Welsh', () =>
          expect(recordsPage.header.menuButton()).toHaveText(welshMenuButton));

        await test.step('No raw translation key or unfilled placeholder is shown', () =>
          expectNoBrokenTranslations(recordsPage));
      }
    );

    test(
      'Species search screen-reader messages are shown in Welsh',
      { tag: '@regression' },
      async ({ createdRecords, addSpeciesPage }) => {
        await test.step('I am signed in and on the add species screen from my account', async () => {
          // Requesting createdRecords signs in and saves testFavourites; this test creates no drafts
          void createdRecords;
          await addSpeciesPage.goto(addSpeciesFromAccountPath);
        });

        await test.step('I select "Cymraeg"', () => addSpeciesPage.switchToWelsh());

        await test.step('The search box hint is shown in Welsh', () =>
          expect(addSpeciesPage.speciesInput()).toHaveAttribute('placeholder', welshSpeciesSearch.placeholder));

        await test.step(`I search for "${speciesSearchTerm}"`, () =>
          addSpeciesPage.speciesInput().fill(speciesSearchTerm));

        await test.step('Screen readers are told in Welsh that results are available', () =>
          expectAnnouncement(addSpeciesPage.searchStatusMessages(), welshSpeciesSearch.resultsAvailable));

        await test.step(`I search for "${unknownSpeciesSearchTerm}"`, () =>
          addSpeciesPage.speciesInput().fill(unknownSpeciesSearchTerm));

        await test.step('Screen readers are told in Welsh that there are no results', () =>
          expectAnnouncement(addSpeciesPage.searchStatusMessages(), welshSpeciesSearch.noResults));

        await test.step('No raw translation key or unfilled placeholder is shown', () =>
          expectNoBrokenTranslations(addSpeciesPage));
      }
    );

    test(
      'Statistical area map screen-reader text is shown in Welsh',
      { tag: '@regression' },
      async ({ createdRecords, catchRecordFlow, statisticalAreaPage }) => {
        await test.step('I have started a same-day catch record for "ACHILLES" from "Plymouth" and opened the map', async () => {
          createdRecords.push(await catchRecordFlow.completeRecordToMap(sameDayRecord));
        });

        await test.step('I select "Cymraeg"', () => statisticalAreaPage.switchToWelsh());

        await test.step('The map, its hint and zoom controls have Welsh names for screen readers', async () => {
          await expect(statisticalAreaPage.mapCanvas()).toHaveAccessibleName(welshMap.name);
          await expect(statisticalAreaPage.mapHint()).toHaveText(welshMap.hint);
          await expect(statisticalAreaPage.mapZoomInControl()).toHaveAccessibleName(welshMap.zoomIn);
          await expect(statisticalAreaPage.mapZoomOutControl()).toHaveAccessibleName(welshMap.zoomOut);
        });

        await test.step('No raw translation key or unfilled placeholder is shown', () =>
          expectNoBrokenTranslations(statisticalAreaPage));
      }
    );

    test(
      'Map errors are shown in Welsh when map data cannot be loaded',
      { tag: '@regression' },
      async ({ createdRecords, catchRecordFlow, mapFlow, statisticalAreaPage }) => {
        test.slow();

        await test.step('I open the statistical area map for a new catch record', async () => {
          createdRecords.push(await catchRecordFlow.completeRecordToMap(sameDayRecord));
        });

        await test.step('I make the map data unavailable', async () => {
          await mapFlow.failSubrectanglesRequests();
          await statisticalAreaPage.reload();
          await expect(statisticalAreaPage.mapError()).toBeVisible();
        });

        await test.step('I select "Cymraeg"', () => statisticalAreaPage.switchToWelsh());

        await test.step('The map error message is shown in Welsh', async () => {
          await expect(statisticalAreaPage.mapError()).toContainText(welshMap.errorPrefix);
          await expect(statisticalAreaPage.mapError()).toContainText(welshMap.errorMessage);
        });
      }
    );

    test(
      'Date month text is shown in Welsh when Welsh is selected',
      { tag: '@regression' },
      async ({ createdRecords, catchRecordFlow, recordsPage }) => {
        test.slow();
        let reference = '';

        await test.step('I have a same-day draft catch record for "ACHILLES" ready for review', async () => {
          reference = await catchRecordFlow.completeRecordToReview(sameDayRecord);
          createdRecords.push(reference);
        });

        await test.step('I am on the records page', () => recordsPage.goto('/records'));

        await test.step('I select "Cymraeg"', () => recordsPage.switchToWelsh());

        await test.step("The draft's trip date is shown with a Welsh month and the day and year as digits", () =>
          expect(recordsPage.recordRowByReference(reference)).toContainText(welshRecordsListDate));
      }
    );
  });
});
