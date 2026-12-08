import { type Locator } from '@playwright/test';
import { BasePage } from '../shared/basePage';

/**
 * Record species that will not be landed straight away.
 * Select the species kept onboard or in keep pots and enter the weight kept back.
 *
 * @author Randhir Patel
 * @since 2026-11-17
 */
export class SpeciesNotLandedPage extends BasePage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', { name: this.t('speciesNotLanded.heading') });

  public readonly speciesCheckbox = (speciesName: string): Locator =>
    this.page.getByRole('checkbox', { name: speciesName, exact: true });

  private readonly speciesSection = (speciesCode: string): Locator =>
    this.page.locator(
      `.govuk-checkboxes__item:has(label:has-text("(${speciesCode})")) + .govuk-checkboxes__conditional`
    );

  // Revealed when a species is selected; single-species scenarios use the first visible weight field
  public readonly weightKeptOnboardInput = (): Locator =>
    this.page.getByRole('textbox', { name: this.t('speciesNotLanded.weightKeptOnboardLabel') });

  public readonly weightKeptOnboardInputFor = (speciesCode: string): Locator =>
    this.speciesSection(speciesCode).locator('input[type="text"]');

  async selectSpecies(speciesName: string) {
    await this.speciesCheckbox(speciesName).check();
  }

  async enterWeightKeptOnboard(weight: string) {
    await this.weightKeptOnboardInput().fill(weight);
  }

  async enterWeightKeptOnboardFor(speciesCode: string, weight: string) {
    await this.weightKeptOnboardInputFor(speciesCode).fill(weight);
  }
}
