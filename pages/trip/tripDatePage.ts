import { type Locator } from '@playwright/test';
import { YesNoPage } from '../shared/basePage';

export const recordReferencePattern = /GBR-[A-Z0-9]+-\d{6}-\d{6}/;

/**
 * Confirm whether the trip started and finished today.
 *
 * @author Randhir Patel
 * @since 2026-09-30
 */
export class TripDatePage extends YesNoPage {
  public readonly pageHeading = (): Locator => this.page.getByRole('heading', { name: this.t('tripDate.heading') });

  protected override get yesLabel(): string {
    return this.t('tripDate.yes');
  }

  protected override get noLabel(): string {
    return this.t('tripDate.no');
  }

  async getRecordReference(): Promise<string> {
    const reference = (await this.pageHeading().innerText()).match(recordReferencePattern)?.[0];
    if (!reference) throw new Error('The trip date heading did not include a catch record reference');
    return reference;
  }

  async selectSameDate(isSameDate: boolean): Promise<void> {
    await this.selectYesNo(isSameDate);
  }
}
