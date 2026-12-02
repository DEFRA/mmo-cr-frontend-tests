import { expect } from '@playwright/test';
import { type AccountPage } from '../../../pages/account/accountPage';
import { type CatchNotLandedPage } from '../../../pages/catch-record/catchNotLandedPage';
import { type CheckAnswersPage } from '../../../pages/records/checkAnswersPage';
import { type DeparturePortPage } from '../../../pages/ports/departurePortPage';
import { type DraftRecordPage } from '../../../pages/records/draftRecordPage';
import { type GearSelectionPage } from '../../../pages/gears/gearSelectionPage';
import { type RecordsPage } from '../../../pages/records/recordsPage';
import { type ReturnPortPage } from '../../../pages/ports/returnPortPage';
import { type SpeciesNotLandedPage } from '../../../pages/catch-record/speciesNotLandedPage';
import { type SpeciesSelectionPage } from '../../../pages/species/speciesSelectionPage';
import { type StatisticalAreaOtherPage } from '../../../pages/statistical-area/statisticalAreaOtherPage';
import { type StatisticalAreaPage } from '../../../pages/statistical-area/statisticalAreaPage';
import { type TripDatePage } from '../../../pages/trip/tripDatePage';
import { type TripDepartureDatePage } from '../../../pages/trip/tripDepartureDatePage';
import { type TripReturnDatePage } from '../../../pages/trip/tripReturnDatePage';
import { type FavouritesFlow } from './favouritesFlow';
import { type NavigationFlow } from './navigationFlow';
import { type AppLanguage, defaultTestI18n, type TestI18n } from '../../../utils/i18n';

export type SpeciesCatch = { name: string; code: string; weight: string };
// Gear measurements are saved with the favourite gear, so catch recording only selects the gear
export type GearData = { name: string };
// Omit areaCode to pick a visible sub-rectangle on the map instead of searching under "Other"
export type GearCatch = { gear: GearData; areaCode?: string; species: SpeciesCatch[] };
export type NotLandedCatch = { speciesName: string; weightKeptOnboard: string };
// Upper bound on the questions between a resumed draft and the review page
const maxQuestions = 15;
export type Favourites = { ports: string[]; gears: string[]; species: string[] };
export type TripDates = { departureDate: Date; returnDate: Date };
export type CatchRecordData = {
  vesselName: string;
  // Omit for a trip that started and finished today
  tripDates?: TripDates;
  departurePort: string;
  returnPort: string;
  gearCatches: GearCatch[];
  notLanded?: NotLandedCatch;
};

export type MultiDayCatchRecordData = CatchRecordData & { tripDates: TripDates };

export const noFavourites: Favourites = { ports: [], gears: [], species: [] };

export { recordReferencePattern } from '../../../pages/trip/tripDatePage';

const londonDatePartsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric'
});

/**
 * Return a local-noon Date for the UK (Europe/London) calendar day `days` before `referenceDate`.
 */
export const daysAgo = (days: number, referenceDate: Date = new Date()): Date => {
  const parts = londonDatePartsFormatter.formatToParts(referenceDate);
  const day = Number(parts.find((part) => part.type === 'day')?.value);
  const month = Number(parts.find((part) => part.type === 'month')?.value);
  const year = Number(parts.find((part) => part.type === 'year')?.value);
  return new Date(year, month - 1, day - days, 12, 0, 0);
};

// Check your details shows dates as "14 November 2026"
export const reviewDate = (date: Date, language: AppLanguage = 'en'): string =>
  date.toLocaleDateString(language === 'cy' ? 'cy-GB' : 'en-GB', {
    timeZone: 'Europe/London',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

// The records table shows trip end dates as "16 Nov 2026"
export const recordsListDate = (date: Date, language: AppLanguage = 'en'): string =>
  date.toLocaleDateString(language === 'cy' ? 'cy-GB' : 'en-GB', {
    timeZone: 'Europe/London',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

/**
 * Complete catch-record journeys for the end-to-end UAT specs.
 * Starts, fills and reviews catch records, and restores favourites and drafts created by a test.
 *
 * @author Randhir Patel
 * @since 2026-11-17
 */
export class CatchRecordFlow {
  private canvasProbeInstalled = false;

  constructor(
    private readonly pages: {
      accountPage: AccountPage;
      recordsPage: RecordsPage;
      tripDatePage: TripDatePage;
      tripDepartureDatePage: TripDepartureDatePage;
      tripReturnDatePage: TripReturnDatePage;
      departurePortPage: DeparturePortPage;
      returnPortPage: ReturnPortPage;
      gearSelectionPage: GearSelectionPage;
      statisticalAreaPage: StatisticalAreaPage;
      statisticalAreaOtherPage: StatisticalAreaOtherPage;
      speciesSelectionPage: SpeciesSelectionPage;
      catchNotLandedPage: CatchNotLandedPage;
      speciesNotLandedPage: SpeciesNotLandedPage;
      checkAnswersPage: CheckAnswersPage;
      draftRecordPage: DraftRecordPage;
    },
    private readonly navigationFlow: NavigationFlow,
    private readonly favouritesFlow: FavouritesFlow,
    private readonly i18n: TestI18n = defaultTestI18n
  ) {}

  private hasFavourites(favourites: Favourites): boolean {
    return favourites.ports.length + favourites.gears.length + favourites.species.length > 0;
  }

  // Returns only the favourites this call added so the shared account can be restored afterwards
  async ensureFavourites(favourites: Favourites, openAccount = true): Promise<Favourites> {
    if (!this.hasFavourites(favourites)) return noFavourites;

    const { accountPage } = this.pages;

    if (openAccount) {
      await this.navigationFlow.openAccount();
    }
    const savedPorts = await accountPage.getPortsUsed();
    const savedGear = await accountPage.getGearOnboardText();
    const savedSpecies = await accountPage.getSpeciesCaught();
    const added: Favourites = {
      ports: favourites.ports.filter((port) => !savedPorts.includes(port)),
      gears: favourites.gears.filter((gear) => !savedGear.includes(gear)),
      species: favourites.species.filter((species) => !savedSpecies.includes(species))
    };

    for (const port of added.ports) await this.favouritesFlow.addPortToAccount(port);
    for (const gear of added.gears) await this.favouritesFlow.addGearToAccount(gear);
    for (const species of added.species) await this.favouritesFlow.addSpeciesToAccount(species);
    return added;
  }

  async restoreFavourites(added: Favourites, openAccount = true): Promise<void> {
    if (!this.hasFavourites(added)) return;

    if (openAccount) {
      await this.navigationFlow.openAccount();
    }
    await this.favouritesFlow.removePortsFromAccount(added.ports);
    await this.favouritesFlow.removeGearsFromAccount(added.gears);
    await this.favouritesFlow.removeSpeciesListFromAccount(added.species);
  }

  // Removes the given favourites if saved; returns only those it removed so they can be re-added afterwards
  async removeSavedFavourites(favourites: Favourites): Promise<Favourites> {
    if (!this.hasFavourites(favourites)) return noFavourites;

    const { accountPage } = this.pages;
    await this.navigationFlow.openAccount();
    const savedPorts = await accountPage.getPortsUsed();
    const savedGear = await accountPage.getGearOnboardText();
    const savedSpecies = await accountPage.getSpeciesCaught();
    const removed: Favourites = {
      ports: favourites.ports.filter((port) => savedPorts.includes(port)),
      gears: favourites.gears.filter((gear) => savedGear.includes(gear)),
      species: favourites.species.filter((species) => savedSpecies.includes(species))
    };
    await this.restoreFavourites(removed, false);
    return removed;
  }

  // Removes absent favourites the journey saved, then re-adds those that were saved before the test
  async restoreAbsentFavourites(absent: Favourites, removed: Favourites): Promise<void> {
    await this.restoreFavourites(absent);
    if (this.hasFavourites(removed)) {
      await this.ensureFavourites(removed, !this.hasFavourites(absent));
    }
  }

  async startRecord(vesselName: string): Promise<string> {
    return this.navigationFlow.openNewRecord(vesselName);
  }

  async enterSameDayTrip(): Promise<void> {
    const { tripDatePage, departurePortPage } = this.pages;

    await tripDatePage.selectSameDate(true);
    await tripDatePage.clickSaveAndContinue();
    await departurePortPage.expectOnPage();
  }

  async enterMultiDayTrip({ departureDate, returnDate }: TripDates): Promise<void> {
    const { tripDatePage, tripDepartureDatePage, tripReturnDatePage, departurePortPage } = this.pages;

    await tripDatePage.selectSameDate(false);
    await tripDatePage.clickSaveAndContinue();
    await tripDepartureDatePage.expectOnPage();
    await tripDepartureDatePage.enterDateFrom(departureDate);
    await tripDepartureDatePage.clickSaveAndContinue();
    await tripReturnDatePage.expectOnPage();
    await tripReturnDatePage.enterDateFrom(returnDate);
    await tripReturnDatePage.clickSaveAndContinue();
    await departurePortPage.expectOnPage();
  }

  // The port must be a favourite so the radio list is shown; waits for the return-port screen
  async selectDeparturePort(departurePort: string): Promise<void> {
    const { departurePortPage, returnPortPage } = this.pages;

    await departurePortPage.selectPort(departurePort);
    await departurePortPage.clickSaveAndContinue();
    await returnPortPage.expectOnPage();
  }

  // Both ports must be favourites so the radio lists are shown instead of the port search
  async selectPorts(departurePort: string, returnPort: string): Promise<void> {
    const { returnPortPage, gearSelectionPage } = this.pages;

    await this.selectDeparturePort(departurePort);
    await returnPortPage.selectPort(returnPort);
    await returnPortPage.clickSaveAndContinue();
    await gearSelectionPage.expectOnPage();
  }

  async selectGears(gears: GearData[]): Promise<void> {
    const { gearSelectionPage, statisticalAreaPage } = this.pages;

    // The probe reads map labels from the canvas, so it must be installed before the map page loads
    if (!this.canvasProbeInstalled) {
      await statisticalAreaPage.installCanvasProbe();
      this.canvasProbeInstalled = true;
    }
    for (const gear of gears) {
      await gearSelectionPage.gearCheckbox(gear.name).check();
    }
    await gearSelectionPage.clickSaveAndContinue();
    await expect(statisticalAreaPage.pageHeadingForGear(), 'Page heading for gear to be visible').toBeVisible();
  }

  async selectAreaForCurrentGear(areaCode: string): Promise<void> {
    const { statisticalAreaPage, statisticalAreaOtherPage, speciesSelectionPage } = this.pages;

    await statisticalAreaPage.clickOther();
    await statisticalAreaOtherPage.searchAndSelectAlternativeArea(areaCode);
    await statisticalAreaOtherPage.clickSaveAndContinue();
    await speciesSelectionPage.expectOnPage();
  }

  // Clicks a sub-rectangle near the middle of the map and returns its code
  async selectAreaFromMapForCurrentGear(): Promise<string> {
    const { statisticalAreaPage, speciesSelectionPage } = this.pages;

    const areaCode = await statisticalAreaPage.selectMiddleMapArea();
    await speciesSelectionPage.expectOnPage();
    return areaCode;
  }

  async enterSpeciesForCurrentGear(species: SpeciesCatch[]): Promise<void> {
    const { speciesSelectionPage } = this.pages;

    for (const caught of species) {
      await speciesSelectionPage.speciesCheckbox(caught.name).check();
      await speciesSelectionPage.enterSpeciesWeights(caught.code, caught.weight);
    }
    await speciesSelectionPage.clickSaveAndContinue();
  }

  // Gears are visited one at a time; the area heading names the gear being recorded
  async enterCatchDetailsForEachGear(gearCatches: GearCatch[]): Promise<void> {
    const { catchNotLandedPage } = this.pages;

    for (let visited = 0; visited < gearCatches.length; visited++) {
      const gearCatch = await this.currentGearCatch(gearCatches);
      if (gearCatch.areaCode) {
        await this.selectAreaForCurrentGear(gearCatch.areaCode);
      } else {
        await this.selectAreaFromMapForCurrentGear();
      }
      await this.enterSpeciesForCurrentGear(gearCatch.species);
    }
    await catchNotLandedPage.expectOnPage();
  }

  private async currentGearCatch(gearCatches: GearCatch[]): Promise<GearCatch> {
    const { statisticalAreaPage } = this.pages;

    await expect(statisticalAreaPage.pageHeadingForGear(), 'Page heading for gear to be visible').toBeVisible();
    for (const gearCatch of gearCatches) {
      if (await statisticalAreaPage.pageHeadingForGear(gearCatch.gear.name).isVisible()) return gearCatch;
    }
    throw new Error('The statistical area heading did not name any expected gear');
  }

  async confirmAllCatchLanded(): Promise<void> {
    const { catchNotLandedPage, checkAnswersPage } = this.pages;

    await catchNotLandedPage.selectCatchNotLanded(false);
    await catchNotLandedPage.clickSaveAndContinue();
    await checkAnswersPage.expectOnPage();
  }

  async recordCatchNotLanded({ speciesName, weightKeptOnboard }: NotLandedCatch): Promise<void> {
    const { catchNotLandedPage, speciesNotLandedPage, checkAnswersPage } = this.pages;

    await catchNotLandedPage.selectCatchNotLanded(true);
    await catchNotLandedPage.clickSaveAndContinue();
    await speciesNotLandedPage.expectOnPage();
    await speciesNotLandedPage.selectSpecies(speciesName);
    await speciesNotLandedPage.enterWeightKeptOnboard(weightKeptOnboard);
    await speciesNotLandedPage.clickSaveAndContinue();
    await checkAnswersPage.expectOnPage();
  }

  // Continues from gear selection through to "Check your details"
  async completeCatchToReview(gearCatches: GearCatch[]): Promise<void> {
    await this.selectGears(gearCatches.map(({ gear }) => gear));
    await this.enterCatchDetailsForEachGear(gearCatches);
    await this.confirmAllCatchLanded();
  }

  // Continues from the species question of the only gear through to "Check your details"
  async completeSpeciesToReview(species: SpeciesCatch[]): Promise<void> {
    await this.enterSpeciesForCurrentGear(species);
    await this.confirmAllCatchLanded();
  }

  // A resumed draft shows each answered question again; saving each one leads to "Check your details"
  async continueSavedAnswersToReview(): Promise<void> {
    const { checkAnswersPage, statisticalAreaPage } = this.pages;
    const questionHeading = checkAnswersPage.mainHeading();

    if (!this.canvasProbeInstalled) {
      await statisticalAreaPage.installCanvasProbe();
      this.canvasProbeInstalled = true;
    }

    for (let question = 0; question < maxQuestions; question++) {
      if (await checkAnswersPage.pageHeading().isVisible()) return;
      const currentQuestion = await questionHeading.innerText();
      if (await statisticalAreaPage.pageHeading().isVisible()) {
        await statisticalAreaPage.selectMiddleMapArea();
      } else {
        await checkAnswersPage.clickSaveAndContinue();
      }
      await expect(questionHeading, 'Question heading not to have text').not.toHaveText(currentQuestion);
    }
    await checkAnswersPage.expectOnPage();
  }

  // Answers every question up to "Check your details" without submitting; returns the reference
  async completeRecordToReview(record: CatchRecordData): Promise<string> {
    const reference = await this.startRecord(record.vesselName);
    if (record.tripDates) {
      await this.enterMultiDayTrip(record.tripDates);
    } else {
      await this.enterSameDayTrip();
    }
    await this.selectPorts(record.departurePort, record.returnPort);
    if (record.notLanded) {
      await this.selectGears(record.gearCatches.map(({ gear }) => gear));
      await this.enterCatchDetailsForEachGear(record.gearCatches);
      await this.recordCatchNotLanded(record.notLanded);
    } else {
      await this.completeCatchToReview(record.gearCatches);
    }
    return reference;
  }

  // Deletes drafts created by a test; submitted records and records already removed are left alone
  async deleteDraftsIfPresent(references: string[]): Promise<void> {
    if (references.length === 0) return;

    const { recordsPage, draftRecordPage } = this.pages;
    const draftStatus = this.i18n.t('recordStatuses.draft');

    await this.navigationFlow.openRecords();
    await expect(recordsPage.catchRecordsTable(), 'Catch records table to be visible').toBeVisible();
    for (const reference of references) {
      if ((await recordsPage.recordRow(reference).count()) === 0) continue;
      if ((await recordsPage.recordStatus(reference).innerText()).trim() !== draftStatus) continue;

      await recordsPage.openRecord(reference);
      await expect(draftRecordPage.pageHeading(), 'Page heading to be visible').toBeVisible();
      await draftRecordPage.deleteDraft();
      await recordsPage.expectOnPage();
      await expect(recordsPage.recordRow(reference), 'Record row to have count').toHaveCount(0);
    }
  }

  // Deletes every draft across all pages on the records list, including ones left behind by earlier runs
  async deleteAllDrafts(): Promise<void> {
    const { recordsPage, draftRecordPage } = this.pages;

    if (!(await recordsPage.pageHeading().isVisible())) {
      await this.navigationFlow.openRecords();
    }
    if ((await recordsPage.catchRecordsTable().count()) === 0) return;

    while (true) {
      await expect(recordsPage.catchRecordsTable(), 'Catch records table to be visible').toBeVisible();
      if ((await recordsPage.draftRecordRows().count()) > 0) {
        await recordsPage.openFirstDraftRecord();
        await expect(draftRecordPage.pageHeading(), 'Page heading to be visible').toBeVisible();
        await draftRecordPage.deleteDraft();
        await recordsPage.expectOnPage();
        if ((await recordsPage.catchRecordsTable().count()) === 0) return;
        continue;
      }

      if ((await recordsPage.nextPaginationLink().count()) > 0) {
        await recordsPage.nextPaginationLink().click();
        await recordsPage.expectOnPage();
        continue;
      }

      break;
    }
  }

  /**
   * Delete all draft catch records and clear saved favourites across every vessel via the UI.
   */
  async cleanAccountData(): Promise<void> {
    await this.deleteAllDrafts();
    await this.navigationFlow.openAccount();
    await this.favouritesFlow.removeAllFavourites();
  }

  async deleteCreatedDrafts(extraReferences: string[] = []): Promise<void> {
    const references = [...new Set([...this.navigationFlow.createdRecordReferences, ...extraReferences])];
    await this.deleteDraftsIfPresent(references);
  }
}
