import { type Locator } from '@playwright/test';
import { BasePage } from './basePage';

/**
 * Display the page not found (404) screen.
 *
 * @author Hemasrivani07
 * @since 2026-11-25
 */
export class NotFoundPage extends BasePage {
  public readonly message = (): Locator => this.page.getByRole('main').getByRole('paragraph');
}
