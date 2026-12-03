import { errors, expect, type Cookie, type Locator, type Page } from '@playwright/test';

/**
 * Provide shared page-object functionality.
 * Includes common navigation, layout, date-input and port-selection helpers.
 *
 * @author Randhir Patel
 * @since 2026-08-27
 */
export abstract class BasePage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  public readonly header = {
    govukHeader: (): Locator => this.page.locator('.govuk-header.app-header'),
    serviceNavigation: (): Locator => this.page.getByRole('region', { name: 'Service information' }),
    // Shown on journey pages such as /select-vessel; not shown on /records or /check-answers (OQ-7)
    signOutButton: (): Locator =>
      this.page.getByRole('region', { name: 'Service information' }).getByRole('button', { name: 'Sign out' }),
    serviceName: (): Locator => this.page.locator('.govuk-service-navigation__service-name'),
    // Signed-in menu items (e.g. Home, Your account, Sign out); the landmark keeps its English name in Welsh (OQ 5)
    menuItems: (): Locator => this.page.getByRole('region', { name: 'Service information' }).getByRole('listitem'),
    // GOV.UK service navigation "Menu" button; only shown on narrow screens
    menuButton: (): Locator => this.page.locator('.govuk-service-navigation__toggle')
  };

  public readonly common = {
    backLink: (): Locator => this.page.getByTestId('app-page-navigation-back-link'),
    saveAndContinueButton: (): Locator => this.page.getByRole('button', { name: 'Save and continue' }),
    phaseBanner: (): Locator => this.page.locator('.govuk-phase-banner'),
    workflowPageCaption: (): Locator => this.page.locator('.govuk-caption-l').filter({ hasText: 'New catch record' }),
    // These test ids are positional: "-current" is the language shown as plain text and "-link" is the other
    // language. In Welsh, languageEnglish() reads "Cymraeg" and languageCymraeg() is the "English" link
    languageEnglish: (): Locator => this.page.getByTestId('app-page-navigation-language-current'),
    languageCymraeg: (): Locator => this.page.getByTestId('app-page-navigation-language-link'),
    // The "Language switcher" navigation landmark ("Newid iaith" in Welsh)
    languageSwitcher: (): Locator => this.page.getByTestId('app-page-navigation-language'),
    // "English" then "Cymraeg" in both languages; the "|" divider is aria-hidden so it is not included
    languageSwitcherItems: (): Locator => this.page.getByTestId('app-page-navigation-language').getByRole('listitem'),
    skipLink: (): Locator => this.page.locator('.govuk-skip-link'),
    mainHeading: (): Locator => this.page.getByRole('main').getByRole('heading', { level: 1 }),
    errorSummary: (): Locator => this.page.locator('.govuk-error-summary'),
    errorMessage: (): Locator => this.page.locator('.govuk-error-message')
  };

  public readonly footer = {
    footerMeta: (): Locator => this.page.locator('.govuk-footer__meta'),
    licenceLink: (): Locator => this.page.getByRole('link', { name: 'Open Government Licence v3.0' }),
    copyrightLink: (): Locator => this.page.getByRole('link', { name: 'Crown copyright' }),
    feedbackLink: (): Locator => this.page.getByRole('link', { name: 'Feedback' }),
    privacyPolicyLink: (): Locator => this.page.getByRole('link', { name: 'Privacy policy' }),
    accessibilityStatementLink: (): Locator => this.page.getByRole('link', { name: 'Accessibility Statement' }),
    supportLinksHeading: (): Locator => this.page.getByRole('contentinfo').getByRole('heading', { level: 2 }),
    link: (name: string): Locator => this.page.getByRole('contentinfo').getByRole('link', { name, exact: true })
  };

  async switchToWelsh() {
    await this.common.languageCymraeg().click();
    await expect(this.htmlRoot()).toHaveAttribute('lang', 'cy');
  }

  async switchToEnglish() {
    await this.common.languageSwitcher().getByRole('link', { name: 'English', exact: true }).click();
    await expect(this.htmlRoot()).toHaveAttribute('lang', 'en');
  }

  // Sets the lang cookie back to English, e.g. before clean-up that matches English page text
  async resetLanguageToEnglish() {
    await this.goto('/?lang=en');
    await expect(this.htmlRoot()).toHaveAttribute('lang', 'en');
  }

  // The lang cookie is HttpOnly, so it is read from the browser context rather than document.cookie
  async languageCookie(): Promise<Cookie | undefined> {
    return (await this.page.context().cookies()).find(({ name }) => name === 'lang');
  }

  // Cookies a browser keeps after it is closed; session cookies have expires -1
  async persistentCookies(): Promise<Cookie[]> {
    return (await this.page.context().cookies()).filter(({ expires }) => expires > 0);
  }

  async goto(url: string) {
    const maxAttempts = 4;
    for (let attempt = 1; ; attempt++) {
      try {
        await this.page.goto(url, { waitUntil: 'load' });
        return;
      } catch (error) {
        // The test environment's DNS intermittently fails to resolve; retry with a growing back-off
        const isDnsFailure = error instanceof Error && error.message.includes('ERR_NAME_NOT_RESOLVED');
        if (!isDnsFailure || attempt === maxAttempts) {
          throw error;
        }
        await this.page.waitForTimeout(attempt * 3_000);
      }
    }
  }

  async goBack() {
    await this.page.goBack();
  }

  async reload() {
    await this.page.reload();
  }

  async resizeViewportAndReload(width: number, height: number) {
    await this.page.setViewportSize({ width, height });
    await this.page.reload();
  }

  public readonly htmlRoot = (): Locator => this.page.locator('html');

  async userFacingText(): Promise<string> {
    return this.page.locator('body').innerText();
  }

  async pressKey(key: string) {
    await this.page.keyboard.press(key);
  }

  async tabUntilFocused(target: Locator, maxTabs = 20) {
    const tabKey = this.page.context().browser()?.browserType().name() === 'webkit' ? 'Alt+Tab' : 'Tab';
    for (let tab = 0; tab < maxTabs && !(await target.evaluate((el) => el === document.activeElement)); tab++) {
      await this.pressKey(tabKey);
    }
    await expect(target).toBeFocused();
  }

  async acceptCookies() {
    const acceptButton = this.page.getByRole('button', { name: 'Accept additional cookies' });
    try {
      await acceptButton.click({ timeout: 3000 });
    } catch (error) {
      // The banner is only shown on a first visit, so a timeout means there is nothing to accept
      if (!(error instanceof errors.TimeoutError)) {
        throw error;
      }
    }
  }

  async clickSaveAndContinue() {
    await this.common.saveAndContinueButton().click();
  }

  async expectTitle(title: string) {
    await this.page.waitForLoadState('domcontentloaded');
    await expect(this.page).toHaveTitle(title);
  }

  async expectUrl(url: string | RegExp) {
    await expect(this.page).toHaveURL(url);
  }
}

export abstract class DateInputPage extends BasePage {
  public readonly dayInput = (): Locator => this.page.getByLabel('Day');
  public readonly monthInput = (): Locator => this.page.getByLabel('Month');
  public readonly yearInput = (): Locator => this.page.getByLabel('Year');
  public readonly errorSummary = (): Locator => this.page.getByRole('alert');
  public readonly errorSummaryLink = (): Locator => this.errorSummary().getByRole('link');
  // Language-neutral locators for checking translated copy: "Day", "Month", "Year" in English
  public readonly dateInputLabels = (): Locator => this.page.locator('.govuk-date-input__label');
  public readonly submitButton = (): Locator => this.page.getByRole('main').getByRole('button');

  async enterDate(day: string, month: string, year: string) {
    await this.dayInput().fill(day);
    await this.monthInput().fill(month);
    await this.yearInput().fill(year);
  }

  async enterDateFrom(date: Date) {
    await this.enterDate(String(date.getDate()), String(date.getMonth() + 1), String(date.getFullYear()));
  }
}

export abstract class PortSelectionPage extends BasePage {
  public readonly portRadio = (portName: string): Locator => this.page.getByLabel(portName);
  public readonly addPortButton = (): Locator => this.page.getByRole('button', { name: 'Add port' });

  async selectPort(portName: string) {
    await this.portRadio(portName).click();
  }

  async clickAddPort() {
    await this.addPortButton().click();
  }
}
