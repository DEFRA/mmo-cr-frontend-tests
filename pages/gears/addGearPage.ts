import { expect, type Locator } from '@playwright/test';
import { BasePage, escapeRegExp } from '../shared/basePage';
import { searchTermFor } from '../../utils/search';

/**
 * Add gear from the catalogue.
 * Search for approved gear, provide required measurements and handle validation.
 *
 * @author Randhir Patel
 * @since 2026-09-30
 */
export class AddGearPage extends BasePage {
  public readonly pageHeading = (): Locator => this.page.getByRole('heading', { name: this.t('gears.addHeading') });

  public readonly selectionHeading = (): Locator =>
    this.page.getByRole('heading', { name: this.t('gears.selectionHeading') });

  public readonly gearInput = (): Locator =>
    this.page.getByRole('textbox', {
      name: new RegExp(
        `^(${escapeRegExp(this.t('gears.addHeading'))}|${escapeRegExp(this.t('gears.selectionHeading'))})$`
      )
    });

  public readonly gearResultsList = (): Locator => this.page.getByRole('listbox');

  public readonly gearDimensionInput = (): Locator =>
    this.page.getByLabel(new RegExp(escapeRegExp(this.t('gears.dimensionLabelPrefix'))));

  public readonly measurementInputs = (): Locator => this.page.locator('main input:visible');

  public readonly measurementsHeading = (gearName?: string): Locator =>
    this.page.getByRole('heading', {
      name: gearName
        ? this.t('gears.measurementsForGear', { gearName })
        : new RegExp(escapeRegExp(this.t('gears.measurementsPrefix')), 'i')
    });

  public readonly gearOption = (gearName: string): Locator =>
    this.page.getByRole('option', { name: gearName, exact: true });

  async searchGearOptions(searchTerm: string): Promise<string[]> {
    if (searchTerm.length < 2) {
      throw new Error('Gear searches require at least two characters');
    }

    const options = this.gearResultsList().getByRole('option');
    await this.fillAndWaitForOption(this.gearInput(), searchTerm, options.first(), 'First gear option to be visible');
    return (await options.allTextContents()).map((name) => name.trim());
  }

  async searchAndSelectGear(gearName: string): Promise<void> {
    await this.searchGearOptions(searchTermFor(gearName));
    await this.gearOption(gearName).click();
    await expect(this.gearInput(), `Gear input to have value ${gearName}`).toHaveValue(gearName);
  }

  async fillDefaultMeasurements(value = '1'): Promise<void> {
    for (const input of await this.measurementInputs().all()) {
      await input.fill(value);
    }
  }
}
