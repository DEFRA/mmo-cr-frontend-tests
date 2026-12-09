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
  public readonly skipLink = (): Locator => this.page.locator('.govuk-skip-link');
  public readonly govukLogoLink = (): Locator =>
    this.header.govukHeader().locator('.govuk-header__homepage-link, .govuk-header__link--homepage');
  public readonly serviceNameLink = (): Locator =>
    this.header
      .serviceNavigation()
      .locator('.govuk-service-navigation__link')
      .first()
      .or(this.header.govukHeader().locator('.govuk-header__service-name'));
  public readonly printButton = (): Locator => this.page.getByRole('button', { name: 'Print this page' });
  public readonly startNowButton = (): Locator => this.page.getByRole('button', { name: this.t('home.startNow') });
  public readonly privacyPolicyLink = (): Locator =>
    this.page.getByRole('link', { name: this.t('home.privacyPolicy') });
  public readonly privacyNoticeLink = (): Locator =>
    this.page.getByRole('link', { name: this.t('home.privacyNotice') });
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', { name: this.t('home.heading'), exact: true });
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
      this.page
        .getByTestId('app-guidance-contents-link')
        .filter({ hasText: this.t('home.contents.whatWeNeedFromYou') }),
    whenToCreateYourRecordLink: (): Locator =>
      this.page
        .getByTestId('app-guidance-contents-link')
        .filter({ hasText: this.t('home.contents.whenToCreateYourRecord') }),
    specialCasesLink: (): Locator =>
      this.page.getByTestId('app-guidance-contents-link').filter({ hasText: this.t('home.contents.specialCases') }),
    howToCreateARecordLink: (): Locator =>
      this.page
        .getByTestId('app-guidance-contents-link')
        .filter({ hasText: this.t('home.contents.howToCreateARecord') }),
    getHelpLink: (): Locator =>
      this.page.getByTestId('app-guidance-contents-link').filter({ hasText: this.t('home.contents.getHelp') })
  };

  public readonly guidanceHeadings = {
    whatWeNeedFromYouHeading: (): Locator => this.page.locator('#what-we-need-from-you'),
    whenToCreateYourRecordHeading: (): Locator => this.page.locator('#when-to-create-your-record'),
    specialCasesHeading: (): Locator => this.page.locator('#special-cases-ices-areas'),
    howToCreateARecordHeading: (): Locator => this.page.locator('#how-to-create-a-record'),
    getHelpWithYourRecordHeading: (): Locator => this.page.locator('#get-help-with-your-record')
  };
}
