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

  public readonly confirmationPanel = (): Locator => this.page.locator('.govuk-panel--confirmation');

  public readonly referenceText = (): Locator => this.confirmationPanel().locator('.govuk-panel__body');

  // GOV.UK panel body: the reference label followed by the reference in bold
  public readonly reference = (): Locator => this.referenceText().locator('strong');

  public readonly whatHappensNextHeading = (): Locator =>
    this.page.getByRole('heading', { name: this.t('confirmation.whatHappensNextHeading') });

  public readonly whatHappensNextList = (): Locator =>
    this.whatHappensNextHeading().locator('xpath=following-sibling::ul[1]');

  public readonly viewCatchRecordsAction = (): Locator =>
    this.mainContent()
      .getByRole('link', { name: this.t('confirmation.viewCatchRecords') })
      .or(this.mainContent().getByRole('button', { name: this.t('confirmation.viewCatchRecords') }));

  public readonly downloadPdfAction = (): Locator =>
    this.mainContent()
      .getByRole('button', { name: this.t('confirmation.downloadPdf') })
      .or(this.mainContent().getByRole('link', { name: this.t('confirmation.downloadPdf') }));

  async downloadPdfAndWait() {
    return this.downloadAndWait(this.downloadPdfAction());
  }
}
