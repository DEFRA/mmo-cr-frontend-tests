import { type Locator } from '@playwright/test';
import { BasePage } from '../shared/basePage';

/**
 * Choose what to do with a draft catch record.
 * Select whether to complete or delete the draft.
 *
 * @author Randhir Patel
 * @since 2026-09-30
 */
export class DraftRecordPage extends BasePage {
  public readonly pageHeading = (): Locator => this.page.getByRole('heading', { name: this.t('draftRecord.heading') });
  public readonly completeCatchRecordRadio = (): Locator =>
    this.page.getByLabel(this.t('draftRecord.completeCatchRecord'));
  public readonly deleteCatchRecordRadio = (): Locator => this.page.getByLabel(this.t('draftRecord.deleteCatchRecord'));

  async deleteDraft(): Promise<void> {
    await this.deleteCatchRecordRadio().check();
    await this.clickSaveAndContinue();
  }
}
