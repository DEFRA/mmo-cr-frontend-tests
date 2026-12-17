import { type Locator } from '@playwright/test';
import { vessels } from '../../test-data/testData';
import { BasePage, escapeRegExp } from '../shared/basePage';

/**
 * View account details and saved selections.
 * Access personal and vessel information and manage favourite species, gear and ports.
 *
 * @author Randhir Patel
 * @since 2026-10-05
 */
export class AccountPage extends BasePage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', { name: this.t('account.heading'), exact: true });

  public readonly personalDetailsHeading = (): Locator =>
    this.page.getByRole('heading', { name: this.t('account.personalDetailsHeading') });

  public readonly personalSummary = (): Locator =>
    this.personalDetailsHeading().locator('xpath=following-sibling::dl[1]');

  public readonly personalSummaryRow = (key: string): Locator =>
    this.summaryRowIn(this.personalSummary(), new RegExp(`^\\s*${escapeRegExp(key)}\\s*$`)).first();

  public readonly personalSummaryValue = (key: string): Locator =>
    this.summaryValueIn(this.personalSummary(), new RegExp(`^\\s*${escapeRegExp(key)}\\s*$`)).first();

  public readonly vesselDetailsHeading = (): Locator =>
    this.page.getByRole('heading', { name: this.t('account.vesselDetailsHeading') });

  public readonly vesselNameHeading = (vesselName: string): Locator =>
    this.page.getByRole('heading', {
      level: 3,
      name: new RegExp(`^${escapeRegExp(vesselName)}\\s*\\(`)
    });

  // Each linked vessel is a level-3 heading in the form "NAME (PLN)"
  public readonly vesselHeadings = (): Locator =>
    this.page.getByRole('heading', { level: 3, name: /^.+\s\([^)]+\)\s*$/ });

  async getVesselNames(): Promise<string[]> {
    return (await this.vesselHeadings().allInnerTexts()).map((heading) => heading.replace(/\s*\([^)]+\)\s*$/, ''));
  }

  /** Summary list under a vessel heading; defaults to the configured test vessel. */
  public readonly vesselSummary = (vesselName: string = vessels.testVessel): Locator =>
    this.vesselNameHeading(vesselName).locator('xpath=following-sibling::dl[1]');

  public readonly summaryRow = (key: string, vesselName: string = vessels.testVessel): Locator =>
    this.summaryRowIn(this.vesselSummary(vesselName), new RegExp(`^\\s*${escapeRegExp(key)}\\s*$`)).first();

  public readonly summaryValue = (key: string, vesselName: string = vessels.testVessel): Locator =>
    this.summaryValueIn(this.vesselSummary(vesselName), new RegExp(`^\\s*${escapeRegExp(key)}\\s*$`)).first();

  public readonly gearOnboardValue = (vesselName: string = vessels.testVessel): Locator =>
    this.summaryValue(this.t('account.gearOnboard'), vesselName);

  public readonly addGearLink = (vesselName: string = vessels.testVessel): Locator =>
    this.summaryRow(this.t('account.gearOnboard'), vesselName).getByRole('link', { name: this.t('account.addGear') });

  public readonly removeGearLink = (vesselName: string = vessels.testVessel): Locator =>
    this.summaryRow(this.t('account.gearOnboard'), vesselName).getByRole('link', {
      name: this.t('account.removeGear')
    });

  public readonly speciesCaughtValue = (vesselName: string = vessels.testVessel): Locator =>
    this.summaryValue(this.t('account.speciesCaught'), vesselName);

  public readonly addSpeciesLink = (vesselName: string = vessels.testVessel): Locator =>
    this.summaryRow(this.t('account.speciesCaught'), vesselName).getByRole('link', {
      name: this.t('account.addSpecies')
    });

  public readonly removeSpeciesLink = (vesselName: string = vessels.testVessel): Locator =>
    this.summaryRow(this.t('account.speciesCaught'), vesselName).getByRole('link', {
      name: this.t('account.removeSpecies')
    });

  public readonly portsUsedValue = (vesselName: string = vessels.testVessel): Locator =>
    this.summaryValue(this.t('account.portsUsed'), vesselName);

  public readonly addPortLink = (vesselName: string = vessels.testVessel): Locator =>
    this.summaryRow(this.t('account.portsUsed'), vesselName).getByRole('link', { name: this.t('account.addPort') });

  public readonly removePortLink = (vesselName: string = vessels.testVessel): Locator =>
    this.summaryRow(this.t('account.portsUsed'), vesselName).getByRole('link', { name: this.t('account.removePort') });

  public readonly viewAllCatchRecordsButton = (): Locator =>
    this.page.getByRole('button', { name: this.t('account.viewAllCatchRecords') });

  async getPortsUsed(vesselName: string = vessels.testVessel): Promise<string[]> {
    return this.listValues(this.portsUsedValue(vesselName));
  }

  async getSpeciesCaught(vesselName: string = vessels.testVessel): Promise<string[]> {
    return this.listValues(this.speciesCaughtValue(vesselName));
  }

  private async listValues(value: Locator): Promise<string[]> {
    return (await value.innerText())
      .split('\n')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  async getGearOnboardText(vesselName: string = vessels.testVessel): Promise<string> {
    return this.textOf(this.gearOnboardValue(vesselName));
  }

  /** Saved gear names only, excluding category and measurement hints inside nested spans. */
  async getGearsOnboard(vesselName: string = vessels.testVessel): Promise<string[]> {
    return this.gearOnboardValue(vesselName).evaluate((element) =>
      Array.from(element.childNodes)
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent?.trim() ?? '')
        .filter(Boolean)
    );
  }

  async clickRemoveGear(vesselName: string = vessels.testVessel) {
    await this.removeGearLink(vesselName).click();
  }

  async clickAddGear(vesselName: string = vessels.testVessel) {
    await this.addGearLink(vesselName).click();
  }
}
