import { type Locator } from '@playwright/test';
import { BasePage } from '../../shared/basePage';

export type SkipperDetails = { firstName: string; lastName: string; email?: string; phoneNumber?: string };

/**
 * Enter a skipper's name and optional contact details.
 *
 * @since 2026-12-13
 */
export class SkipperDetailsPage extends BasePage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', { name: this.t('skippers.detailsHeading') });

  public readonly firstNameInput = (): Locator =>
    this.page.getByRole('textbox', { name: this.t('skippers.firstName') });
  public readonly lastNameInput = (): Locator => this.page.getByRole('textbox', { name: this.t('skippers.lastName') });
  public readonly emailInput = (): Locator => this.page.getByRole('textbox', { name: this.t('skippers.email') });
  public readonly phoneNumberInput = (): Locator =>
    this.page.getByRole('textbox', { name: this.t('skippers.phoneNumber') });

  async enterDetails({ firstName, lastName, email, phoneNumber }: SkipperDetails): Promise<void> {
    await this.firstNameInput().fill(firstName);
    await this.lastNameInput().fill(lastName);
    if (email !== undefined) await this.emailInput().fill(email);
    if (phoneNumber !== undefined) await this.phoneNumberInput().fill(phoneNumber);
  }
}
