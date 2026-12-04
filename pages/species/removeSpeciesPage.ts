import { type Locator } from '@playwright/test';
import { escapeRegExp, RemoveSelectionPage } from '../shared/basePage';

/**
 * Remove saved favourite species.
 * Select saved species for removal and handle validation messages.
 *
 * @author Randhir Patel
 * @since 2026-10-05
 */
export class RemoveSpeciesPage extends RemoveSelectionPage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', { name: new RegExp(escapeRegExp(this.t('species.removeHeadingPrefix'))) });

  public readonly speciesCheckbox = (speciesName: string): Locator => this.page.getByLabel(speciesName);

  public readonly speciesCheckboxes = (): Locator => this.page.locator('.govuk-checkboxes__input');

  public override readonly continueButton = (): Locator => this.common.saveAndContinueButton();

  protected override itemCheckbox(name: string): Locator {
    return this.speciesCheckbox(name);
  }

  async selectSpeciesToRemove(...speciesNames: string[]): Promise<void> {
    await this.checkItems(...speciesNames);
  }
}
