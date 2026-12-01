import { type Locator } from '@playwright/test';
import { BasePage } from '../shared/basePage';

/**
 * Display the service home page.
 * Provide the start action, language options and catch-record guidance.
 *
 * @author Randhir Patel
 * @since 2026-09-03
 */
export class HomePage extends BasePage {
  public readonly mainContent = (): Locator => this.page.getByRole('main');
  public readonly startNowButton = (): Locator => this.page.getByRole('button', { name: 'Start now' });
  public readonly privacyPolicyLink = (): Locator => this.page.getByRole('link', { name: 'Privacy policy' });
  public readonly privacyNoticeLink = (): Locator => this.page.getByRole('link', { name: 'Privacy notice' });
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', { name: 'How to record your catch', exact: true });
  public readonly pageTitle = (): Locator => this.page.getByTestId('app-heading-title');
  public readonly pageCaption = (): Locator => this.page.getByTestId('app-heading-caption');
  public readonly warningText = (): Locator => this.page.locator('.govuk-warning-text');
  public readonly phaseBanner = (): Locator => this.page.locator('.govuk-phase-banner');
  public readonly languageSwitcher = {
    container: (): Locator => this.page.getByTestId('app-page-navigation-language'),
    english: (): Locator => this.page.getByTestId('app-page-navigation-language-current'),
    welsh: (): Locator => this.page.getByTestId('app-page-navigation-language-link')
  };

  public readonly guidanceContents = {
    whatWeNeedFromYouLink: (): Locator =>
      this.page.getByTestId('app-guidance-contents-link').filter({ hasText: 'What we need from you' }),
    whenToCreateYourRecordLink: (): Locator =>
      this.page.getByTestId('app-guidance-contents-link').filter({ hasText: 'When to create your record' }),
    specialCasesLink: (): Locator =>
      this.page.getByTestId('app-guidance-contents-link').filter({ hasText: 'Special cases' }),
    howToCreateARecordLink: (): Locator =>
      this.page.getByTestId('app-guidance-contents-link').filter({ hasText: 'How to create a record' }),
    getHelpLink: (): Locator => this.page.getByTestId('app-guidance-contents-link').filter({ hasText: 'Get help' })
  };

  public readonly guidanceHeadings = {
    whatWeNeedFromYouHeading: (): Locator => this.page.locator('#what-we-need-from-you'),
    whenToCreateYourRecordHeading: (): Locator => this.page.locator('#when-to-create-your-record'),
    specialCasesHeading: (): Locator => this.page.locator('#special-cases-ices-areas'),
    howToCreateARecordHeading: (): Locator => this.page.locator('#how-to-create-a-record'),
    getHelpWithYourRecordHeading: (): Locator => this.page.locator('#get-help-with-your-record')
  };
}
