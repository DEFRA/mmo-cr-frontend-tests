import { type Locator } from '@playwright/test';
import { BasePage } from '../shared/basePage';

/**
 * Confirm that a catch record has been submitted.
 *
 * @author Randhir Patel
 * @since 2026-11-26
 */
export class ConfirmationPage extends BasePage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', { level: 1, name: this.t('confirmation.heading') });

  // GOV.UK panel body: the reference label followed by the reference in bold
  public readonly reference = (): Locator => this.page.locator('.govuk-panel__body strong');

  public readonly viewRecordsLink = (): Locator =>
    this.page.getByRole('button', { name: this.t('confirmation.viewRecords') });

  // Only shown when the PDF receipt for the submission is available
  public readonly downloadPdfLink = (): Locator =>
    this.page.getByRole('button', { name: this.t('confirmation.downloadPdf') });

  async downloadPdfAndWait() {
    const [download] = await Promise.all([this.page.waitForEvent('download'), this.downloadPdfLink().click()]);
    return download;
  }
}
