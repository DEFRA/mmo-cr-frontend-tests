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

  public readonly portResultItem = (portName: string): Locator =>
    this.portResultsList().locator('li').filter({ hasText: portName });

  async searchPorts(searchTerm: string): Promise<void> {
    const firstOption = this.portResultsList().getByRole('option').first();
    await this.fillAndWaitForOption(this.portInput(), searchTerm, firstOption, 'Port results list to be visible');
  }

  async searchAndSelectPort(portName: string) {
    await this.searchPorts(searchTermFor(portName));
    await this.portOption(portName).click();
    await expect(this.portInput(), `Port input to have value ${portName}`).toHaveValue(portName);
  }

  public readonly portOption = (portName: string): Locator =>
    this.portResultItem(portName).getByRole('option', { name: portName, exact: true });

  // Suggestions are buttons after the input in the tab order, so a keyboard user tabs to one and presses Enter
  async searchAndSelectPortUsingKeyboard(portName: string): Promise<void> {
    await this.tabUntilFocused(this.portInput(), 30);
    await this.portInput().pressSequentially(searchTermFor(portName), { delay: 50 });
    await expect(this.portOption(portName), `Port suggestion ${portName} to be visible`).toBeVisible();
    await this.tabUntilFocused(this.portOption(portName), 10);
    await this.pressKey('Enter');
    await expect(this.portInput(), `Port input to have value ${portName}`).toHaveValue(portName);
  }

  async saveAndContinueUsingKeyboard(): Promise<void> {
    await this.tabUntilFocused(this.common.saveAndContinueButton(), 10);
    await this.pressKey('Enter');
  }
}
