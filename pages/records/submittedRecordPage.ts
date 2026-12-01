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

  public readonly summaryRow = (key: string): Locator =>
    this.page.locator('.govuk-summary-list__row').filter({
      has: this.page.locator('.govuk-summary-list__key', { hasText: key })
    });

  public readonly summaryValue = (key: string): Locator => this.summaryRow(key).locator('.govuk-summary-list__value');

  public readonly editCatchRecordButton = (): Locator =>
    this.page.getByRole('button', { name: this.t('submittedRecord.editCatchRecord') });

  public readonly downloadPdfButton = (): Locator =>
    this.page.getByRole('button', { name: this.t('submittedRecord.downloadPdf') });

  async getRecordReferenceText(): Promise<string> {
    const text = await this.recordReference().textContent();
    return text ? text.trim() : '';
  }

  async getRecordStatusText(): Promise<string> {
    const text = await this.recordStatus().textContent();
    return text ? text.trim() : '';
  }

  async getSummaryValueText(key: string): Promise<string> {
    const text = await this.summaryValue(key).textContent();
    return text ? text.trim() : '';
  }

  async clickEditCatchRecord() {
    await this.editCatchRecordButton().click();
  }

  async clickDownloadPdf() {
    await this.downloadPdfButton().click();
  }
}
