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
      name: new RegExp(`${escapeRegExp(this.t('statisticalAreaOther.headingPrefix'))} .*\\?`)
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

  public readonly errorSummary = (): Locator => this.common.errorSummary();

  public readonly errorSummaryLinks = (): Locator => this.page.locator('.govuk-error-summary__list a');

  public readonly fieldErrorMessage = (): Locator => this.page.locator('#alternativeStatisticalArea-error');

  async selectAreaRadio(areaName: string) {
    const otherLabel = this.t('statisticalAreaOther.otherOption');
    const radio = this.areaRadio(areaName);
    await radio.check();
    if (areaName === otherLabel) {
      await expect(async () => {
        if (!(await this.alternativeAreaInput().isVisible())) {
          await radio.click();
        }
        await expect(this.alternativeAreaInput()).toBeVisible({ timeout: 1000 });
      }).toPass({ timeout: 10_000 });
    }
  }

  async searchAndSelectAlternativeArea(areaName: string) {
    await this.selectAreaRadio(this.t('statisticalAreaOther.otherOption'));

    await this.alternativeAreaInput().fill(searchTermFor(areaName));

    await this.alternativeAreaResultsList().waitFor({ state: 'visible' });
    const matchingArea = this.alternativeAreaResultItem(areaName);
    await matchingArea.waitFor({ state: 'visible' });
    await matchingArea.click();
  }

  async typeInAlternativeArea(text: string) {
    await this.selectAreaRadio(this.t('statisticalAreaOther.otherOption'));
    await this.alternativeAreaInput().fill(text);
  }
}
