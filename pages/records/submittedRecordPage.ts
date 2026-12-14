import { type Locator } from '@playwright/test';
import { BasePage, escapeRegExp } from '../shared/basePage';

/**
 * View a submitted catch record.
 * Read its reference, status and summary, or edit the record and download its PDF.
 *
 * @author Randhir Patel
 * @since 2026-09-30
 */
export class SubmittedRecordPage extends BasePage {
  // Uses a regex because the vessel name is dynamically inserted into the heading
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', { name: new RegExp(`${escapeRegExp(this.t('submittedRecord.headingPrefix'))} .*`) });

  // The reference is a GOV.UK caption above the heading; the page has no test id or accessible name for it
  public readonly recordReference = (): Locator => this.page.locator('main .govuk-caption-l');

  public readonly recordStatus = (): Locator => this.page.locator('.govuk-tag');

  public readonly summaryRow = (key: string): Locator => this.summaryRowIn(this.mainContent(), key);

  public readonly summaryValue = (key: string): Locator => this.summaryValueIn(this.mainContent(), key);

  public readonly changeLinks = (): Locator => this.mainContent().locator('.govuk-summary-list__actions a');

  public readonly editCatchRecordButton = (): Locator =>
    this.page.getByRole('button', { name: this.t('submittedRecord.editCatchRecord') });
  public readonly deleteCatchRecordOption = (): Locator =>
    this.mainContent().getByText(this.t('draftRecord.deleteCatchRecord'));

  public readonly downloadPdfButton = (): Locator =>
    this.page.getByRole('button', { name: this.t('submittedRecord.downloadPdf') });

  async clickEditCatchRecord() {
    await this.editCatchRecordButton().click();
  }

  async downloadPdfAndWait() {
    const [download] = await Promise.all([this.page.waitForEvent('download'), this.downloadPdfButton().click()]);
    return download;
  }
}
