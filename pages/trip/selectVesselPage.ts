import { type Locator } from '@playwright/test';
import { BasePage } from '../shared/basePage';

/**
 * Select the vessel used for a catch record.
 *
 * @author Randhir Patel
 * @since 2026-09-30
 */
export class SelectVesselPage extends BasePage {
  public readonly pageHeading = (): Locator => this.page.getByRole('heading', { name: this.t('selectVessel.heading') });

  public readonly vesselRadio = (vesselName: string): Locator =>
    this.page.getByRole('radio', { name: vesselName, exact: true });

  public readonly vesselRadios = (): Locator => this.page.getByRole('radio');
  public readonly vesselLabels = (): Locator => this.page.locator('.govuk-radios__label');

  async getVesselNames(): Promise<string[]> {
    return (await this.vesselLabels().allInnerTexts()).map((name) => name.trim());
  }

  async selectVessel(vesselName: string) {
    await this.vesselRadio(vesselName).check();
  }
}
