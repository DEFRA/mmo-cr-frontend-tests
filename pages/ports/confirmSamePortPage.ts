import { type Locator } from '@playwright/test';
import { BasePage, escapeRegExp } from '../shared/basePage';

/**
 * Confirm whether the trip returned to its departure port.
 * Select whether both ports are the same or add another port.
 *
 * @author Randhir Patel
 * @since 2026-09-30
 */
export class ConfirmSamePortPage extends BasePage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', {
      name: new RegExp(
        `${escapeRegExp(this.t('ports.confirmSamePrefix'))} .* ${escapeRegExp(this.t('ports.confirmSameSuffix'))}`
      )
    });

  public readonly yesRadio = (): Locator => this.page.getByLabel(this.t('common.yes'), { exact: true });
  public readonly noRadio = (): Locator => this.page.getByLabel(this.t('common.no'), { exact: true });

  public readonly addAnotherPortButton = (): Locator =>
    this.page.getByRole('button', { name: this.t('ports.addAnotherPort') });

  async selectSamePort(isSamePort: boolean) {
    if (isSamePort) {
      await this.yesRadio().click();
    } else {
      await this.noRadio().click();
    }
  }

  async clickAddAnotherPort() {
    await this.addAnotherPortButton().click();
  }
}
