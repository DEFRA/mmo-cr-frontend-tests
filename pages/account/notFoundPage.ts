import { type Locator } from '@playwright/test';
import { BasePage } from '../shared/basePage';

/**
 * Display the Page not found error page for unknown service routes.
 *
 * @author Randhir Patel
 * @since 2026-12-17
 */
export class NotFoundPage extends BasePage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', { level: 1, name: this.t('commonPages.notFoundHeading') });
}
