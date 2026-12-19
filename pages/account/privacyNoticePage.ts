import { type Locator } from '@playwright/test';
import { BasePage } from '../shared/basePage';

/**
 * Display the service privacy notice.
 *
 * @author Randhir Patel
 * @since 2026-12-17
 */
export class PrivacyNoticePage extends BasePage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', { level: 1, name: this.t('commonPages.privacyNoticeHeading') });
}
