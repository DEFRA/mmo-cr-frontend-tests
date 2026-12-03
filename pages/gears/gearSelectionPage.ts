import { type Locator } from '@playwright/test';
import { BasePage } from '../shared/basePage';

/**
 * Select gear for a catch record.
 * Enter gear-specific details and access options to add or remove saved gear.
 *
 * @author Randhir Patel
 * @since 2026-09-30
 */
export class GearSelectionPage extends BasePage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', { name: this.t('gears.selectionHeading') });

  public readonly gearCheckbox = (gearName: string): Locator =>
    this.page.getByRole('checkbox', { name: gearName, exact: true });

  public readonly gearConditionalInputs = (gearName: string): Locator =>
    this.page
      .locator('.govuk-checkboxes__item')
      .filter({ has: this.gearCheckbox(gearName) })
      .locator('+ .govuk-checkboxes__conditional input');

  public readonly gearInputs = {
    bottomOtterTrawl: {
      numberOfTrawlNets: (): Locator => this.page.locator('#bottom-otter-trawl-numberOfTrawlNets'),
      meshSize: (): Locator => this.page.locator('#bottom-otter-trawl-meshSize')
    },
    dredge: {
      numberOfDredges: (): Locator => this.page.locator('#dredge-numberOfDredges'),
      numberOfTimesShot: (): Locator => this.page.locator('#dredge-numberOfTimesShot')
    },
    handlines: {
      rodsAndLines: (): Locator => this.page.locator('#handlines-pole-lines-rodsAndLines')
    },
    seineNets: {
      meshSize: (): Locator => this.page.locator('#seine-nets-meshSize')
    },
    traps: {
      hauled: (): Locator => this.page.locator('#traps-totalHauled'),
      inWater: (): Locator => this.page.locator('#traps-totalInWater')
    }
  };

  public readonly addGearLink = (): Locator => this.page.getByRole('link', { name: this.t('gears.addGear') });

  public readonly removeGearLink = (): Locator => this.page.getByRole('link', { name: this.t('gears.removeGear') });

  async selectGear(gearName: string, defaultMeasurement = '1') {
    await this.gearCheckbox(gearName).check();
    for (const input of await this.gearConditionalInputs(gearName).all()) {
      if ((await input.inputValue()).trim() === '') {
        await input.fill(defaultMeasurement);
      }
    }
  }

  async enterBottomOtterTrawlDetails(nets: string, mesh: string) {
    await this.gearInputs.bottomOtterTrawl.numberOfTrawlNets().fill(nets);
    await this.gearInputs.bottomOtterTrawl.meshSize().fill(mesh);
  }

  async enterDredgeDetails(dredges: string, timesShot: string) {
    await this.gearInputs.dredge.numberOfDredges().fill(dredges);
    await this.gearInputs.dredge.numberOfTimesShot().fill(timesShot);
  }

  async enterHandlinesDetails(rods: string) {
    await this.gearInputs.handlines.rodsAndLines().fill(rods);
  }

  async enterSeineNetsDetails(mesh: string) {
    await this.gearInputs.seineNets.meshSize().fill(mesh);
  }

  async enterTrapsDetails(hauled: string, inWater: string) {
    await this.gearInputs.traps.hauled().fill(hauled);
    await this.gearInputs.traps.inWater().fill(inWater);
  }
}
