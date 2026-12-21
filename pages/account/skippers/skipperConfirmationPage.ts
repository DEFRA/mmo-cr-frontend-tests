import { type Locator } from '@playwright/test';
import { BasePage } from '../../shared/basePage';

/**
 * Confirmation that a skipper was saved to a vessel.
 *
 * @since 2026-12-13
 */
export class SkipperConfirmationPage extends BasePage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', {
      level: 1,
      name: new RegExp(`^${this.t('skippers.confirmationHeading', { vesselName: '' }).trim()}`)
    });

  public readonly goToAccountButton = (): Locator =>
    this.page.getByRole('button', { name: this.t('skippers.goToAccount') });
}
