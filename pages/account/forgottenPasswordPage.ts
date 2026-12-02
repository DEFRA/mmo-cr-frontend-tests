import { type Locator } from '@playwright/test';
import { BasePage } from '../shared/basePage';

/**
 * Reset password on the forgotten-password page.
 * Enter the account email address and request a password reset code.
 *
 * @author Randhir Patel
 * @since 2026-12-02
 */
export class ForgottenPasswordPage extends BasePage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', { name: this.t('forgottenPassword.heading'), exact: true });
  public readonly headingTitle = (): Locator => this.page.getByTestId('app-heading-title');
  public readonly instructions = (): Locator => this.page.getByText(this.t('forgottenPassword.instructions'));
  public readonly emailInput = (): Locator => this.page.getByLabel(this.t('forgottenPassword.emailLabel'));
  public readonly emailHint = (): Locator => this.page.locator('#email-hint');
  public readonly sendResetCodeButton = (): Locator =>
    this.page.getByRole('button', { name: this.t('forgottenPassword.sendResetCodeButton') });

  async requestPasswordReset(email: string): Promise<void> {
    await this.emailInput().fill(email);
    await this.sendResetCodeButton().click();
  }
}
