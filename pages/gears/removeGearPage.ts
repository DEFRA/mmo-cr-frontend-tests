import { type Locator } from '@playwright/test';
import { BasePage, escapeRegExp } from '../shared/basePage';

/**
 * Remove saved favourite gear.
 * Select saved gear configurations for removal and inspect their measurements before confirming.
 *
 * @author Randhir Patel
 * @since 2026-10-05
 */
export class RemoveGearPage extends BasePage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', {
      level: 1,
      name: new RegExp(escapeRegExp(this.t('gears.removeHeadingPrefix')), 'i')
    });

  public readonly hintText = (): Locator => this.page.locator('#gearIds-hint');

  public readonly gearCheckboxes = (): Locator => this.page.locator('input.govuk-checkboxes__input[name="gearIds"]');

  public readonly gearCheckbox = (gearName: string): Locator =>
    this.page.getByRole('checkbox', { name: gearName, exact: true });

  public readonly gearHint = (gearName: string): Locator =>
    this.page
      .locator('.govuk-checkboxes__item')
      .filter({ has: this.gearCheckbox(gearName) })
      .locator('.govuk-checkboxes__hint');

  public readonly continueButton = (): Locator =>
    this.page.getByRole('button', { name: this.t('common.continue'), exact: true });

  public readonly errorSummary = (): Locator => this.common.errorSummary();
  public readonly errorMessage = (): Locator => this.common.errorMessage();

  async selectGearToRemove(...gearNames: string[]) {
    for (const gearName of gearNames) {
      await this.gearCheckbox(gearName).check();
    }
  }

  async clickContinue() {
    await this.continueButton().click();
  }
}
