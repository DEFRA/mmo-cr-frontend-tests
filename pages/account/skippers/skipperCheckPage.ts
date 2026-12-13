import { type Locator } from '@playwright/test';
import { BasePage } from '../../shared/basePage';

/**
 * Check a skipper's details, confirm they are correct and submit.
 *
 * @since 2026-12-13
 */
export class SkipperCheckPage extends BasePage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', { name: this.t('skippers.checkHeading') });

  public readonly summaryValue = (key: string): Locator => this.summaryValueIn(this.mainContent(), key);
  public readonly confirmDetailsOption = (): Locator =>
    this.page.getByRole('radio', { name: this.t('skippers.confirmDetails') });
  public readonly submitButton = (): Locator => this.page.getByRole('button', { name: this.t('skippers.submit') });

  async confirmAndSubmit(): Promise<void> {
    await this.confirmDetailsOption().check();
    await this.submitButton().click();
  }
}
