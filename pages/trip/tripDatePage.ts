import { type Locator } from '@playwright/test';
import { BasePage } from '../shared/basePage';

export const recordReferencePattern = /GBR-[A-Z0-9]+-\d{6}-\d{6}/;

/**
 * Confirm whether the trip started and finished today.
 *
 * @author Randhir Patel
 * @since 2026-09-30
 */
export class TripDatePage extends BasePage {
  public readonly pageHeading = (): Locator => this.page.getByRole('heading', { name: this.t('tripDate.heading') });

  public readonly yesRadio = (): Locator => this.page.getByLabel(this.t('tripDate.yes'), { exact: true });
  public readonly noRadio = (): Locator => this.page.getByLabel(this.t('tripDate.no'), { exact: true });

  async getRecordReference(): Promise<string> {
    const reference = (await this.pageHeading().innerText()).match(recordReferencePattern)?.[0];
    if (!reference) throw new Error('The trip date heading did not include a catch record reference');
    return reference;
  }

  async selectSameDate(isSameDate: boolean) {
    if (isSameDate) {
      await this.yesRadio().click();
    } else {
      await this.noRadio().click();
    }
  }
}
