import { expect, type Locator } from '@playwright/test';
import { BasePage, escapeRegExp } from '../shared/basePage';
import { searchTermFor } from '../../utils/search';

/**
 * Select a port from the catalogue.
 * Search approved ports and select a result, including handling validation messages.
 *
 * @author Randhir Patel
 * @since 2026-09-30
 */
export class AddPortPage extends BasePage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', { name: this.t('ports.departureAddHeading') });

  public readonly returnPortHeading = (): Locator =>
    this.page.getByRole('heading', { name: this.t('ports.returnAddHeading') });

  public readonly favouritesHeading = (): Locator =>
    this.page.getByRole('heading', { name: this.t('ports.favouritesAddHeading') });

  public readonly portInput = (): Locator =>
    this.page.getByLabel(
      new RegExp(
        `${escapeRegExp(this.t('ports.departureAddHeading'))}|${escapeRegExp(this.t('ports.returnAddHeading'))}|${escapeRegExp(this.t('ports.favouritesAddHeading'))}`
      )
    );

  public readonly portResultsList = (): Locator => this.page.locator('#port-results');

  public readonly errorSummary = (): Locator => this.common.errorSummary();

  public readonly portResultItem = (portName: string): Locator =>
    this.portResultsList().locator('li').filter({ hasText: portName });

  async searchPorts(searchTerm: string): Promise<void> {
    const firstOption = this.portResultsList().getByRole('option').first();
    await expect(async () => {
      await this.portInput().fill('');
      await this.portInput().fill(searchTerm);
      await expect(firstOption, 'Port results list to be visible').toBeVisible({ timeout: 2500 });
    }).toPass({ timeout: 15_000 });
  }

  async searchAndSelectPort(portName: string) {
    await this.searchPorts(searchTermFor(portName));
    await this.portResultItem(portName).getByRole('option', { name: portName, exact: true }).click();
    await expect(this.portInput(), `Port input to have value ${portName}`).toHaveValue(portName);
  }
}
