import { type Locator } from '@playwright/test';
import { BasePage } from '../shared/basePage';

/**
 * Give the reason for editing a submitted catch record.
 * Enter the reason before moving on to change the record.
 *
 * @author Randhir Patel
 * @since 2026-11-25
 */
export class EditReasonPage extends BasePage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', { level: 1, name: this.t('editReason.heading') });

  public readonly recordReference = (): Locator => this.page.locator('main .govuk-caption-l');

  public readonly notificationBanner = (): Locator => this.page.locator('.govuk-notification-banner');

  public readonly warningText = (): Locator => this.page.locator('.govuk-warning-text');

  public readonly reasonTextbox = (): Locator => this.page.getByRole('textbox', { name: this.t('editReason.heading') });

  async enterReason(reason: string): Promise<void> {
    await this.reasonTextbox().fill(reason);
  }
}
