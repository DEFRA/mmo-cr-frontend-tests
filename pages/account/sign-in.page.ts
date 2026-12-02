import { type Locator } from '@playwright/test';
import { BasePage } from '../shared/basePage';

/**
 * Sign in to the service.
 * Provide sign-in controls, authentication errors and account-registration guidance.
 *
 * @author Randhir Patel
 * @since 2026-08-27
 */
export class SigninPage extends BasePage {
  public readonly emailInput = (): Locator => this.page.getByLabel(this.t('signIn.emailLabel'));
  public readonly passwordInput = (): Locator => this.page.getByLabel(this.t('signIn.passwordLabel'));
  public readonly signInButton = (): Locator => this.page.getByRole('button', { name: this.t('signIn.signInButton') });
  public override readonly errorMessage = (): Locator => this.page.locator('#errorIsland');

  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', { name: this.t('signIn.heading'), exact: true });
  public readonly signInHeading = (): Locator => this.page.getByTestId('app-heading-title');
  public readonly forgottenPasswordHeading = (): Locator =>
    this.page.getByRole('heading', { name: this.t('signIn.forgottenPasswordHeading'), exact: true });
  public readonly signedOutHeading = (): Locator =>
    this.page.getByRole('heading', { name: this.t('signIn.signedOutHeading') });
  public readonly troubleHeading = (): Locator =>
    this.page.getByRole('heading', { name: this.t('signIn.troubleHeading') });

  public readonly backLink = (): Locator => this.page.getByRole('link', { name: this.t('signIn.backLink') });
  public readonly forgotPasswordLink = (): Locator =>
    this.page.getByRole('link', { name: this.t('signIn.forgotPasswordLink') });
  public readonly registerLink = (): Locator =>
    this.page.locator('summary').filter({ hasText: this.t('signIn.createAccountLink') });
  public readonly registrationDetails = (): Locator =>
    this.page.locator('details').filter({ has: this.registerLink() });
  public readonly registrationGuidance = (): Locator => this.registrationDetails().locator('.govuk-details__text');

  public readonly appLogo = (): Locator => this.header.govukHeader().locator('.govuk-header__logo');

  public readonly englishLabel = (): Locator => this.page.getByText(this.t('signIn.englishLabel'), { exact: true });
  public readonly cymraegLink = (): Locator => this.page.getByRole('link', { name: this.t('signIn.cymraegLink') });

  public readonly feedbackLink = (): Locator =>
    this.page.locator('main').getByRole('link', { name: this.t('signIn.feedbackLink') });

  async login(userName: string, password: string): Promise<void> {
    await this.emailInput().fill(userName);
    await this.passwordInput().fill(password);
    await this.signInButton().click();
  }
}
