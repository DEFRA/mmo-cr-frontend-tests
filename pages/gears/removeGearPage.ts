import { type Locator } from '@playwright/test';
import { escapeRegExp, RemoveSelectionPage } from '../shared/basePage';

/**
 * Remove saved favourite gear.
 * Select saved gear configurations for removal and inspect their measurements before confirming.
 *
 * @author Randhir Patel
 * @since 2026-10-05
 */
export class RemoveGearPage extends RemoveSelectionPage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', {
      level: 1,
      name: new RegExp(escapeRegExp(this.t('gears.removeHeadingPrefix')), 'i')
    });

  public readonly hintText = (): Locator => this.page.locator('#gearIds-hint');

  public readonly gearCheckboxes = (): Locator => this.page.locator('input.govuk-checkboxes__input[name="gearIds"]');

  public readonly gearCheckbox = (gearName: string): Locator =>
    this.page.getByRole('checkbox', { name: gearName, exact: true });

  protected override itemCheckbox(name: string): Locator {
    return this.gearCheckbox(name);
  }

  public readonly gearHint = (gearName: string): Locator =>
    this.page
      .locator('.govuk-checkboxes__item')
      .filter({ has: this.gearCheckbox(gearName) })
      .locator('.govuk-checkboxes__hint');

  async selectGearToRemove(...gearNames: string[]): Promise<void> {
    await this.checkItems(...gearNames);
  }
}
