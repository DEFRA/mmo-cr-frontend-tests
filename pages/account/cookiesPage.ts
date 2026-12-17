import { type Locator } from '@playwright/test';
import { BasePage } from '../shared/basePage';

/**
 * Display the essential cookies information page.
 *
 * @author Randhir Patel
 * @since 2026-12-17
 */
export class CookiesPage extends BasePage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', { level: 1, name: this.t('commonPages.cookiesHeading') });

  public readonly cookiesTable = (): Locator => this.mainContent().getByRole('table');
}
