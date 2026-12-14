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
  public readonly skipLink = (): Locator => this.page.locator('.govuk-skip-link');
  public readonly govukLogoLink = (): Locator =>
    this.header.govukHeader().locator('.govuk-header__homepage-link, .govuk-header__link--homepage');
  public readonly serviceNameLink = (): Locator =>
    this.header
      .serviceNavigation()
      .locator('.govuk-service-navigation__link')
      .first()
      .or(this.header.govukHeader().locator('.govuk-header__service-name'));
  public readonly printButton = (): Locator => this.page.getByRole('button', { name: this.t('home.printThisPage') });
  public readonly startNowButton = (): Locator => this.page.getByRole('button', { name: this.t('home.startNow') });
  public readonly privacyPolicyLink = (): Locator =>
    this.page.getByRole('link', { name: this.t('home.privacyPolicy') });
  public readonly privacyNoticeLink = (): Locator =>
    this.page.getByRole('link', { name: this.t('home.privacyNotice') });
  public readonly defraLink = (): Locator =>
    this.mainContent().getByRole('link', { name: this.t('home.publishers.defra'), exact: true });
  public readonly mmoLink = (): Locator =>
    this.mainContent().getByRole('link', { name: this.t('home.publishers.mmo'), exact: true });
  public readonly androidAppLink = (): Locator =>
    this.mainContent().getByRole('link', { name: this.t('home.howToCreate.androidLink'), exact: true });
  public readonly appleAppLink = (): Locator =>
    this.mainContent().getByRole('link', { name: this.t('home.howToCreate.appleLink'), exact: true });
  public readonly howToCreateIntro = (): Locator =>
    this.mainContent()
      .locator('p')
      .filter({ hasText: this.t('home.howToCreate.intro') });
  public readonly whenToCreateIntro = (): Locator =>
    this.mainContent()
      .locator('p')
      .filter({ hasText: this.t('home.whenToCreate.intro') });
  // The conditions are the bullet list directly after the intro paragraph
  public readonly whenToCreateConditions = (): Locator =>
    this.whenToCreateIntro().locator('xpath=following-sibling::ul[1]').getByRole('listitem');
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', { name: this.t('home.heading'), exact: true });
  public readonly pageTitle = (): Locator => this.page.getByTestId('app-heading-title');
  public readonly pageCaption = (): Locator => this.page.getByTestId('app-heading-caption');
  public readonly warningText = (): Locator => this.page.locator('.govuk-warning-text');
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

  // Replaces window.print so the native dialog does not block the test, while recording that it was requested
  async interceptPrintDialog(): Promise<void> {
    await this.page.evaluate(() => {
      const win = window as Window & { printRequested?: boolean };
      win.printRequested = false;
      win.print = () => {
        win.printRequested = true;
      };
    });
  }

  async wasPrintDialogRequested(): Promise<boolean> {
    return this.page.evaluate(() => (window as Window & { printRequested?: boolean }).printRequested === true);
  }
}
