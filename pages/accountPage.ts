import { type Locator } from '@playwright/test';
import { BasePage } from './basePage';

/**
 * View account details and saved selections.
 * Access personal and vessel information and manage favourite species, gear and ports.
 *
 * @author Randhir Patel
 * @since 2026-10-05
 */
export class AccountPage extends BasePage {
  public readonly pageHeading = (): Locator => this.page.getByTestId('app-heading-title');

  public readonly personalDetailsHeading = (): Locator => this.page.getByRole('heading', { name: 'Personal details' });

  public readonly vesselDetailsHeading = (): Locator => this.page.getByRole('heading', { name: 'Vessel details' });

  // Language-neutral: every summary row label on the page, whatever the language
  public readonly summaryKeys = (): Locator => this.page.locator('.govuk-summary-list__key');

  public readonly vesselNameHeading = (vesselName: string): Locator =>
    this.page.getByRole('heading', {
      level: 3,
      name: new RegExp(`^${vesselName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\(`)
    });

  public readonly summaryRow = (key: string): Locator =>
    this.page
      .locator('.govuk-summary-list__row')
      .filter({
        has: this.page.locator('.govuk-summary-list__key', {
          hasText: new RegExp(`^\\s*${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`)
        })
      })
      .first();

  public readonly summaryValue = (key: string): Locator => this.summaryRow(key).locator('.govuk-summary-list__value');

  public readonly gearOnboardValue = (): Locator => this.summaryValue('Gear onboard');

  public readonly addGearLink = (): Locator => this.summaryRow('Gear onboard').getByRole('link', { name: 'Add gear' });

  public readonly removeGearLink = (): Locator =>
    this.summaryRow('Gear onboard').getByRole('link', { name: 'Remove gear' });

  public readonly speciesCaughtValue = (): Locator => this.summaryValue('Species caught');

  public readonly addSpeciesLink = (): Locator =>
    this.summaryRow('Species caught').getByRole('link', { name: 'Add species' });

  public readonly removeSpeciesLink = (): Locator =>
    this.summaryRow('Species caught').getByRole('link', { name: 'Remove species' });

  public readonly portsUsedValue = (): Locator => this.summaryValue('Ports used');

  public readonly addPortLink = (): Locator => this.summaryRow('Ports used').getByRole('link', { name: 'Add port' });

  public readonly removePortLink = (): Locator =>
    this.summaryRow('Ports used').getByRole('link', { name: 'Remove port' });

  public readonly viewAllCatchRecordsButton = (): Locator =>
    this.page.getByRole('button', { name: 'View all catch records' });

  async getPortsUsed(): Promise<string[]> {
    return this.listValues(this.portsUsedValue());
  }

  async getSpeciesCaught(): Promise<string[]> {
    return this.listValues(this.speciesCaughtValue());
  }

  // Every line in the account's summary values, e.g. each saved port, gear or species. Language-neutral: it does not
  // use the translated summary keys, so a test can check for an exact item in English or Welsh
  async getSummaryValueItems(): Promise<string[]> {
    const values = await this.page.locator('.govuk-summary-list__value').all();
    return (await Promise.all(values.map((value) => this.listValues(value)))).flat();
  }

  private async listValues(value: Locator): Promise<string[]> {
    return (await value.innerText())
      .split('\n')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  async getGearOnboardText(): Promise<string> {
    const text = await this.gearOnboardValue().textContent();
    return text ? text.trim() : '';
  }

  async clickRemoveGear() {
    await this.removeGearLink().click();
  }

  async clickAddGear() {
    await this.addGearLink().click();
  }
}
