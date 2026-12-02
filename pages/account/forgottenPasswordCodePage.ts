import { type Locator } from '@playwright/test';
import { BasePage } from '../shared/basePage';

/**
 * Enter the password reset code on the forgotten-password code page.
 * Submit the verification code or request a new code.
 *
 * @author Randhir Patel
 * @since 2026-12-02
 */
export class ForgottenPasswordCodePage extends BasePage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', { name: this.t('forgottenPasswordCode.heading'), exact: true });
  public readonly headingTitle = (): Locator => this.page.getByTestId('app-heading-title');
  public readonly instructions = (): Locator => this.page.getByText(this.t('forgottenPasswordCode.instructions'));
  public readonly expiryNotice = (): Locator => this.page.getByText(this.t('forgottenPasswordCode.expiryNotice'));
  public readonly codeInput = (): Locator => this.page.getByLabel(this.t('forgottenPasswordCode.codeLabel'));
  public readonly continueButton = (): Locator =>
    this.page.getByRole('button', { name: this.t('common.continue'), exact: true });
  public readonly resendCodeButton = (): Locator =>
    this.page.getByRole('button', { name: this.t('forgottenPasswordCode.resendCodeButton') });
  public readonly resendSuccessBanner = (): Locator =>
    this.page
      .locator('.govuk-notification-banner--success')
      .filter({ hasText: this.t('forgottenPasswordCode.resendSuccessMessage') });

  async submitResetCode(code: string): Promise<void> {
    await this.codeInput().fill(code);
    await this.continueButton().click();
  }

  async clickResendCode(): Promise<void> {
    await this.resendCodeButton().click();
  }
}
