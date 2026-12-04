import { type Locator } from '@playwright/test';
import { escapeRegExp, YesNoPage } from '../shared/basePage';

/**
 * Confirm whether the trip returned to its departure port.
 * Select whether both ports are the same or add another port.
 *
 * @author Randhir Patel
 * @since 2026-09-30
 */
export class ConfirmSamePortPage extends YesNoPage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', {
      name: new RegExp(
        `${escapeRegExp(this.t('ports.confirmSamePrefix'))} .* ${escapeRegExp(this.t('ports.confirmSameSuffix'))}`
      )
    });

  public readonly addAnotherPortButton = (): Locator =>
    this.page.getByRole('button', { name: this.t('ports.addAnotherPort') });

  async selectSamePort(isSamePort: boolean): Promise<void> {
    await this.selectYesNo(isSamePort);
  }

  async clickAddAnotherPort() {
    await this.addAnotherPortButton().click();
  }
}
