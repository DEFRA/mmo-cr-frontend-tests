/**
 * Reusable journeys for adding and removing favourite ports, gear and species on the account page.
 *
 * @author Randhir Patel
 * @since 2026-10-28
 */
import { expect } from '@playwright/test';
import { type AccountPage } from '../../../pages/account/accountPage';
import { type AddPortPage } from '../../../pages/ports/addPortPage';
import { type AddSpeciesPage } from '../../../pages/species/addSpeciesPage';
import { type RemoveGearPage } from '../../../pages/gears/removeGearPage';
import { type RemovePortPage } from '../../../pages/ports/removePortPage';
import { type RemoveSpeciesPage } from '../../../pages/species/removeSpeciesPage';
import { type RemoveSelectionPage } from '../../../pages/shared/basePage';
import { type GearFlow } from './gearFlow';

export class FavouritesFlow {
  constructor(
    private readonly pages: {
      accountPage: AccountPage;
      addSpeciesPage: AddSpeciesPage;
      removeSpeciesPage: RemoveSpeciesPage;
      removeGearPage: RemoveGearPage;
      addPortPage: AddPortPage;
      removePortPage: RemovePortPage;
    },
    private readonly gearFlow: GearFlow
  ) {}

  async addSpeciesToAccount(speciesName: string): Promise<void> {
    const { accountPage, addSpeciesPage } = this.pages;

    await accountPage.addSpeciesLink().click();
    await addSpeciesPage.expectOnPage();
    await addSpeciesPage.searchAndSelectSpecies(speciesName);
    await addSpeciesPage.clickSaveAndContinue();
    await accountPage.expectOnPage();
    await expect(accountPage.speciesCaughtValue(), `Species caught includes ${speciesName}`).toContainText(speciesName);
  }

  async ensureSpeciesAdded(speciesName: string): Promise<void> {
    const { accountPage } = this.pages;

    const savedSpecies = await accountPage.getSpeciesCaught();
    if (!savedSpecies.includes(speciesName)) {
      await this.addSpeciesToAccount(speciesName);
    }
  }

  async removeSpeciesFromAccount(speciesName: string): Promise<void> {
    await this.removeSpeciesListFromAccount([speciesName]);
  }

  async removeSpeciesListFromAccount(speciesNames: string[]): Promise<void> {
    const { accountPage, removeSpeciesPage } = this.pages;
    if (speciesNames.length === 0) return;

    const savedSpecies = await accountPage.getSpeciesCaught();
    const present = speciesNames.filter((name) => savedSpecies.includes(name));
    if (present.length === 0) return;

    await accountPage.removeSpeciesLink().click();
    await removeSpeciesPage.expectOnPage();
    await removeSpeciesPage.selectSpeciesToRemove(...present);
    await removeSpeciesPage.clickContinue();
    await accountPage.expectOnPage();
    for (const speciesName of present) {
      await expect(
        accountPage.speciesCaughtValue(),
        `Species caught no longer includes ${speciesName}`
      ).not.toContainText(speciesName);
    }
  }

  async addGearToAccount(gearName: string): Promise<void> {
    const { accountPage } = this.pages;

    await accountPage.clickAddGear();
    await this.gearFlow.saveGearFromAddPage(gearName);
    await accountPage.expectOnPage();
    await expect(accountPage.gearOnboardValue(), `Gear onboard includes ${gearName}`).toContainText(gearName);
  }

  async ensureGearAdded(gearName: string): Promise<void> {
    const { accountPage } = this.pages;

    if (!(await accountPage.getGearOnboardText()).includes(gearName)) {
      await this.addGearToAccount(gearName);
    }
  }

  async removeGearFromAccount(gearName: string): Promise<void> {
    await this.removeGearsFromAccount([gearName]);
  }

  async removeGearsFromAccount(gearNames: string[]): Promise<void> {
    const { accountPage, removeGearPage } = this.pages;
    if (gearNames.length === 0) return;

    const savedGear = await accountPage.getGearOnboardText();
    const present = gearNames.filter((name) => savedGear.includes(name));
    if (present.length === 0) return;

    await accountPage.clickRemoveGear();
    await removeGearPage.expectOnPage();
    await removeGearPage.selectGearToRemove(...present);
    await removeGearPage.clickContinue();
    await accountPage.expectOnPage();
    for (const gearName of present) {
      await expect(accountPage.gearOnboardValue(), `Gear onboard no longer includes ${gearName}`).not.toContainText(
        gearName
      );
    }
  }

  async setupFavouriteGears(gears: string[]): Promise<void> {
    for (const gear of gears) {
      await this.ensureGearAdded(gear);
    }
  }

  async removeGears(...gears: string[]): Promise<void> {
    const { accountPage, removeGearPage } = this.pages;

    await accountPage.clickRemoveGear();
    await removeGearPage.selectGearToRemove(...gears);
    await removeGearPage.clickContinue();
  }

  async addPortToAccount(portName: string): Promise<void> {
    const { accountPage, addPortPage } = this.pages;

    await accountPage.addPortLink().click();
    await expect(addPortPage.favouritesHeading(), 'Add port heading to be visible').toBeVisible();
    await addPortPage.searchAndSelectPort(portName);
    await addPortPage.clickSaveAndContinue();
    await accountPage.expectOnPage();
    await expect(accountPage.portsUsedValue(), `Ports used includes ${portName}`).toContainText(portName);
  }

  async ensurePortAdded(portName: string): Promise<void> {
    const { accountPage } = this.pages;

    const savedPorts = await accountPage.getPortsUsed();
    if (!savedPorts.includes(portName)) {
      await this.addPortToAccount(portName);
    }
  }

  async removePortFromAccount(portName: string): Promise<void> {
    await this.removePortsFromAccount([portName]);
  }

  async removePortsFromAccount(portNames: string[]): Promise<void> {
    const { accountPage, removePortPage } = this.pages;
    if (portNames.length === 0) return;

    const savedPorts = await accountPage.getPortsUsed();
    const present = portNames.filter((name) => savedPorts.includes(name));
    if (present.length === 0) return;

    await accountPage.removePortLink().click();
    await removePortPage.expectOnPage();
    await removePortPage.removePorts(...present);
    await accountPage.expectOnPage();
    for (const portName of present) {
      await expect(accountPage.portsUsedValue(), `Ports used no longer includes ${portName}`).not.toContainText(
        portName
      );
    }
  }

  private async removeAllItemsOfKind(
    kind: 'port' | 'gear' | 'species',
    removePage: RemoveSelectionPage
  ): Promise<void> {
    const { accountPage } = this.pages;
    const links = accountPage.removeLinks(kind);

    for (let index = 0; ;) {
      const count = await links.count();
      if (index >= count) break;

      await links.nth(index).click();
      await removePage.expectOnPage();
      const itemCount = await removePage.checkAllItems();
      if (itemCount === 0) {
        await removePage.common.backLink().click();
      } else {
        await removePage.clickContinue();
      }
      await accountPage.expectOnPage();

      // If removing all items hides this Remove link, remaining links shift left
      const remainingCount = await links.count();
      if (remainingCount >= count) {
        index++;
      }
    }
  }

  /**
   * Remove all saved ports, gear and species across every vessel on the account page.
   */
  async removeAllFavourites(): Promise<void> {
    const { removePortPage, removeGearPage, removeSpeciesPage } = this.pages;

    await this.removeAllItemsOfKind('port', removePortPage);
    await this.removeAllItemsOfKind('gear', removeGearPage);
    await this.removeAllItemsOfKind('species', removeSpeciesPage);
  }
}
