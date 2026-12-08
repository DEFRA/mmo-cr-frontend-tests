/**
 * Reusable journeys for adding and removing favourite ports, gear and species on the account page.
 *
 * @author Randhir Patel
 * @since 2026-10-28
 */
import { expect, type Locator } from '@playwright/test';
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

  private async addFavouriteIfAbsent(
    itemName: string,
    getSaved: () => Promise<string[]>,
    addAction: () => Promise<void>,
    savedValue: Locator,
    label: string
  ): Promise<void> {
    if ((await getSaved()).includes(itemName)) return;

    await addAction();
    await this.pages.accountPage.expectOnPage();
    await expect(savedValue, `${label} includes ${itemName}`).toContainText(itemName);
  }

  private async removeFavouritesIfPresent(
    itemNames: string[],
    getSaved: () => Promise<string[]>,
    removeAction: (present: string[]) => Promise<void>,
    savedValue: Locator,
    label: string
  ): Promise<void> {
    if (itemNames.length === 0) return;

    const savedItems = await getSaved();
    const present = itemNames.filter((name) => savedItems.includes(name));
    if (present.length === 0) return;

    await removeAction(present);
    await this.pages.accountPage.expectOnPage();
    for (const itemName of present) {
      await expect(savedValue, `${label} no longer includes ${itemName}`).not.toContainText(itemName);
    }
  }

  async addSpeciesToAccount(speciesName: string): Promise<void> {
    const { accountPage, addSpeciesPage } = this.pages;

    await this.addFavouriteIfAbsent(
      speciesName,
      () => accountPage.getSpeciesCaught(),
      async () => {
        await accountPage.addSpeciesLink().click();
        await addSpeciesPage.expectOnPage();
        await addSpeciesPage.searchAndSelectSpecies(speciesName);
        await addSpeciesPage.clickSaveAndContinue();
      },
      accountPage.speciesCaughtValue(),
      'Species caught'
    );
  }

  async ensureSpeciesAdded(speciesName: string): Promise<void> {
    await this.addSpeciesToAccount(speciesName);
  }

  async removeSpeciesFromAccount(speciesName: string): Promise<void> {
    await this.removeSpeciesListFromAccount([speciesName]);
  }

  async removeSpeciesListFromAccount(speciesNames: string[]): Promise<void> {
    const { accountPage, removeSpeciesPage } = this.pages;

    await this.removeFavouritesIfPresent(
      speciesNames,
      () => accountPage.getSpeciesCaught(),
      async (present) => {
        await accountPage.removeSpeciesLink().click();
        await removeSpeciesPage.expectOnPage();
        await removeSpeciesPage.selectSpeciesToRemove(...present);
        await removeSpeciesPage.clickContinue();
      },
      accountPage.speciesCaughtValue(),
      'Species caught'
    );
  }

  async addGearToAccount(gearName: string): Promise<void> {
    const { accountPage } = this.pages;

    await this.addFavouriteIfAbsent(
      gearName,
      () => accountPage.getGearsOnboard(),
      async () => {
        await accountPage.clickAddGear();
        await this.gearFlow.saveGearFromAddPage(gearName);
      },
      accountPage.gearOnboardValue(),
      'Gear onboard'
    );
  }

  async ensureGearAdded(gearName: string): Promise<void> {
    await this.addGearToAccount(gearName);
  }

  async removeGearFromAccount(gearName: string): Promise<void> {
    await this.removeGearsFromAccount([gearName]);
  }

  async removeGearsFromAccount(gearNames: string[]): Promise<void> {
    const { accountPage, removeGearPage } = this.pages;

    await this.removeFavouritesIfPresent(
      gearNames,
      () => accountPage.getGearsOnboard(),
      async (present) => {
        await accountPage.clickRemoveGear();
        await removeGearPage.expectOnPage();
        await removeGearPage.selectGearToRemove(...present);
        await removeGearPage.clickContinue();
      },
      accountPage.gearOnboardValue(),
      'Gear onboard'
    );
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

    await this.addFavouriteIfAbsent(
      portName,
      () => accountPage.getPortsUsed(),
      async () => {
        await accountPage.addPortLink().click();
        await expect(addPortPage.favouritesHeading(), 'Add port heading to be visible').toBeVisible();
        await addPortPage.searchAndSelectPort(portName);
        await addPortPage.clickSaveAndContinue();
      },
      accountPage.portsUsedValue(),
      'Ports used'
    );
  }

  async ensurePortAdded(portName: string): Promise<void> {
    await this.addPortToAccount(portName);
  }

  async removePortFromAccount(portName: string): Promise<void> {
    await this.removePortsFromAccount([portName]);
  }

  async removePortsFromAccount(portNames: string[]): Promise<void> {
    const { accountPage, removePortPage } = this.pages;

    await this.removeFavouritesIfPresent(
      portNames,
      () => accountPage.getPortsUsed(),
      async (present) => {
        await accountPage.removePortLink().click();
        await removePortPage.expectOnPage();
        await removePortPage.removePorts(...present);
      },
      accountPage.portsUsedValue(),
      'Ports used'
    );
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
