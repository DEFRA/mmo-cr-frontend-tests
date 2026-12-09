import { expect, type Locator } from '@playwright/test';
import { BasePage, escapeRegExp } from '../shared/basePage';
import { searchTermFor } from '../../utils/search';

/**
 * Select or enter a statistical sub-area.
 * Choose a suggested area or search for an alternative area.
 *
 * @author Randhir Patel
 * @since 2026-09-30
 */
export class StatisticalAreaOtherPage extends BasePage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', {
      level: 1,
      name: new RegExp(`${escapeRegExp(this.t('statisticalAreaOther.headingPrefix'))} .+`)
    });

  public readonly areaRadio = (areaName: string): Locator => this.page.getByLabel(areaName, { exact: true });

  public readonly otherRadio = (): Locator =>
    this.page.getByLabel(this.t('statisticalAreaOther.otherOption'), { exact: true });

  // Suggestions depend on the departure port, so tests should not hard-code an area code
  public readonly suggestedAreaRadios = (): Locator =>
    this.page.locator('input[name="statisticalArea"]:not([value="other"])');

  public readonly alternativeAreaInput = (): Locator => this.page.locator('#alternativeStatisticalArea');

  public readonly alternativeAreaResultsList = (): Locator => this.page.locator('#statistical-area-results');

  public readonly alternativeAreaResultItem = (areaName: string): Locator =>
    this.alternativeAreaResultsList().getByText(areaName, { exact: true });

  public readonly alternativeAreaResultItems = (): Locator => this.alternativeAreaResultsList().locator('li');

  public readonly coordinatesDisplay = (areaName: string): Locator =>
    this.alternativeAreaResultsList()
      .getByRole('option')
      .filter({ has: this.page.getByText(areaName, { exact: true }) })
      .locator('.app-statistical-area-search__option-detail');

  public readonly fieldErrorMessage = (): Locator => this.page.locator('#alternativeStatisticalArea-error');

  async selectAreaRadio(areaName: string) {
    const otherLabel = this.t('statisticalAreaOther.otherOption');
    const radio = this.areaRadio(areaName);
    if (areaName !== otherLabel) {
      await radio.check();
      return;
    }

    await expect(async () => {
      if (!(await radio.isChecked())) {
        await radio.check();
      } else if (!(await this.alternativeAreaInput().isVisible())) {
        // Re-selecting after toggling a suggested radio fires a real change event once page JS has initialized
        const suggested = this.suggestedAreaRadios().first();
        if ((await suggested.count()) > 0) {
          await suggested.check();
        } else {
          await radio.dispatchEvent('change');
        }
        await radio.check();
      }
      await expect(this.alternativeAreaInput()).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 10_000 });
  }

  async searchAndSelectAlternativeArea(areaName: string) {
    await this.selectAreaRadio(this.t('statisticalAreaOther.otherOption'));

    const targetItem = this.alternativeAreaResultItem(areaName);
    await expect(async () => {
      await this.alternativeAreaInput().fill('');
      await this.alternativeAreaInput().fill(searchTermFor(areaName));
      await expect(targetItem, `Area option ${areaName} to be visible`).toBeVisible({ timeout: 2500 });
    }).toPass({ timeout: 15_000 });

    await targetItem.click();
  }

  async typeInAlternativeArea(text: string) {
    await this.selectAreaRadio(this.t('statisticalAreaOther.otherOption'));
    await this.alternativeAreaInput().fill(text);
  }
}
