import { type Locator } from '@playwright/test';
import { BasePage, escapeRegExp } from '../shared/basePage';

/**
 * Select species and enter catch weights.
 * Manage species selections, weight details and validation for a catch record.
 *
 * @author Randhir Patel
 * @since 2026-09-30
 */
export class SpeciesSelectionPage extends BasePage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', {
      name: new RegExp(
        `(${escapeRegExp(this.t('species.selectionHeadingAlt1'))}|${escapeRegExp(this.t('species.selectionHeadingAlt2'))})( ${escapeRegExp(this.t('species.selectionWith'))} .+)?\\?`
      )
    });

  public readonly pageHeadingForGear = (gearName: string): Locator =>
    this.page.getByRole('heading', { name: this.t('species.selectionHeadingForGear', { gearName }) });

  public readonly speciesCheckbox = (speciesName: string): Locator => this.page.getByLabel(speciesName);

  public readonly conversionFactorLink = (): Locator =>
    this.mainContent().getByRole('link', { name: /conversion factor/i });

  // Field IDs use a species GUID, so scope to the conditional block revealed by the species checkbox
  private readonly speciesSection = (speciesCode: string): Locator => this.checkboxConditionalByCode(speciesCode);

  public readonly weightAboveMinimumInput = (speciesCode: string): Locator =>
    this.speciesSection(speciesCode).locator('input[id^="weightAboveMinimum-"]');

  public readonly weightBelowMinimumInput = (speciesCode: string): Locator =>
    this.speciesSection(speciesCode).locator('input[id^="weightBelowMinimum-"]');

  public readonly weightBelowMinimumGroup = (speciesCode: string): Locator =>
    this.speciesSection(speciesCode).locator('div[id^="weightBelowMinimum-"][id$="-group"]');

  public readonly weightDiscardedInput = (speciesCode: string): Locator =>
    this.speciesSection(speciesCode).locator('input[id^="weightDiscarded-"]');

  public readonly weightDiscardedGroup = (speciesCode: string): Locator =>
    this.speciesSection(speciesCode).locator('div[id^="weightDiscarded-"][id$="-group"]');

  public readonly addWeightBelowMinimumLink = (speciesCode: string): Locator =>
    this.speciesSection(speciesCode).locator('[data-target^="weightBelowMinimum-"]');

  public readonly addWeightDiscardedLink = (speciesCode: string): Locator =>
    this.speciesSection(speciesCode).locator('[data-target^="weightDiscarded-"]');

  public readonly weightAboveMinimumError = (speciesCode: string): Locator =>
    this.speciesSection(speciesCode).locator('.govuk-error-message[id^="weightAboveMinimum-"]');

  public readonly weightBelowMinimumError = (speciesCode: string): Locator =>
    this.speciesSection(speciesCode).locator('.govuk-error-message[id^="weightBelowMinimum-"]');

  public readonly weightDiscardedError = (speciesCode: string): Locator =>
    this.speciesSection(speciesCode).locator('.govuk-error-message[id^="weightDiscarded-"]');

  public readonly addSpeciesLink = (): Locator => this.page.getByRole('link', { name: this.t('species.addSpecies') });

  public readonly removeSpeciesLink = (): Locator =>
    this.page.getByRole('link', { name: this.t('species.removeSpecies') });

  async selectSpecies(speciesName: string) {
    await this.speciesCheckbox(speciesName).check();
  }

  async uncheckAllSpecies(): Promise<void> {
    for (const checkbox of await this.page.getByRole('checkbox', { checked: true }).all()) {
      await checkbox.uncheck();
    }
  }

  async enterSpeciesWeights(speciesCode: string, aboveMin: string, belowMin?: string, discarded?: string) {
    await this.weightAboveMinimumInput(speciesCode).fill(aboveMin);

    if (belowMin !== undefined) {
      await this.addWeightBelowMinimumLink(speciesCode).click();
      await this.weightBelowMinimumInput(speciesCode).fill(belowMin);
    }

    if (discarded !== undefined) {
      await this.addWeightDiscardedLink(speciesCode).click();
      await this.weightDiscardedInput(speciesCode).fill(discarded);
    }
  }

  async enterSpeciesWeightsByName(speciesName: string, aboveMin: string, belowMin?: string, discarded?: string) {
    const speciesCode = speciesName.match(/\((\w+)\)$/)?.[1];
    if (!speciesCode) throw new Error(`Expected a species code in "${speciesName}"`);
    await this.enterSpeciesWeights(speciesCode, aboveMin, belowMin, discarded);
  }

  // Unsaved selections are lost when leaving the page, so persist them before removing species
  async clickAddSpecies() {
    await this.addSpeciesLink().click();
  }

  async clickRemoveSpecies() {
    await this.removeSpeciesLink().click();
  }
}
