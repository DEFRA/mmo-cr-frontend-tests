import { type Locator } from '@playwright/test';
import { BasePage } from './basePage';

/**
 * Display the cookies used by the service.
 * List each essential cookie with its purpose and expiry.
 *
 * @author Hemasrivani07
 * @since 2026-11-25
 */
export class CookiesPage extends BasePage {
  // The page has one cookies table; its caption is translated, so it is not matched by name
  public readonly cookiesTable = (): Locator => this.page.getByRole('main').getByRole('table');
  public readonly cookieCells = (cookieName: string): Locator =>
    this.cookiesTable()
      .getByRole('row')
      .filter({ has: this.page.getByRole('cell', { name: cookieName, exact: true }) })
      .getByRole('cell');
}
