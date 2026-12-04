import { type Locator } from '@playwright/test';
import { escapeRegExp, RemoveSelectionPage } from '../shared/basePage';

/**
 * Remove saved favourite ports.
 * Select one or more saved ports for removal and continue.
 *
 * @author Hemasrivani07
 * @since 2026-10-27
 */
export class RemovePortPage extends RemoveSelectionPage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', {
      level: 1,
      name: new RegExp(escapeRegExp(this.t('ports.removeHeadingPrefix')), 'i')
    });

  public readonly portCheckbox = (portName: string): Locator =>
    this.page.getByRole('checkbox', { name: portName, exact: true });

  protected override itemCheckbox(name: string): Locator {
    return this.portCheckbox(name);
  }

  async removePorts(...portNames: string[]): Promise<void> {
    await this.checkItems(...portNames);
    await this.clickContinue();
  }
}
