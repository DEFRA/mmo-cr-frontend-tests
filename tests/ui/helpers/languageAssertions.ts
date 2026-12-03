/**
 * Check Welsh translations and shared language-switching components.
 *
 * @author Hemasrivani07
 * @since 2026-12-03
 */
import { expect, test, type Locator } from '@playwright/test';
import { type BasePage } from '../../../pages/basePage';

export type LanguageCode = 'en' | 'cy';
type PageCopy = { code: LanguageCode; title: string; heading?: string };
type WelshPageCopy = { title: string; heading: string; hasBackLink: boolean };
type LanguageScenario = {
  language: string;
  code: LanguageCode;
  otherCode: LanguageCode;
  homePageTitle: string;
  notFound: { title: string; message: string };
  cookies: { title: string; heading: string; purpose: string; expiry: string };
};

const languageNames = { en: 'English', cy: 'Cymraeg' };
const languageSwitcherName = { en: 'Language switcher', cy: 'Newid iaith' };
const homePageTitle = {
  en: 'How to record your catch | Record your catch',
  cy: 'Sut i gofnodi eich dalfa | Cofnodi eich dalfa'
};
const welshHomePageHeading = 'Sut i gofnodi eich dalfa';
const welshSignIn = { title: 'Mewngofnodi | Cofnodi eich dalfa', heading: 'Mewngofnodi' };
const welshPrivacyNotice = {
  title: 'Hysbysiad preifatrwydd | Cofnodi eich dalfa',
  heading: 'Hysbysiad preifatrwydd',
  footerLink: 'Polisi preifatrwydd'
};
const cookiesPageCopy = {
  en: { title: 'Cookies | Record your catch', heading: 'Cookies' },
  cy: { title: 'Cwcis | Cofnodi eich dalfa', heading: 'Cwcis' }
};
const missingPagePath = '/this-page-does-not-exist';
const notFoundHeading = '404';
const notFoundCopy = {
  en: { title: 'Page not found | Record your catch', message: 'Page not found' },
  cy: { title: "Heb ddod o hyd i'r dudalen | Cofnodi eich dalfa", message: "Heb ddod o hyd i'r dudalen" }
};

export const languageScenarios: LanguageScenario[] = [
  {
    language: 'English',
    code: 'en',
    otherCode: 'cy',
    homePageTitle: homePageTitle.en,
    notFound: notFoundCopy.en,
    cookies: {
      ...cookiesPageCopy.en,
      purpose: 'Remembers the language you have chosen for this service.',
      expiry: '1 year'
    }
  },
  {
    language: 'Welsh',
    code: 'cy',
    otherCode: 'en',
    homePageTitle: homePageTitle.cy,
    notFound: notFoundCopy.cy,
    cookies: {
      ...cookiesPageCopy.cy,
      purpose: 'Yn cofio’r iaith rydych wedi’i dewis ar gyfer y gwasanaeth hwn.',
      expiry: '1 flwyddyn'
    }
  }
];

export const welshPages: (WelshPageCopy & { name: string; path: string })[] = [
  { name: 'home page', path: '/', title: homePageTitle.cy, heading: welshHomePageHeading, hasBackLink: true },
  { name: 'sign-in page', path: '/sign-in', ...welshSignIn, hasBackLink: true },
  { name: 'cookies page', path: '/cookies', ...cookiesPageCopy.cy, hasBackLink: true },
  { name: 'privacy notice', path: '/privacy-notice', ...welshPrivacyNotice, hasBackLink: true },
  {
    name: 'page not found screen',
    path: missingPagePath,
    title: notFoundCopy.cy.title,
    heading: notFoundHeading,
    hasBackLink: false
  }
];

export const translationCopy = {
  homePageTitle,
  welshHomePageHeading,
  welshSignIn,
  welshPrivacyNotice,
  cookiesPageCopy,
  missingPagePath,
  notFoundHeading,
  notFoundCopy,
  welshRecordsPage: {
    title: 'Eich cofnodion dalfa | Cofnodi eich dalfa',
    menuItems: ['Hafan', 'Eich cyfrif', 'Allgofnodi']
  },
  welshDateInputLabels: ['Diwrnod', 'Mis', 'Blwyddyn'],
  welshWarningText: 'Mae angen i chi greu cofnod dalfa o fewn 24 awr ar ôl glanio eich dalfa.',
  // Only the displayed format is checked, not the actual date or the test runner's time zone.
  welshRecordsListDate: /\b\d{1,2} (Ion|Chw(?:ef?)?|Maw|Ebr|Mai|Meh|Gor(?:ff?)?|Awst?|Medi?|Hyd|Tach|Rhag)\.? \d{4}\b/,
  welshPagination: { next: 'Nesaf', resultsPrefix: 'Yn dangos' },
  welshMenuButton: 'Dewislen',
  welshSpeciesSearch: {
    placeholder: 'Dechreuwch deipio i ddangos y rhestr',
    resultsAvailable: /ar gael/,
    noResults: 'Dim canlyniadau chwilio'
  },
  welshMap: {
    name: 'Map ardaloedd ystadegol. Dewiswch ardal ar y map.',
    hint: 'Dewiswch un o’r codau ardal a ddangosir neu dewiswch Arall.',
    zoomIn: 'Chwyddo i mewn',
    zoomOut: 'Chwyddo allan',
    errorPrefix: 'Gwall:',
    errorMessage: 'Nid oedd modd llwytho’r map'
  }
};

const welshSharedComponents = {
  skipLink: "Neidio i'r prif gynnwys",
  serviceName: 'Cofnodi eich dalfa',
  phaseBanner: 'Mae hwn yn wasanaeth newydd',
  backLink: 'Yn ôl',
  footerHeading: 'Dolenni cymorth',
  footerLinks: [
    'Adborth',
    'Polisi preifatrwydd',
    'Datganiad hygyrchedd',
    'Drwydded Llywodraeth Agored v3.0',
    '© Hawlfraint y Goron'
  ]
};

// Missing catalogue keys and parameters can appear as raw text instead of translated content.
const unfilledPlaceholder = /\{\{\s*\w+\s*\}\}/;
const rawTranslationKeys = (text: string): string[] =>
  (text.match(/\b[a-z][a-zA-Z0-9]*(?:\.[a-zA-Z0-9]+)+\b/g) ?? []).filter((token) => /[A-Z]/.test(token));

export const expectNoBrokenTranslations = async (servicePage: BasePage) => {
  const text = await servicePage.userFacingText();
  expect(rawTranslationKeys(text)).toEqual([]);
  expect(text).not.toMatch(unfilledPlaceholder);
};

// The current language is plain text; the other is a link in the same switcher.
export const expectLanguageSwitcher = async (servicePage: BasePage, current: LanguageCode) => {
  const other = current === 'en' ? 'cy' : 'en';
  await expect(servicePage.common.languageSwitcher()).toHaveAccessibleName(languageSwitcherName[current]);
  await expect(servicePage.common.languageSwitcherItems()).toHaveText([languageNames.en, languageNames.cy]);
  await expect(servicePage.common.languageEnglish()).toHaveText(languageNames[current]);
  await expect(servicePage.common.languageEnglish()).not.toHaveRole('link');
  await expect(servicePage.common.languageCymraeg()).toHaveText(languageNames[other]);
  await expect(servicePage.common.languageCymraeg()).toHaveRole('link');
};

export const expectWelshHeader = async (servicePage: BasePage) => {
  await expect(servicePage.common.skipLink()).toHaveText(welshSharedComponents.skipLink);
  await expect(servicePage.header.serviceName()).toHaveText(welshSharedComponents.serviceName);
  await expect(servicePage.common.phaseBanner()).toContainText(welshSharedComponents.phaseBanner);
  await expectLanguageSwitcher(servicePage, 'cy');
};

export const expectWelshBackLink = async (servicePage: BasePage) => {
  await expect(servicePage.common.backLink()).toHaveText(welshSharedComponents.backLink);
};

export const expectWelshFooter = async (servicePage: BasePage) => {
  await expect(servicePage.footer.supportLinksHeading()).toHaveText(welshSharedComponents.footerHeading);
  for (const linkName of welshSharedComponents.footerLinks) {
    await expect(servicePage.footer.link(linkName)).toBeVisible();
  }
};

export const expectWelshSharedComponents = async (servicePage: BasePage) => {
  await expect(servicePage.htmlRoot()).toHaveAttribute('lang', 'cy');
  await expectWelshHeader(servicePage);
  if (await servicePage.common.backLink().isVisible()) {
    await expectWelshBackLink(servicePage);
  }
  await expectWelshFooter(servicePage);
  await expectNoBrokenTranslations(servicePage);
};

const expectTranslatedItems = (englishItems: string[], welshItems: string[]) => {
  expect(englishItems.length).toBeGreaterThan(0);
  expect(welshItems).toHaveLength(englishItems.length);
  for (const [index, englishItem] of englishItems.entries()) {
    expect(welshItems[index]).not.toBe(englishItem);
  }
};

const visibleTexts = async (items: Locator): Promise<string[]> =>
  (await items.allInnerTexts()).map((text) => text.trim());

export const selectLanguage = async (servicePage: BasePage, code: LanguageCode) => {
  await test.step(`I select "${languageNames[code]}"`, () =>
    code === 'cy' ? servicePage.switchToWelsh() : servicePage.switchToEnglish());
};

export const openInWelsh = async (servicePage: BasePage, path: string) => {
  await test.step(`I open "${path}"`, () => servicePage.goto(path));
  await selectLanguage(servicePage, 'cy');
};

export const openHomeInLanguage = async (servicePage: BasePage, code: LanguageCode) => {
  await test.step(`I have chosen ${languageNames[code]} on the home page`, async () => {
    await servicePage.goto('/');
    if (code === 'cy') await servicePage.switchToWelsh();
  });
};

export const checkWelshLabels = async (servicePage: BasePage, labels: Locator, name: string) => {
  const englishLabels = await visibleTexts(labels);
  await selectLanguage(servicePage, 'cy');
  await test.step(`The ${name} are shown in Welsh`, async () => {
    expectTranslatedItems(englishLabels, await visibleTexts(labels));
  });
};

export const expectAnnouncement = async (messages: Locator, expected: string | RegExp) => {
  await expect.poll(async () => (await messages.allTextContents()).join(' ')).toMatch(expected);
};

export const expectPageInLanguage = async (servicePage: BasePage, { code, title, heading }: PageCopy) => {
  await test.step(`The page is shown in ${languageNames[code]}`, async () => {
    await servicePage.expectTitle(title);
    if (heading) await expect(servicePage.common.mainHeading()).toHaveText(heading);
    await expectLanguageSwitcher(servicePage, code);
  });
  await test.step(`Screen readers use the ${languageNames[code]} page language`, () =>
    expect(servicePage.htmlRoot()).toHaveAttribute('lang', code));
};

export const expectWelshPublicPage = async (servicePage: BasePage, copy: WelshPageCopy) => {
  await expectPageInLanguage(servicePage, { code: 'cy', title: copy.title, heading: copy.heading });
  await test.step('The skip link, service name, phase banner and language switcher are shown in Welsh', () =>
    expectWelshHeader(servicePage));
  if (copy.hasBackLink) {
    await test.step('The back link is shown in Welsh', () => expectWelshBackLink(servicePage));
  }
  await test.step('The footer is shown in Welsh', () => expectWelshFooter(servicePage));
  await test.step('No raw translation key or unfilled placeholder is shown', () =>
    expectNoBrokenTranslations(servicePage));
};

export const checkWelshPage = async (servicePage: BasePage, pageName: string, open: () => Promise<unknown>) => {
  await test.step(`I open the ${pageName}`, open);
  const englishTitle = await servicePage.page.title();
  const englishHeading = (await servicePage.common.mainHeading().innerText()).trim();

  await test.step(`I select "Cymraeg" on the ${pageName}`, () => servicePage.switchToWelsh());
  await test.step(`The page title and heading are translated on the ${pageName}`, async () => {
    await expect(servicePage.page).not.toHaveTitle(englishTitle);
    await expect(servicePage.common.mainHeading()).not.toHaveText(englishHeading);
  });
  await test.step(`Shared components are shown in Welsh on the ${pageName}`, () =>
    expectWelshSharedComponents(servicePage));
  await test.step(`I select "English" on the ${pageName} to continue the journey`, () => servicePage.switchToEnglish());
};
