import { devices, expect, type APIRequestContext, type Page, test as base } from '@playwright/test';
import { allure } from 'allure-playwright';
import { SigninPage } from '../pages/account/sign-in.page';
import { ForgottenPasswordPage } from '../pages/account/forgottenPasswordPage';
import { ForgottenPasswordCodePage } from '../pages/account/forgottenPasswordCodePage';
import { HomePage } from '../pages/account/homePage';
import { RecordsPage } from '../pages/records/recordsPage';
import { DraftRecordPage } from '../pages/records/draftRecordPage';
import { SelectVesselPage } from '../pages/trip/selectVesselPage';
import { HealthApi } from '../services/health.api';
import { ReferenceDataApi } from '../services/referenceData.api';
import { createApiContext } from '../services/apiContext';
import { TripDatePage } from '../pages/trip/tripDatePage';
import { TripDepartureDatePage } from '../pages/trip/tripDepartureDatePage';
import { TripReturnDatePage } from '../pages/trip/tripReturnDatePage';
import { AddPortPage } from '../pages/ports/addPortPage';
import { ConfirmSamePortPage } from '../pages/ports/confirmSamePortPage';
import { DeparturePortPage } from '../pages/ports/departurePortPage';
import { ReturnPortPage } from '../pages/ports/returnPortPage';
import { GearSelectionPage } from '../pages/gears/gearSelectionPage';
import { AddGearPage } from '../pages/gears/addGearPage';
import { StatisticalAreaPage } from '../pages/statistical-area/statisticalAreaPage';
import { StatisticalAreaOtherPage } from '../pages/statistical-area/statisticalAreaOtherPage';
import { SpeciesSelectionPage } from '../pages/species/speciesSelectionPage';
import { AddSpeciesPage } from '../pages/species/addSpeciesPage';
import { CatchNotLandedPage } from '../pages/catch-record/catchNotLandedPage';
import { RemoveSpeciesPage } from '../pages/species/removeSpeciesPage';
import { CheckAnswersPage } from '../pages/records/checkAnswersPage';
import { SubmittedRecordPage } from '../pages/records/submittedRecordPage';
import { EditReasonPage } from '../pages/records/editReasonPage';
import { ConfirmationPage } from '../pages/records/confirmationPage';
import { AccountPage } from '../pages/account/accountPage';
import { RemoveGearPage } from '../pages/gears/removeGearPage';
import { RemovePortPage } from '../pages/ports/removePortPage';
import { AddSkipperPage } from '../pages/account/skippers/addSkipperPage';
import { SkipperDetailsPage } from '../pages/account/skippers/skipperDetailsPage';
import { SkipperCheckPage } from '../pages/account/skippers/skipperCheckPage';
import { SkipperConfirmationPage } from '../pages/account/skippers/skipperConfirmationPage';
import { RemoveSkipperPage } from '../pages/account/skippers/removeSkipperPage';
import { withSteps } from '../utils/withSteps';
import { type AppLanguage, createTestI18n, type TestI18n } from '../utils/i18n';
import {
  ensureAuthStorageFile,
  getAuthFilePath,
  getNamedTestAccount,
  getTestAccount,
  type TestAccount
} from '../utils/testAccounts';
import { MapFlow } from '../tests/ui/helpers/mapFlow';
import { NavigationFlow } from '../tests/ui/helpers/navigationFlow';
import { GearFlow } from '../tests/ui/helpers/gearFlow';
import { SpeciesFlow } from '../tests/ui/helpers/speciesFlow';
import { FavouritesFlow } from '../tests/ui/helpers/favouritesFlow';
import { SpeciesNotLandedPage } from '../pages/catch-record/speciesNotLandedPage';
import {
  CatchRecordFlow,
  emptyResolvedFavourites,
  type Favourites,
  noFavourites,
  type ResolvedFavourites
} from '../tests/ui/helpers/catchRecordFlow';

const pageObject =
  <T>(PageObjectClass: new (page: Page, i18n: TestI18n) => T) =>
  async ({ page, i18n }: { page: Page; i18n: TestI18n }, use: (pageObject: T) => Promise<void>) => {
    await use(new PageObjectClass(page, i18n));
  };

type CatchRecordSessionFixtures = {
  // When true, emulates a mobile device viewport, touch support, and user agent (e.g. test.use(mobile))
  isMobileView: boolean;
  // Initial UI language for the test's isolated i18next instance; defaults to English
  language: AppLanguage;
  // Optional named test account from .env (e.g. test.use(user1)); defaults to worker parallelIndex account
  testUser: string | undefined;
  // Favourites the account needs for the test; set per describe block with test.use({ testFavourites })
  testFavourites: Favourites;
  // When true, reuses already-saved account favourites first and skips adding duplicates
  reuseExistingFavourites: boolean;
  // Favourites that must not be saved during the test; removed at sign-in and restored afterwards
  absentFavourites: Favourites;
  // Internal session state shared between createdRecords and accountFavourites
  catchRecordSession: { createdRecords: string[]; favourites: ResolvedFavourites };
  // Active favourites resolved for the test (reusing existing ones when reuseExistingFavourites is true)
  accountFavourites: ResolvedFavourites;
  // Signs in and prepares favourites; afterwards deletes the test's drafts and restores the favourites it changed
  createdRecords: string[];
  // Records environment/project parameters for Allure reports
  allureContext: void;
};

type CommonFixtures = CatchRecordSessionFixtures & {
  i18n: TestI18n;
  testAccount: TestAccount | undefined;
  signInPage: SigninPage;
  forgottenPasswordPage: ForgottenPasswordPage;
  forgottenPasswordCodePage: ForgottenPasswordCodePage;
  homePage: HomePage;
  recordsPage: RecordsPage;
  draftRecordPage: DraftRecordPage;
  selectVesselPage: SelectVesselPage;
  healthApi: HealthApi;
  referenceDataApi: ReferenceDataApi;
  tripDatePage: TripDatePage;
  tripDepartureDatePage: TripDepartureDatePage;
  tripReturnDatePage: TripReturnDatePage;
  addPortPage: AddPortPage;
  confirmSamePortPage: ConfirmSamePortPage;
  departurePortPage: DeparturePortPage;
  returnPortPage: ReturnPortPage;
  gearSelectionPage: GearSelectionPage;
  addGearPage: AddGearPage;
  statisticalAreaPage: StatisticalAreaPage;
  statisticalAreaOtherPage: StatisticalAreaOtherPage;
  speciesSelectionPage: SpeciesSelectionPage;
  addSpeciesPage: AddSpeciesPage;
  catchNotLandedPage: CatchNotLandedPage;
  removeSpeciesPage: RemoveSpeciesPage;
  checkAnswersPage: CheckAnswersPage;
  submittedRecordPage: SubmittedRecordPage;
  editReasonPage: EditReasonPage;
  confirmationPage: ConfirmationPage;
  accountPage: AccountPage;
  removeGearPage: RemoveGearPage;
  removePortPage: RemovePortPage;
  addSkipperPage: AddSkipperPage;
  skipperDetailsPage: SkipperDetailsPage;
  skipperCheckPage: SkipperCheckPage;
  skipperConfirmationPage: SkipperConfirmationPage;
  removeSkipperPage: RemoveSkipperPage;
  mapFlow: MapFlow;
  navigationFlow: NavigationFlow;
  gearFlow: GearFlow;
  speciesFlow: SpeciesFlow;
  favouritesFlow: FavouritesFlow;
  speciesNotLandedPage: SpeciesNotLandedPage;
  catchRecordFlow: CatchRecordFlow;
};

export const user = (userId: string) => ({ testUser: userId }) as const;
export const user1 = user('user1');
export const user2 = user('user2');
export const user3 = user('user3');
export const user4 = user('user4');
export const mobile = { isMobileView: true } as const;

const getMobileDevice = (browserName: string) =>
  browserName === 'webkit' ? devices['iPhone 17 Pro'] : devices['Pixel 10 Pro XL'];

export const test = base.extend<CommonFixtures>({
  isMobileView: [false, { option: true }],
  viewport: async ({ viewport, isMobileView, browserName }, use) => {
    await use(isMobileView ? getMobileDevice(browserName).viewport : viewport);
  },
  hasTouch: async ({ hasTouch, isMobileView, browserName }, use) => {
    await use(isMobileView ? getMobileDevice(browserName).hasTouch : hasTouch);
  },
  isMobile: async ({ isMobile, isMobileView, browserName }, use) => {
    await use(isMobileView && browserName !== 'firefox' ? getMobileDevice(browserName).isMobile : isMobile);
  },
  deviceScaleFactor: async ({ deviceScaleFactor, isMobileView, browserName }, use) => {
    await use(isMobileView ? getMobileDevice(browserName).deviceScaleFactor : deviceScaleFactor);
  },
  userAgent: async ({ userAgent, isMobileView, browserName }, use) => {
    await use(isMobileView ? getMobileDevice(browserName).userAgent : userAgent);
  },
  language: ['en', { option: true }],
  i18n: async ({ language }, use) => {
    await use(await createTestI18n(language));
  },
  testUser: [undefined, { option: true }],
  storageState: async ({ testUser }, use, testInfo) => {
    const environmentName = process.env.CATCH_RECORDING_ENV ?? process.env.ENVIRONMENT ?? 'test';
    const accountId = testUser ?? getTestAccount(testInfo.parallelIndex)?.id ?? 'user1';
    const authFile = getAuthFilePath(environmentName, accountId);
    ensureAuthStorageFile(authFile);
    await use(authFile);
  },
  testAccount: async ({ testUser }, use, testInfo) => {
    const account = testUser ? getNamedTestAccount(testUser) : getTestAccount(testInfo.parallelIndex);
    await use(account);
  },
  allureContext: [
    async ({}, use, testInfo) => {
      await allure.parameter('Environment', process.env.CATCH_RECORDING_ENV ?? process.env.ENVIRONMENT ?? 'test');
      await allure.parameter('Project', testInfo.project.name);
      await use();
    },
    { auto: true }
  ],
  page: async ({ page }, use, testInfo) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const failedResponses: string[] = [];

    page.on('console', (message) => {
      if (message.type() === 'error') {
        consoleErrors.push(message.text());
      }
    });
    page.on('pageerror', (error) => {
      pageErrors.push(error.stack ?? error.message);
    });
    page.on('response', (response) => {
      if (response.status() >= 400) {
        failedResponses.push(`${response.status()} ${response.request().method()} ${response.url()}`);
      }
    });

    await use(page);

    if (testInfo.status !== testInfo.expectedStatus) {
      await allure.parameter('Failed URL', page.url());
      if (consoleErrors.length > 0) {
        await testInfo.attach('Console errors', {
          body: consoleErrors.join('\n'),
          contentType: 'text/plain'
        });
      }
      if (pageErrors.length > 0) {
        await testInfo.attach('Uncaught page errors', {
          body: pageErrors.join('\n\n'),
          contentType: 'text/plain'
        });
      }
      if (failedResponses.length > 0) {
        await testInfo.attach('HTTP error responses (4xx/5xx)', {
          body: failedResponses.join('\n'),
          contentType: 'text/plain'
        });
      }
    }
  },
  testFavourites: [noFavourites, { option: true }],
  reuseExistingFavourites: [false, { option: true }],
  absentFavourites: [noFavourites, { option: true }],
  catchRecordSession: async (
    { navigationFlow, catchRecordFlow, testFavourites, reuseExistingFavourites, absentFavourites },
    use
  ) => {
    const createdRecords: string[] = [];
    let activeFavourites: ResolvedFavourites = emptyResolvedFavourites;
    let addedFavourites: Favourites = noFavourites;
    let removedFavourites: Favourites = noFavourites;

    await base.step('Setup: I am signed in with the test favourites saved', async () => {
      await navigationFlow.signIn();
      const prepared = await catchRecordFlow.prepareFavourites(testFavourites, {
        reuseExisting: reuseExistingFavourites
      });
      activeFavourites = prepared.active;
      addedFavourites = prepared.added;
      removedFavourites = await catchRecordFlow.removeSavedFavourites(absentFavourites);
    });

    await use({ createdRecords, favourites: activeFavourites });

    // Each step runs even if an earlier one fails, so one broken clean-up does not leave the rest behind
    await base.step('Teardown: Clean up created drafts and restore favourites', async () => {
      const cleanupSteps = [
        () => catchRecordFlow.deleteCreatedDrafts(createdRecords),
        () => catchRecordFlow.restoreFavourites(addedFavourites),
        () => catchRecordFlow.restoreAbsentFavourites(absentFavourites, removedFavourites)
      ];
      const failures: unknown[] = [];
      for (const cleanupStep of cleanupSteps) {
        try {
          await cleanupStep();
        } catch (error) {
          failures.push(error);
        }
      }
      if (failures.length > 0) throw failures[0];
    });
  },
  createdRecords: async ({ catchRecordSession }, use) => {
    await use(catchRecordSession.createdRecords);
  },
  accountFavourites: async ({ catchRecordSession }, use) => {
    await use(catchRecordSession.favourites);
  },
  navigationFlow: async (
    {
      testUser,
      testAccount,
      homePage,
      signInPage,
      forgottenPasswordPage,
      accountPage,
      recordsPage,
      speciesSelectionPage,
      addSpeciesPage,
      statisticalAreaOtherPage,
      addPortPage,
      confirmSamePortPage,
      selectVesselPage,
      tripDatePage,
      departurePortPage,
      returnPortPage,
      statisticalAreaPage,
      gearSelectionPage,
      addGearPage,
      catchNotLandedPage,
      checkAnswersPage
    },
    use
  ) => {
    await use(
      withSteps(
        new NavigationFlow(
          {
            homePage,
            signInPage,
            forgottenPasswordPage,
            accountPage,
            recordsPage,
            speciesSelectionPage,
            addSpeciesPage,
            statisticalAreaOtherPage,
            addPortPage,
            confirmSamePortPage,
            selectVesselPage,
            tripDatePage,
            departurePortPage,
            returnPortPage,
            statisticalAreaPage,
            gearSelectionPage,
            addGearPage,
            catchNotLandedPage,
            checkAnswersPage
          },
          testAccount,
          testUser
        )
      )
    );
  },
  gearFlow: async ({ addGearPage, accountPage, removeGearPage }, use) => {
    await use(withSteps(new GearFlow({ addGearPage, accountPage, removeGearPage })));
  },
  speciesFlow: async ({ addSpeciesPage, speciesSelectionPage }, use) => {
    await use(withSteps(new SpeciesFlow({ addSpeciesPage, speciesSelectionPage })));
  },
  favouritesFlow: async (
    { accountPage, addSpeciesPage, removeSpeciesPage, removeGearPage, addPortPage, removePortPage, gearFlow },
    use
  ) => {
    await use(
      withSteps(
        new FavouritesFlow(
          { accountPage, addSpeciesPage, removeSpeciesPage, removeGearPage, addPortPage, removePortPage },
          gearFlow
        )
      )
    );
  },
  mapFlow: async ({ statisticalAreaPage, navigationFlow }, use) => {
    await use(withSteps(new MapFlow(statisticalAreaPage, navigationFlow)));
  },
  catchRecordFlow: async (
    {
      accountPage,
      recordsPage,
      tripDatePage,
      tripDepartureDatePage,
      tripReturnDatePage,
      addPortPage,
      departurePortPage,
      returnPortPage,
      gearSelectionPage,
      statisticalAreaPage,
      statisticalAreaOtherPage,
      speciesSelectionPage,
      catchNotLandedPage,
      speciesNotLandedPage,
      checkAnswersPage,
      draftRecordPage,
      navigationFlow,
      favouritesFlow,
      i18n
    },
    use
  ) => {
    await use(
      withSteps(
        new CatchRecordFlow(
          {
            accountPage,
            recordsPage,
            tripDatePage,
            tripDepartureDatePage,
            tripReturnDatePage,
            addPortPage,
            departurePortPage,
            returnPortPage,
            gearSelectionPage,
            statisticalAreaPage,
            statisticalAreaOtherPage,
            speciesSelectionPage,
            catchNotLandedPage,
            speciesNotLandedPage,
            checkAnswersPage,
            draftRecordPage
          },
          navigationFlow,
          favouritesFlow,
          i18n
        )
      )
    );
  },
  speciesNotLandedPage: pageObject(SpeciesNotLandedPage),
  signInPage: pageObject(SigninPage),
  forgottenPasswordPage: pageObject(ForgottenPasswordPage),
  forgottenPasswordCodePage: pageObject(ForgottenPasswordCodePage),
  homePage: pageObject(HomePage),
  recordsPage: pageObject(RecordsPage),
  draftRecordPage: pageObject(DraftRecordPage),
  selectVesselPage: pageObject(SelectVesselPage),
  tripDatePage: pageObject(TripDatePage),
  tripDepartureDatePage: pageObject(TripDepartureDatePage),
  tripReturnDatePage: pageObject(TripReturnDatePage),
  addPortPage: pageObject(AddPortPage),
  confirmSamePortPage: pageObject(ConfirmSamePortPage),
  departurePortPage: pageObject(DeparturePortPage),
  returnPortPage: pageObject(ReturnPortPage),
  gearSelectionPage: pageObject(GearSelectionPage),
  addGearPage: pageObject(AddGearPage),
  statisticalAreaPage: pageObject(StatisticalAreaPage),
  statisticalAreaOtherPage: pageObject(StatisticalAreaOtherPage),
  speciesSelectionPage: pageObject(SpeciesSelectionPage),
  addSpeciesPage: pageObject(AddSpeciesPage),
  catchNotLandedPage: pageObject(CatchNotLandedPage),
  removeSpeciesPage: pageObject(RemoveSpeciesPage),
  checkAnswersPage: pageObject(CheckAnswersPage),
  submittedRecordPage: pageObject(SubmittedRecordPage),
  editReasonPage: pageObject(EditReasonPage),
  confirmationPage: pageObject(ConfirmationPage),
  accountPage: pageObject(AccountPage),
  removeGearPage: pageObject(RemoveGearPage),
  removePortPage: pageObject(RemovePortPage),
  addSkipperPage: pageObject(AddSkipperPage),
  skipperDetailsPage: pageObject(SkipperDetailsPage),
  skipperCheckPage: pageObject(SkipperCheckPage),
  skipperConfirmationPage: pageObject(SkipperConfirmationPage),
  removeSkipperPage: pageObject(RemoveSkipperPage),
  healthApi: async ({ request }: { request: APIRequestContext }, use) => {
    await use(new HealthApi(request));
  },
  // Own request context so UI projects (whose baseURL is the frontend) can also reach the API host
  referenceDataApi: async ({ playwright }, use) => {
    const apiBaseURL = process.env.CATCH_RECORDING_API_BASE_URL;

    if (!apiBaseURL) {
      throw new Error('CATCH_RECORDING_API_BASE_URL must be set to use referenceDataApi');
    }

    const apiRequest = await createApiContext(playwright.request, apiBaseURL);

    await use(new ReferenceDataApi(apiRequest));
    await apiRequest.dispose();
  }
});

export { expect };
