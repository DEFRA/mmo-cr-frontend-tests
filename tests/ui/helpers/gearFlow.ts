/**
 * Reusable journeys for adding, selecting and removing fishing gear.
 *
 * @author Randhir Patel
 * @since 2026-10-28
 */
import { expect } from '@playwright/test';
import { type AccountPage } from '../../../pages/account/accountPage';
import { type AddGearPage } from '../../../pages/gears/addGearPage';
import { type RemoveGearPage } from '../../../pages/gears/removeGearPage';
import { gears } from '../../../test-data/testData';

export class GearFlow {
  constructor(
    private readonly pages: { addGearPage: AddGearPage; accountPage: AccountPage; removeGearPage: RemoveGearPage }
  ) {}

  async findGear(searchTerm: string, matches: (name: string) => boolean): Promise<string> {
    const { addGearPage } = this.pages;

    const gearName = (await addGearPage.searchGearOptions(searchTerm)).find(matches);
    if (!gearName) throw new Error(`No gear option matched search term "${searchTerm}"`);
    return gearName;
  }

  async selectGear(searchTerm: string, matches: (name: string) => boolean): Promise<string> {
    const { addGearPage } = this.pages;

    const gearName = await this.findGear(searchTerm, matches);
    await addGearPage.searchAndSelectGear(gearName);
    return gearName;
  }

  async selectGearWithMeasurements(searchTerm: string, matches: (name: string) => boolean): Promise<string> {
    const { addGearPage } = this.pages;

    const gearName = await this.selectGear(searchTerm, matches);
    await addGearPage.clickSaveAndContinue();
    await expect(addGearPage.measurementsHeading(), 'Measurements heading to be visible').toBeVisible();
    return gearName;
  }

  async saveGearWithMeasurements(searchTerm: string, matches: (name: string) => boolean): Promise<string> {
    const { addGearPage, accountPage } = this.pages;

    const gearName = await this.selectGearWithMeasurements(searchTerm, matches);
    for (const input of await addGearPage.measurementInputs().all()) {
      await input.fill(gears.measurements.valid);
    }
    await addGearPage.clickSaveAndContinue();
    await accountPage.expectOnPage();
    return gearName;
  }

  async saveGearWithDimension(gearDimension: string): Promise<void> {
    const { addGearPage, accountPage } = this.pages;

    await addGearPage.searchAndSelectGear(gears.setLonglines.name);
    await addGearPage.clickSaveAndContinue();
    await expect(
      addGearPage.measurementsHeading(gears.setLonglines.name.toLowerCase()),
      'Measurements heading to be visible'
    ).toBeVisible();
    for (const input of await addGearPage.measurementInputs().all()) {
      await input.fill(gears.measurements.valid);
    }
    await addGearPage.gearDimensionInput().fill(gearDimension);
    await addGearPage.clickSaveAndContinue();
    await accountPage.expectOnPage();
  }

  async saveGearFromAddPage(gearName: string): Promise<void> {
    const { addGearPage, accountPage } = this.pages;

    await addGearPage.searchAndSelectGear(gearName);
    await addGearPage.clickSaveAndContinue();
    await expect(
      addGearPage.measurementsHeading().or(accountPage.pageHeading()),
      'Measurements or Account heading to be visible'
    ).toBeVisible();

    if (await addGearPage.measurementsHeading().isVisible()) {
      for (const input of await addGearPage.measurementInputs().all()) {
        await input.fill('1');
      }
      await addGearPage.clickSaveAndContinue();
    }
  }

  async removeSavedGears(gearNames: string[]): Promise<void> {
    const { accountPage, removeGearPage } = this.pages;

    await accountPage.header.accountLink().click();
    await accountPage.expectOnPage();
    const savedGears = await accountPage.getGearsOnboard();
    const present = gearNames.filter((name) => savedGears.includes(name));
    if (present.length === 0) return;

    await accountPage.clickRemoveGear();
    await removeGearPage.selectGearToRemove(...present);
    await removeGearPage.clickContinue();
    await accountPage.expectOnPage();
  }
}
