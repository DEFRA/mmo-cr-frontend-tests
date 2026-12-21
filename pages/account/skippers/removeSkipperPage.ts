import { type Locator } from '@playwright/test';
import { BasePage } from '../../shared/basePage';

/**
 * Select saved skippers to remove from a vessel.
 *
 * @since 2026-12-13
 */
export class RemoveSkipperPage extends BasePage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', { name: this.t('skippers.removeHeading') });

  public readonly skipperCheckbox = (skipperName: string): Locator =>
    this.page.getByRole('checkbox', { name: skipperName, exact: true });
  public readonly removeSelectedButton = (): Locator =>
    this.page.getByRole('button', { name: this.t('skippers.removeSelected') });

  async removeSkippers(...skipperNames: string[]): Promise<void> {
    for (const name of skipperNames) await this.skipperCheckbox(name).check();
    await this.removeSelectedButton().click();
  }
}
