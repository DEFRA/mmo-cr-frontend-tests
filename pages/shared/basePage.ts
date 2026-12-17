import AxeBuilder from '@axe-core/playwright';
import { errors, expect, type Locator, type Page } from '@playwright/test';
import { type AppLanguage, defaultTestI18n, type TestI18n } from '../../utils/i18n';
import { retryOnDnsFailure } from '../../utils/retry';

export const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Provide shared page-object functionality.
 * Includes common navigation, layout, language-switching, date-input and port-selection helpers.
 *
 * @author Randhir Patel
 * @since 2026-08-27
 */
export abstract class BasePage {
  readonly page: Page;
  protected readonly i18n: TestI18n;

  constructor(page: Page, i18n: TestI18n = defaultTestI18n) {
    this.page = page;
    this.i18n = i18n;
  }

  protected get t(): TestI18n['t'] {
    return this.i18n.t;
  }

  // Must be unique to the page so expectOnPage() proves which page is shown
  public abstract readonly pageHeading: () => Locator;

  public readonly header = {
    govukHeader: (): Locator => this.page.locator('.govuk-header.app-header'),
    homeLink: (): Locator => this.page.getByRole('link', { name: this.t('header.home'), exact: true }),
    accountLink: (): Locator => this.page.getByRole('link', { name: this.t('header.yourAccount'), exact: true }),
    serviceNavigation: (): Locator => this.page.getByRole('region', { name: this.t('header.serviceInformation') }),
    // Shown on journey pages such as /select-vessel and on /records; not shown on /check-answers (OQ-7)
    signOutButton: (): Locator =>
      this.page
        .getByRole('region', { name: this.t('header.serviceInformation') })
        .getByRole('button', { name: this.t('header.signOut') })
  };

  public readonly common = {
    backLink: (): Locator => this.page.getByTestId('app-page-navigation-back-link'),
    saveAndContinueButton: (): Locator => this.page.getByRole('button', { name: this.t('common.saveAndContinue') }),
    phaseBanner: (): Locator => this.page.locator('.govuk-phase-banner'),
    phaseBannerFeedbackLink: (): Locator =>
      this.common.phaseBanner().getByRole('link', { name: this.t('signIn.feedbackLink') }),
    workflowPageCaption: (): Locator =>
      this.page.locator('.govuk-caption-l').filter({ hasText: this.t('common.newCatchRecordCaption') }),
    languageEnglish: (): Locator => this.page.getByTestId('app-page-navigation-language-current'),
    languageToggleLink: (): Locator => this.page.getByTestId('app-page-navigation-language-link'),
    languageCymraeg: (): Locator => this.common.languageToggleLink(),
    errorSummary: (): Locator => this.page.locator('.govuk-error-summary'),
    errorMessage: (): Locator => this.page.locator('.govuk-error-message')
  };

  public readonly mainContent = (): Locator => this.page.locator('main');
  public readonly phaseBanner = (): Locator => this.common.phaseBanner();
  public readonly hint = (): Locator => this.page.locator('.govuk-hint');
  public readonly errorSummary = (): Locator => this.common.errorSummary();
  public readonly errorMessage = (): Locator => this.common.errorMessage();
  public readonly errorSummaryLinks = (): Locator => this.errorSummary().locator('.govuk-error-summary__list a');

  public readonly footer = {
    footerMeta: (): Locator => this.page.locator('.govuk-footer__meta'),
    licenceLink: (): Locator =>
      this.page.getByRole('contentinfo').getByRole('link', { name: this.t('footer.licence') }),
    copyrightLink: (): Locator =>
      this.page.getByRole('contentinfo').getByRole('link', { name: this.t('footer.copyright') }),
    feedbackLink: (): Locator =>
      this.page.getByRole('contentinfo').getByRole('link', { name: this.t('footer.feedback') }),
    privacyPolicyLink: (): Locator =>
      this.page.getByRole('contentinfo').getByRole('link', { name: this.t('footer.privacyPolicy') }),
    accessibilityStatementLink: (): Locator =>
      this.page.getByRole('contentinfo').getByRole('link', { name: this.t('footer.accessibilityStatement') }),
    cookiesLink: (): Locator => this.page.getByRole('contentinfo').getByRole('link', { name: this.t('footer.cookies') })
  };

  async goto(url: string) {
    await retryOnDnsFailure(() => this.page.goto(url, { waitUntil: 'load' }));
  }

  async goBack() {
    await this.page.goBack();
  }

  async goForward() {
    await this.page.goForward();
  }

  async reload() {
    await this.page.reload();
  }

  async setViewportSize(width: number, height: number) {
    await this.page.setViewportSize({ width, height });
  }

  async setMobileViewport(width = 320, height = 568) {
    await this.setViewportSize(width, height);
  }

  async expectNoHorizontalOverflow() {
    const hasHorizontalOverflow = await this.page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasHorizontalOverflow, 'Page should not overflow horizontally').toBe(false);
  }

  public readonly htmlRoot = (): Locator => this.page.locator('html');
  public readonly mainHeading = (): Locator => this.page.getByRole('heading', { level: 1 });

  async expectLanguage(language: AppLanguage): Promise<void> {
    await expect(this.htmlRoot(), `HTML lang attribute to be ${language}`).toHaveAttribute('lang', language);
  }

  private async switchLanguage(language: AppLanguage): Promise<void> {
    await this.common.languageToggleLink().click();
    await this.i18n.setLanguage(language);
    await this.expectLanguage(language);
  }

  async switchToWelsh(): Promise<void> {
    await this.switchLanguage('cy');
  }

  async switchToEnglish(): Promise<void> {
    await this.switchLanguage('en');
  }

  async pressKey(key: string) {
    await this.page.keyboard.press(key);
  }

  async tabUntilFocused(target: Locator, maxTabs = 20) {
    const tabKey = this.page.context().browser()?.browserType().name() === 'webkit' ? 'Alt+Tab' : 'Tab';
    for (let tab = 0; tab < maxTabs && !(await target.evaluate((el) => el === document.activeElement)); tab++) {
      await this.pressKey(tabKey);
    }
    await expect(target, 'Target to be focused').toBeFocused();
  }

  async acceptCookies() {
    const acceptButton = this.page.getByRole('button', { name: this.t('common.acceptAdditionalCookies') });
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

  protected summaryRowIn(scope: Locator, key: string | RegExp): Locator {
    return scope
      .locator('.govuk-summary-list__row')
      .filter({ has: this.page.locator('.govuk-summary-list__key', { hasText: key }) });
  }

  protected summaryValueIn(scope: Locator, key: string | RegExp): Locator {
    return this.summaryRowIn(scope, key).locator('.govuk-summary-list__value');
  }

  protected async textOf(locator: Locator): Promise<string> {
    return (await locator.textContent())?.trim() ?? '';
  }

  protected checkboxConditionalByCode(code: string): Locator {
    return this.page.locator(
      `.govuk-checkboxes__item:has(label:has-text("(${code})")) + .govuk-checkboxes__conditional`
    );
  }

  protected async fillAndWaitForOption(
    input: Locator,
    value: string,
    expectedOption: Locator,
    message: string
  ): Promise<void> {
    await expect(async () => {
      await input.fill('');
      await input.fill(value);
      await expect(expectedOption, message).toBeVisible({ timeout: 2500 });
    }).toPass({ timeout: 15_000 });
  }

  async expectTitle(title: string | RegExp) {
    await expect(this.page, `Page to have title ${title}`).toHaveTitle(title);
  }

  /** HTTP status of the link's destination after redirects; used for external links that cannot be page objects. */
  async linkDestinationStatus(link: Locator): Promise<number> {
    const href = await link.getAttribute('href');
    if (!href) throw new Error('Link has no href');
    const response = await this.page.request.get(new URL(href, this.page.url()).toString());
    return response.status();
  }

  protected async downloadAndWait(trigger: Locator) {
    const [download] = await Promise.all([this.page.waitForEvent('download'), trigger.click()]);
    return download;
  }

  async expectOnPage() {
    await expect(this.pageHeading(), `${this.constructor.name} heading to be visible`).toBeVisible();
  }

  /**
   * Assert the current page has no WCAG 2.2 AA accessibility violations.
   */
  async expectNoAccessibilityViolations(options: { exclude?: string[] } = {}) {
    let builder = new AxeBuilder({ page: this.page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']);
    for (const selector of options.exclude ?? []) {
      builder = builder.exclude(selector);
    }
    const results = await builder.analyze();
    expect(results.violations, 'Expected no WCAG 2.2 AA accessibility violations').toEqual([]);
  }
}

export abstract class DateInputPage extends BasePage {
  public readonly dayInput = (): Locator => this.page.getByLabel(this.t('common.day'));
  public readonly monthInput = (): Locator => this.page.getByLabel(this.t('common.month'));
  public readonly yearInput = (): Locator => this.page.getByLabel(this.t('common.year'));
  public override readonly errorSummary = (): Locator => this.page.getByRole('alert');
  public readonly errorSummaryLink = (): Locator => this.errorSummary().getByRole('link');

  async enterDate(day: string, month: string, year: string) {
    await this.dayInput().fill(day);
    await this.monthInput().fill(month);
    await this.yearInput().fill(year);
  }

  async enterDateFrom(date: Date) {
    await this.enterDate(String(date.getDate()), String(date.getMonth() + 1), String(date.getFullYear()));
  }
}

/**
 * Shared Yes/No radio selection base for binary journey screens.
 */
export abstract class YesNoPage extends BasePage {
  protected get yesLabel(): string {
    return this.t('common.yes');
  }

  protected get noLabel(): string {
    return this.t('common.no');
  }

  public readonly yesRadio = (): Locator => this.page.getByLabel(this.yesLabel, { exact: true });
  public readonly noRadio = (): Locator => this.page.getByLabel(this.noLabel, { exact: true });

  protected async selectYesNo(yes: boolean): Promise<void> {
    await (yes ? this.yesRadio() : this.noRadio()).check();
  }
}

/**
 * Shared multi-checkbox removal screen for saved account favourites.
 */
export abstract class RemoveSelectionPage extends BasePage {
  public readonly continueButton = (): Locator =>
    this.page.getByRole('button', { name: this.t('common.continue'), exact: true });

  public readonly allCheckboxes = (): Locator => this.page.locator('main').getByRole('checkbox');

  protected abstract itemCheckbox(name: string): Locator;

  protected async checkItems(...names: string[]): Promise<void> {
    for (const name of names) {
      const checkboxes = this.itemCheckbox(name);
      await expect(checkboxes.first(), `Checkbox for "${name}" to be visible`).toBeVisible();
      const count = await checkboxes.count();
      for (let index = 0; index < count; index++) {
        await checkboxes.nth(index).check();
      }
    }
  }

  async checkAllItems(): Promise<number> {
    const checkboxes = this.allCheckboxes();
    const count = await checkboxes.count();
    for (let index = 0; index < count; index++) {
      await checkboxes.nth(index).check();
    }
    return count;
  }

  async clickContinue(): Promise<void> {
    await this.continueButton().click();
  }
}

/**
 * Choose a saved port on the departure-port and return-port screens, or add another port.
 *
 * @author Randhir Patel
 * @since 2026-10-05
 */
export abstract class PortSelectionPage extends BasePage {
  public readonly portRadio = (portName: string): Locator => this.page.getByLabel(portName);
  public readonly portRadios = (): Locator => this.page.getByRole('radio');
  public readonly checkedPortRadios = (): Locator => this.page.getByRole('radio', { checked: true });
  public readonly addPortLink = (): Locator => this.page.getByRole('link', { name: this.t('common.addPort') });
  public readonly portLabels = (): Locator => this.page.locator('.govuk-radios__label');

  async getPortOptionNames(): Promise<string[]> {
    return (await this.portLabels().allInnerTexts()).map((name) => name.trim());
  }

  async selectPort(portName: string) {
    await this.portRadio(portName).check();
  }

  async clickAddPort() {
    await this.addPortLink().click();
  }

  // True when the top of the Add port link is at or below the bottom of the last port radio
  async isAddPortLinkBelowPortOptions(): Promise<boolean> {
    const [lastPortRadioBox, addPortLinkBox] = await Promise.all([
      this.portRadios().last().boundingBox(),
      this.addPortLink().boundingBox()
    ]);
    if (!lastPortRadioBox || !addPortLinkBox) return false;
    return addPortLinkBox.y >= lastPortRadioBox.y + lastPortRadioBox.height;
  }
}
