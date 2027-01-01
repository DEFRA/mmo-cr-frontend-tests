/**
 * Reusable journeys for signing in and navigating through the catch record pages.
 *
 * @author Randhir Patel
 * @since 2026-10-27
 */
import { expect, type Locator } from '@playwright/test';
import { type TestAccount } from '../../../utils/testAccounts';
import { type AccountPage } from '../../../pages/account/accountPage';
import { type AddGearPage } from '../../../pages/gears/addGearPage';
import { type AddPortPage } from '../../../pages/ports/addPortPage';
import { type AddSpeciesPage } from '../../../pages/species/addSpeciesPage';
import { type CatchNotLandedPage } from '../../../pages/catch-record/catchNotLandedPage';
import { type CheckAnswersPage } from '../../../pages/records/checkAnswersPage';
import { type ConfirmSamePortPage } from '../../../pages/ports/confirmSamePortPage';
import { type DeparturePortPage } from '../../../pages/ports/departurePortPage';
import { type ForgottenPasswordPage } from '../../../pages/account/forgottenPasswordPage';
import { type HomePage } from '../../../pages/account/homePage';
import { type GearSelectionPage } from '../../../pages/gears/gearSelectionPage';
import { type RecordsPage } from '../../../pages/records/recordsPage';
import { type ReturnPortPage } from '../../../pages/ports/returnPortPage';
import { type SelectVesselPage } from '../../../pages/trip/selectVesselPage';
import { type SigninPage } from '../../../pages/account/signInPage';
import { type SpeciesSelectionPage } from '../../../pages/species/speciesSelectionPage';
import { type StatisticalAreaOtherPage } from '../../../pages/statistical-area/statisticalAreaOtherPage';
import { type StatisticalAreaPage } from '../../../pages/statistical-area/statisticalAreaPage';
import { type TripDatePage } from '../../../pages/trip/tripDatePage';
import { vessels, ports, gears } from '../../../test-data/testData';

export type SignInOptions = {
  email?: string;
  password?: string;
  requiredCredentialsMessage?: string;
};

export class NavigationFlow {
  readonly createdRecordReferences = new Set<string>();

  constructor(
    private readonly pages: {
      homePage: HomePage;
      signInPage: SigninPage;
      forgottenPasswordPage: ForgottenPasswordPage;
      accountPage: AccountPage;
      recordsPage: RecordsPage;
      speciesSelectionPage: SpeciesSelectionPage;
      addSpeciesPage: AddSpeciesPage;
      statisticalAreaOtherPage: StatisticalAreaOtherPage;
      addPortPage: AddPortPage;
      confirmSamePortPage: ConfirmSamePortPage;
      selectVesselPage: SelectVesselPage;
      tripDatePage: TripDatePage;
      departurePortPage: DeparturePortPage;
      returnPortPage: ReturnPortPage;
      statisticalAreaPage: StatisticalAreaPage;
      gearSelectionPage: GearSelectionPage;
      catchNotLandedPage: CatchNotLandedPage;
      checkAnswersPage: CheckAnswersPage;
      addGearPage: AddGearPage;
    },
    private readonly defaultAccount?: TestAccount,
    private readonly requestedUserId?: string
  ) {}

  async openHomePage(): Promise<void> {
    const { homePage } = this.pages;

    await homePage.goto('/');
    await homePage.expectOnPage();
  }

  // Starts from the home page, as a user would, and selects Start now
  async openSignIn(): Promise<void> {
    const { homePage, signInPage } = this.pages;

    await this.openHomePage();
    await homePage.startNowButton().click();
    await signInPage.expectOnPage();
  }

  /** Open Reset your password from the Sign in screen. */
  async openForgottenPassword(): Promise<void> {
    const { signInPage, forgottenPasswordPage } = this.pages;

    await this.openSignIn();
    await signInPage.forgotPasswordLink().click();
    await forgottenPasswordPage.expectOnPage();
  }

  /** Navigate directly to a protected route (e.g. to verify unauthenticated redirect or session termination). */
  async openProtectedPage(path: string): Promise<void> {
    await this.pages.recordsPage.goto(path);
  }

  /** Navigate directly to a public or service path (e.g. /cookies, /privacy-notice, or an invalid route). */
  async openPath(path: string): Promise<void> {
    await this.pages.homePage.goto(path);
  }

  /** Return the current browser URL path and query string without exposing raw page.url() in specs. */
  async currentUrl(): Promise<string> {
    return this.pages.homePage.page.url();
  }

  async signIn(options: SignInOptions = {}): Promise<void> {
    const { signInPage, recordsPage } = this.pages;

    const email =
      options.email ??
      this.defaultAccount?.email ??
      (this.requestedUserId ? '' : (process.env.CATCH_RECORDING_EMAIL ?? ''));
    const password =
      options.password ??
      this.defaultAccount?.password ??
      (this.requestedUserId ? '' : (process.env.CATCH_RECORDING_PASSWORD ?? ''));
    if ((!email || !password) && (options.requiredCredentialsMessage || this.requestedUserId)) {
      throw new Error(
        options.requiredCredentialsMessage ?? `Credentials for "${this.requestedUserId}" are not configured in .env`
      );
    }

    const hasCustomCredentials = options.email !== undefined || options.password !== undefined;
    if (!hasCustomCredentials) {
      // Go straight to /records when reusing storageState, and confirm Sign out is visible before treating
      // the session as authenticated.
      await recordsPage.goto('/records');
      await expect(
        recordsPage.header.signOutButton().or(signInPage.pageHeading()).or(recordsPage.pageHeading()).first(),
        'Records or Sign in page to be visible'
      ).toBeVisible();
      if (await recordsPage.header.signOutButton().isVisible()) {
        return;
      }
      await this.openSignIn();
      await signInPage.login(email, password);
      await recordsPage.expectOnPage();
      return;
    }

    await this.openSignIn();
    await signInPage.login(email, password);
    await recordsPage.expectOnPage();
  }

  async openAccount(): Promise<void> {
    const { accountPage } = this.pages;

    await accountPage.header.accountLink().click();
    await accountPage.expectOnPage();
  }

  async openRecords(): Promise<void> {
    const { recordsPage } = this.pages;

    await recordsPage.header.homeLink().click();
    await recordsPage.expectOnPage();
  }

  async signInAndOpenAccount(options: SignInOptions = {}): Promise<void> {
    await this.signIn(options);
    await this.openAccount();
  }

  async signInAndOpenAccountFromRecords(options: SignInOptions = {}): Promise<void> {
    const { recordsPage, accountPage } = this.pages;

    await this.signIn(options);
    await recordsPage.topMenu.yourAccount().click();
    await expect(accountPage.vesselDetailsHeading(), 'Vessel details heading to be visible').toBeVisible();
  }

  async openAddGear(): Promise<void> {
    const { accountPage, addGearPage } = this.pages;

    await this.openAccount();
    await accountPage.clickAddGear();
    await addGearPage.expectOnPage();
  }

  // Follows the Back link from the page being shown (catch not landed, add species) to species selection
  async returnToSpeciesSelection(): Promise<void> {
    const { speciesSelectionPage } = this.pages;

    await speciesSelectionPage.common.backLink().click();
    await speciesSelectionPage.expectOnPage();
  }

  async saveSpeciesAndReturn(): Promise<void> {
    const { speciesSelectionPage, catchNotLandedPage } = this.pages;

    await speciesSelectionPage.clickSaveAndContinue();
    await catchNotLandedPage.expectOnPage();
    await this.returnToSpeciesSelection();
  }

  // Follows the Back link from species selection to the map for the gear
  async returnToMap(): Promise<void> {
    const { statisticalAreaPage } = this.pages;

    await statisticalAreaPage.common.backLink().click();
    await statisticalAreaPage.expectOnPage();
  }

  private async selectOrAddGear(gearName: string): Promise<void> {
    const { gearSelectionPage, addGearPage, statisticalAreaPage } = this.pages;

    if (await gearSelectionPage.pageHeading().isVisible()) {
      const savedGearCheckbox = gearSelectionPage.gearCheckbox(gearName).first();
      if (await savedGearCheckbox.isVisible()) {
        // Fills any empty measurement fields revealed by the selection (e.g. hooks for longlines)
        await gearSelectionPage.selectGear(gearName);
        await gearSelectionPage.clickSaveAndContinue();
        return;
      }
      await gearSelectionPage.addGearLink().click();
    }

    await expect(
      addGearPage.pageHeading().or(addGearPage.selectionHeading()),
      'Add gear heading to be visible'
    ).toBeVisible();
    await addGearPage.searchAndSelectGear(gearName);
    await addGearPage.clickSaveAndContinue();
    await expect(
      addGearPage.measurementsHeading().or(gearSelectionPage.pageHeading()).or(statisticalAreaPage.pageHeading()),
      'Gear measurements, gear selection or statistical area heading to be visible'
    ).toBeVisible();

    if (await addGearPage.measurementsHeading().isVisible()) {
      await addGearPage.fillDefaultMeasurements('1');
      await addGearPage.clickSaveAndContinue();
      await expect(
        gearSelectionPage.pageHeading().or(statisticalAreaPage.pageHeading()),
        'Gear selection or statistical area heading to be visible'
      ).toBeVisible();
    }

    if (await gearSelectionPage.pageHeading().isVisible()) {
      await gearSelectionPage.gearCheckbox(gearName).first().check();
      await gearSelectionPage.clickSaveAndContinue();
    }
  }

  // Selects a favourite gear on gear selection (adding it only if absent), which opens the map for that gear
  async selectGearForMap(gearName = gears.setLonglines.name): Promise<void> {
    await this.selectOrAddGear(gearName);
    await this.pages.statisticalAreaPage.expectOnPage();
  }

  // Requires a signed-in user; reaches species selection through a new catch record
  async openSpeciesSelectionForNewRecord(
    portName = ports.first,
    vesselName = vessels.testVessel,
    returnPortName = ports.third
  ): Promise<void> {
    const { statisticalAreaPage, speciesSelectionPage } = this.pages;

    await this.openGearSelectionForNewRecord(portName, vesselName, returnPortName);
    await statisticalAreaPage.installCanvasProbe();
    await this.selectGearForMap();
    await statisticalAreaPage.selectMiddleMapArea();
    await speciesSelectionPage.expectOnPage();
  }

  async openGearSelectionForNewRecord(
    portName = ports.first,
    vesselName = vessels.testVessel,
    returnPortName = ports.third
  ): Promise<void> {
    await this.startCatchRecord(vesselName);
    await this.selectDepartureAndReturnPorts(portName, returnPortName);
  }

  async openAddSpecies(): Promise<void> {
    const { speciesSelectionPage, addSpeciesPage } = this.pages;

    await speciesSelectionPage.clickAddSpecies();
    await addSpeciesPage.expectOnPage();
    await expect(addSpeciesPage.speciesInput(), 'Species input to be visible').toBeVisible();
    await expect(addSpeciesPage.speciesInput(), 'Species input to be editable').toBeEditable();
  }

  // Creates a draft for the vessel and stops on the trip-date question
  async openNewRecord(vesselName = vessels.testVessel): Promise<string> {
    const { recordsPage, selectVesselPage, tripDatePage } = this.pages;

    await this.openRecords();
    await recordsPage.createNewRecordButton().click();
    await selectVesselPage.selectVessel(vesselName);
    await selectVesselPage.clickSaveAndContinue();
    await tripDatePage.expectOnPage();
    const reference = await tripDatePage.getRecordReference();
    this.createdRecordReferences.add(reference);
    return reference;
  }

  async expectDeparturePortPrompt(): Promise<void> {
    const { departurePortPage, addPortPage } = this.pages;

    await expect(
      departurePortPage.pageHeading().or(addPortPage.pageHeading()),
      'Departure port heading to be visible'
    ).toBeVisible();
  }

  async startCatchRecord(vesselName = vessels.testVessel): Promise<string> {
    const { tripDatePage } = this.pages;

    const reference = await this.openNewRecord(vesselName);
    await tripDatePage.yesRadio().check();
    await tripDatePage.clickSaveAndContinue();
    await this.expectDeparturePortPrompt();
    return reference;
  }

  async openStatisticalAreaMap(
    options: { portName?: string; returnPortName?: string; vesselName?: string; signInOptions?: SignInOptions } = {}
  ): Promise<void> {
    const {
      portName = ports.first,
      returnPortName = ports.third,
      vesselName = vessels.testVessel,
      signInOptions
    } = options;

    await this.signIn(signInOptions);
    await this.openGearSelectionForNewRecord(portName, vesselName, returnPortName);
    await this.pages.statisticalAreaPage.installCanvasProbe();
    await this.selectGearForMap();
  }

  async openStatisticalAreaOther(portName = ports.fifth, vesselName = vessels.testVessel): Promise<void> {
    const { statisticalAreaPage } = this.pages;

    await this.openStatisticalAreaMap({
      portName,
      vesselName,
      signInOptions: {
        requiredCredentialsMessage:
          'CATCH_RECORDING_EMAIL and CATCH_RECORDING_PASSWORD are required for statistical area UI tests'
      }
    });
    await statisticalAreaPage.clickOther();
  }

  private async selectOrAddPort(
    selectionPage: DeparturePortPage | ReturnPortPage,
    addHeading: Locator,
    portName: string
  ): Promise<void> {
    const { addPortPage } = this.pages;

    if (await selectionPage.pageHeading().isVisible()) {
      const savedPortRadio = selectionPage.portRadio(portName).first();
      if (await savedPortRadio.isVisible()) {
        await savedPortRadio.check();
        await selectionPage.clickSaveAndContinue();
        return;
      }
      await selectionPage.clickAddPort();
    }

    await expect(addHeading, 'Add port heading to be visible').toBeVisible();
    await addPortPage.searchAndSelectPort(portName);
    await addPortPage.clickSaveAndContinue();
  }

  // Selects the departure and return ports, then lands on gear selection
  async selectDepartureAndReturnPorts(portName: string, returnPortName = ports.third): Promise<void> {
    const { addPortPage, confirmSamePortPage, departurePortPage, returnPortPage, gearSelectionPage } = this.pages;

    await this.selectOrAddPort(departurePortPage, addPortPage.pageHeading(), portName);

    // Depending on the account's favourite ports, the app asks to confirm the same port,
    // lists favourite return ports, or goes straight to the return-port search
    await expect(
      confirmSamePortPage.pageHeading().or(returnPortPage.pageHeading()).or(addPortPage.returnPortHeading()),
      'Page heading to be visible'
    ).toBeVisible();

    if (returnPortName === portName && (await confirmSamePortPage.pageHeading().isVisible())) {
      await confirmSamePortPage.selectSamePort(true);
      await confirmSamePortPage.clickSaveAndContinue();
    } else {
      await this.selectOrAddPort(returnPortPage, addPortPage.returnPortHeading(), returnPortName);
    }
    await gearSelectionPage.expectOnPage();
  }
}
