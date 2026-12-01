# CRAR-433: Welsh language translation (Cymraeg)

| Field   | Value            |
| ------- | ---------------- |
| Status  | Implemented      |
| Ticket  | CRAR-433         |
| Author  | Randhir Patel    |
| Created | 2026-12-01       |
| Feature | `@welshLanguage` |
| Type    | UI (`tests/ui`)  |

## Source

User requests on branch `feature/CRAR-433_language-translation`:

- "we have test the welsh translation can yoy help me"
- "updat the branch name fist then implement but i want use some libraries to test those"
- "i118" (use `i18next` for internationalisation / bilingual `en` & `cy` resource testing)

Existing blocked repository items:

- [tests/ui/e2e/welshLanguage.spec.ts](../tests/ui/e2e/welshLanguage.spec.ts) (`UAT-31`, `OQ-11`: `/records?lang=cy` returned HTTP 400 and no Welsh copy was available for the journey pages)
- [tests/ui/port-selection/addPortFunctionality.spec.ts](../tests/ui/port-selection/addPortFunctionality.spec.ts) (`OQ-9`: Welsh copy not available on `Select the port you set off from` and `Select the port you returned to`)

## Analysis

- **Existing coverage:**
  - [tests/ui/homePage.spec.ts](../tests/ui/homePage.spec.ts) verifies visibility of the language switcher (`homePage.languageSwitcher.container()`, `english()`, `welsh()`) on the English home page only; it does not click `Cymraeg` or verify Welsh copy.
  - [tests/ui/e2e/welshLanguage.spec.ts](../tests/ui/e2e/welshLanguage.spec.ts) has a `test.fixme` stub (`Use service in Welsh`, `@welshLanguage`, `UAT-31`).
  - [tests/ui/port-selection/addPortFunctionality.spec.ts](../tests/ui/port-selection/addPortFunctionality.spec.ts) has two `test.fixme` tests in `welshScenarios` (`Select the port you set off from` and `Select the port you returned to` in Welsh).
  - [pages/shared/basePage.ts](../pages/shared/basePage.ts) defines `common.languageEnglish()` (`app-page-navigation-language-current`) and `common.languageCymraeg()` (`app-page-navigation-language-link`), and [pages/account/sign-in.page.ts](../pages/account/sign-in.page.ts) defines `englishLabel()` and `cymraegLink()`, while all page headings, buttons, labels, summary keys, and error messages across `pages/` and `test-data/testData.ts` are currently hardcoded in English.
  - Reference sibling repo `mmo-cr-android-test` (`test/data/translations.ts`, `test/features/welshTranslation.feature`) tests Welsh using an `en`/`cy` translation catalog, though several English web strings differ from Android (e.g. web `CheckAnswersPage` uses `'Check your details'` vs Android `'Check your catch record'`), so web Welsh strings must be verified directly against the live web frontend or approved web translation files.
- **AC issues:**
  - Formal CRAR-433 Gherkin / acceptance criteria and approved web Welsh (`cy`) copy have not yet been supplied, and `mmo-cr-external-frontend.test.cdp-int.defra.cloud` / `dev` did not resolve from this machine (Defra VPN disconnected), so all Welsh copy and `?lang=cy` routing on `/records` and journey pages remain `UNVERIFIED`.
  - Branch name `feature/CRAR-433-language-translation` was renamed to `feature/CRAR-433_language-translation` to match `.github/workflows/check-pull-request.yml`.
- **Accessibility issues:**
  - Switching to `Cymraeg` must update `<html lang="cy">` (`htmlRoot()`) and pass `@axe-core/playwright` WCAG 2.2 AA checks (`expectNoAccessibilityViolations()`), including `html-has-lang` / `html-lang-valid`.
  - Switching back to `English` must restore `<html lang="en">`.
- **Out of scope:**
  - Exhaustive spellcheck or grammar verification of Welsh copy (unless a Welsh dictionary library such as `nspell` + `dictionary-cy` or `eld`/`franc` is added later).
  - Reference data names from the API (vessel names, GB port names, FAO species names/codes) unless the web backend explicitly localises them.

## Scenarios

```gherkin
Feature: Welsh Language (Cymraeg)

  Scenario: Switch between English and Welsh on the home and sign-in pages
    Given I am on the home page
    When I change the service language to Welsh
    Then the page language should be Welsh
    And the home page should be displayed in Welsh
    And the Welsh home page should meet WCAG 2.2 AA accessibility standards
    When I navigate to the sign-in page
    Then the sign-in page should be displayed in Welsh
    When I change the service language to English
    Then the page language should be English
    And the sign-in page should be displayed in English

  Scenario: Displays Welsh inline validation errors on the sign-in screen
    Given I am on the sign-in screen in Welsh
    When I attempt to sign in without entering credentials
    Then Welsh sign-in validation errors should be displayed

  Scenario: Use service in Welsh
    Given I am signed in
    When I change the service language to Welsh
    Then the service should be displayed in Welsh
    And I should be able to complete the catch-recording journey in Welsh

  Scenario Outline: The "<portScreen>" screen is displayed in Welsh
    Given "<firstPort>" and "<secondPort>" are ports I have previously used
    And "<thirdPort>" is not a port I have previously used
    And I am on the "<portScreen>" screen of a new same-day catch record for "<vessel>"
    When I select "Cymraeg"
    Then the "<portScreen>" screen is displayed in Welsh
    And "<firstPort>" and "<secondPort>" are still displayed as port options

    Examples:
      | portScreen                       |
      | Select the port you set off from |
      | Select the port you returned to  |
```

## Target files

| File                                                   | New / Update | Purpose                                                                                               |
| ------------------------------------------------------ | ------------ | ----------------------------------------------------------------------------------------------------- |
| `package.json`                                         | Update       | Add `i18next` (`^27.2.10`) dependency                                                                 |
| `package-lock.json`                                    | Update       | Lockfile update for `i18next`                                                                         |
| `locales/en.ts`                                        | New          | Typed English (`en`) UI copy resource bundle for `i18next`                                            |
| `locales/cy.ts`                                        | New          | Typed Welsh (`cy`) UI copy resource bundle for `i18next` (once verified on live web app)              |
| `utils/i18n.ts`                                        | New          | Isolated per-test `i18next` instance factory, `AppLanguage` type (`'en' \| 'cy'`), typed `t()` helper |
| `tsconfig.json`                                        | Update       | Include `locales/**/*.ts` in compilation                                                              |
| `fixtures/commonfixture.ts`                            | Update       | Add `language` option (`'en'` default) and `i18n` test-scoped fixture passed into all page objects    |
| `pages/shared/basePage.ts`                             | Update       | Wire `i18n`, add `switchToWelsh()` / `switchToEnglish()` / `expectLanguage()`, localise common UI     |
| `pages/account/homePage.ts`                            | Update       | Resolve home page headings, links and buttons via `this.t(...)`                                       |
| `pages/account/sign-in.page.ts`                        | Update       | Resolve sign-in headings, labels, buttons and language links via `this.t(...)`                        |
| `pages/account/accountPage.ts`                         | Update       | Resolve account headings, summary keys and links via `this.t(...)`                                    |
| `pages/records/recordsPage.ts`                         | Update       | Resolve records heading, table name, draft status and buttons via `this.t(...)`                       |
| `pages/records/checkAnswersPage.ts`                    | Update       | Resolve review headings, change links, not-landed key and submit button via `this.t(...)`             |
| `pages/records/confirmationPage.ts`                    | Update       | Resolve confirmation heading via `this.t(...)`                                                        |
| `pages/records/draftRecordPage.ts`                     | Update       | Resolve draft heading and radio labels via `this.t(...)`                                              |
| `pages/records/submittedRecordPage.ts`                 | Update       | Resolve submitted record heading and buttons via `this.t(...)`                                        |
| `pages/trip/selectVesselPage.ts`                       | Update       | Resolve vessel heading via `this.t(...)`                                                              |
| `pages/trip/tripDatePage.ts`                           | Update       | Resolve trip-date heading and Yes/No labels via `this.t(...)`                                         |
| `pages/trip/tripDepartureDatePage.ts`                  | Update       | Resolve departure-date heading (plus `DateInputPage` Day/Month/Year) via `this.t(...)`                |
| `pages/trip/tripReturnDatePage.ts`                     | Update       | Resolve return-date heading via `this.t(...)`                                                         |
| `pages/ports/departurePortPage.ts`                     | Update       | Resolve departure-port heading (plus `PortSelectionPage` `Add port`) via `this.t(...)`                |
| `pages/ports/returnPortPage.ts`                        | Update       | Resolve return-port heading via `this.t(...)`                                                         |
| `pages/ports/confirmSamePortPage.ts`                   | Update       | Resolve confirm-same-port heading, Yes/No and button via `this.t(...)`                                |
| `pages/ports/addPortPage.ts`                           | Update       | Resolve add-port headings and input label via `this.t(...)`                                           |
| `pages/gears/gearSelectionPage.ts`                     | Update       | Resolve gear-selection heading and links via `this.t(...)`                                            |
| `pages/statistical-area/statisticalAreaPage.ts`        | Update       | Resolve area heading, gear-interpolated heading and buttons via `this.t(...)`                         |
| `pages/statistical-area/statisticalAreaOtherPage.ts`   | Update       | Resolve alternative-area heading and `Other` radio via `this.t(...)`                                  |
| `pages/species/speciesSelectionPage.ts`                | Update       | Resolve species headings and links via `this.t(...)`                                                  |
| `pages/catch-record/catchNotLandedPage.ts`             | Update       | Resolve catch-not-landed heading and Yes/No labels via `this.t(...)`                                  |
| `pages/catch-record/speciesNotLandedPage.ts`           | Update       | Resolve species-not-landed heading and weight label via `this.t(...)`                                 |
| `tests/ui/helpers/catchRecordFlow.ts`                  | Update       | Accept/use test `i18n` language for `Draft` status check and locale date formatting (`cy-GB`/`en-GB`) |
| `tests/ui/e2e/welshLanguage.spec.ts`                   | Update       | Implement language-switching, sign-in error, and end-to-end Welsh journey tests using `i18n`          |
| `tests/ui/port-selection/addPortFunctionality.spec.ts` | Update       | Unblock `welshScenarios` with verified Welsh headings via `i18n`                                      |

## Test data

| Key (`locales/*.ts` / `test-data/testData.ts`)                                  | Value (`en`)                                             | Value (`cy`) | New / Existing | Evidence                                                                       |
| ------------------------------------------------------------------------------- | -------------------------------------------------------- | ------------ | -------------- | ------------------------------------------------------------------------------ |
| `common.saveAndContinue`                                                        | `Save and continue`                                      | `UNVERIFIED` | New            | [basePage.ts](../pages/shared/basePage.ts#L35)                                 |
| `common.back`                                                                   | `Back`                                                   | `UNVERIFIED` | New            | [basePage.ts](../pages/shared/basePage.ts#L34)                                 |
| `common.yes` / `common.no`                                                      | `Yes` / `No`                                             | `UNVERIFIED` | New            | [tripDatePage.ts](../pages/trip/tripDatePage.ts#L16-L17)                       |
| `home.heading`                                                                  | `How to record your catch`                               | `UNVERIFIED` | New            | [homePage.ts](../pages/account/homePage.ts#L17)                                |
| `home.startNow`                                                                 | `Start now`                                              | `UNVERIFIED` | New            | [homePage.ts](../pages/account/homePage.ts#L13)                                |
| `signIn.heading`                                                                | `Sign in`                                                | `UNVERIFIED` | New            | [sign-in.page.ts](../pages/account/sign-in.page.ts#L17)                        |
| `signIn.emailLabel` / `signIn.passwordLabel`                                    | `Email address` / `Password`                             | `UNVERIFIED` | New            | [sign-in.page.ts](../pages/account/sign-in.page.ts#L12-L13)                    |
| `signIn.errors.*`                                                               | `Please enter your email address.` etc.                  | `UNVERIFIED` | New            | [testData.ts](../test-data/testData.ts#L187-L192)                              |
| `records.heading`                                                               | `Your catch records`                                     | `UNVERIFIED` | New            | [recordsPage.ts](../pages/records/recordsPage.ts#L13)                          |
| `records.createNewRecord`                                                       | `Create a new catch record`                              | `UNVERIFIED` | New            | [recordsPage.ts](../pages/records/recordsPage.ts#L79)                          |
| `records.title`                                                                 | `Your catch records \| Record your catch`                | `UNVERIFIED` | New            | [testData.ts](../test-data/testData.ts#L205)                                   |
| `selectVessel.heading`                                                          | `Which vessel did you use?`                              | `UNVERIFIED` | New            | [selectVesselPage.ts](../pages/trip/selectVesselPage.ts#L11)                   |
| `tripDate.heading`                                                              | `Did your trip start and finish today?`                  | `UNVERIFIED` | New            | [tripDatePage.ts](../pages/trip/tripDatePage.ts#L14)                           |
| `ports.departureSelectHeading`                                                  | `Select the port you set off from`                       | `UNVERIFIED` | New            | [departurePortPage.ts](../pages/ports/departurePortPage.ts#L12)                |
| `ports.returnSelectHeading`                                                     | `Select the port you returned to`                        | `UNVERIFIED` | New            | [returnPortPage.ts](../pages/ports/returnPortPage.ts#L12)                      |
| `gearSelection.heading`                                                         | `What gear did you use?`                                 | `UNVERIFIED` | New            | [gearSelectionPage.ts](../pages/gears/gearSelectionPage.ts#L12)                |
| `statisticalArea.headingPattern`                                                | `Where was the majority of your catch caught`            | `UNVERIFIED` | New            | [statisticalAreaPage.ts](../pages/statistical-area/statisticalAreaPage.ts#L15) |
| `speciesSelection.headingPattern`                                               | `(What\|Which) species did you catch`                    | `UNVERIFIED` | New            | [speciesSelectionPage.ts](../pages/species/speciesSelectionPage.ts#L13)        |
| `catchNotLanded.heading`                                                        | `Is there any catch you won’t be landing straight away?` | `UNVERIFIED` | New            | [catchNotLandedPage.ts](../pages/catch-record/catchNotLandedPage.ts#L13)       |
| `checkAnswers.heading`                                                          | `Check your details`                                     | `UNVERIFIED` | New            | [checkAnswersPage.ts](../pages/records/checkAnswersPage.ts#L13)                |
| `confirmation.heading`                                                          | `Your catch record has been submitted`                   | `UNVERIFIED` | New            | [confirmationPage.ts](../pages/records/confirmationPage.ts#L12)                |
| `vessels.testVessel`, `ports.*`, `gears.*`, `catchSpecies.*`, `areas.validCode` | Existing exports                                         | Shared / API | Existing       | [testData.ts](../test-data/testData.ts)                                        |

## Step mapping

### Switch between English and Welsh on the home and sign-in pages

| #   | Gherkin statement                                                       | `test.step` title                                                     | Page-object / flow calls                                                                    | Status     |
| --- | ----------------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ---------- |
| 1   | Given I am on the home page                                             | `I am on the home page`                                               | `await navigationFlow.openHomePage()`                                                       | Existing   |
| 2   | When I change the service language to Welsh                             | `I change the service language to Welsh`                              | `await homePage.switchToWelsh()`                                                            | New        |
| 3   | Then the page language should be Welsh                                  | `The page language should be Welsh`                                   | `await homePage.expectLanguage('cy')`                                                       | New        |
| 4   | And the home page should be displayed in Welsh                          | `The home page should be displayed in Welsh`                          | `await homePage.expectOnPage(); await expect(homePage.startNowButton(), ...).toBeVisible()` | UNVERIFIED |
| 5   | And the Welsh home page should meet WCAG 2.2 AA accessibility standards | `The Welsh home page should meet WCAG 2.2 AA accessibility standards` | `await homePage.expectNoAccessibilityViolations()`                                          | Existing   |
| 6   | When I navigate to the sign-in page                                     | `I navigate to the sign-in page`                                      | `await homePage.startNowButton().click()`                                                   | UNVERIFIED |
| 7   | Then the sign-in page should be displayed in Welsh                      | `The sign-in page should be displayed in Welsh`                       | `await signInPage.expectLanguage('cy'); await signInPage.expectOnPage()`                    | UNVERIFIED |
| 8   | When I change the service language to English                           | `I change the service language to English`                            | `await signInPage.switchToEnglish()`                                                        | New        |
| 9   | Then the page language should be English                                | `The page language should be English`                                 | `await signInPage.expectLanguage('en')`                                                     | New        |
| 10  | And the sign-in page should be displayed in English                     | `The sign-in page should be displayed in English`                     | `await signInPage.expectOnPage()`                                                           | Existing   |

### Displays Welsh inline validation errors on the sign-in screen

| #   | Gherkin statement                                        | `test.step` title                                     | Page-object / flow calls                                                                                                        | Status     |
| --- | -------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | Given I am on the sign-in screen in Welsh                | `I am on the sign-in screen in Welsh`                 | `await navigationFlow.openSignIn(); await signInPage.switchToWelsh(); await signInPage.expectOnPage()`                          | UNVERIFIED |
| 2   | When I attempt to sign in without entering credentials   | `I attempt to sign in without entering credentials`   | `await signInPage.signInButton().click()`                                                                                       | UNVERIFIED |
| 3   | Then Welsh sign-in validation errors should be displayed | `Welsh sign-in validation errors should be displayed` | `await expect(signInPage.errorMessage(), ...).toContainText(i18n.t('signIn.errors.emailRequired'))` (+ password required check) | UNVERIFIED |

### Use service in Welsh

| #   | Gherkin statement                                                     | `test.step` title                                                   | Page-object / flow calls                                                                                                                                   | Status     |
| --- | --------------------------------------------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | Given I am signed in                                                  | `I am signed in`                                                    | `void createdRecords` (signed in with `testFavourites` via `createdRecords` fixture)                                                                       | Existing   |
| 2   | When I change the service language to Welsh                           | `I change the service language to Welsh`                            | `await recordsPage.switchToWelsh()`                                                                                                                        | UNVERIFIED |
| 3   | Then the service should be displayed in Welsh                         | `The service should be displayed in Welsh`                          | `await recordsPage.expectLanguage('cy'); await recordsPage.expectOnPage(); await recordsPage.expectTitle(i18n.t('records.title'))`                         | UNVERIFIED |
| 4   | And I should be able to complete the catch-recording journey in Welsh | `I should be able to complete the catch-recording journey in Welsh` | `createdRecords.push(await catchRecordFlow.completeRecordToReview(...))` -> `checkAnswersPage.clickAcceptAndSubmit()` -> `confirmationPage.expectOnPage()` | UNVERIFIED |

### The `<portScreen>` screen is displayed in Welsh

| #   | Gherkin statement                                                                       | `test.step` title                                                                 | Page-object / flow calls                                                                                                              | Status     |
| --- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | Given `"<firstPort>"` and `"<secondPort>"` are ports I have previously used             | `"<firstPort>" and "<secondPort>" are ports I have previously used`               | `void createdRecords`                                                                                                                 | Existing   |
| 2   | And `"<thirdPort>"` is not a port I have previously used                                | `"<thirdPort>" is not a port I have previously used`                              | Handled by `absentFavourites` in `createdRecords`                                                                                     | Existing   |
| 3   | And I am on the `"<portScreen>"` screen of a new same-day catch record for `"<vessel>"` | `I am on the "<portScreen>" screen of a new same-day catch record for "<vessel>"` | `createdRecords.push(await catchRecordFlow.startRecord(vessels.testVessel)); await catchRecordFlow.enterSameDayTrip(); ...`           | Existing   |
| 4   | When I select "Cymraeg"                                                                 | `I select "Cymraeg"`                                                              | `await portPage.switchToWelsh()`                                                                                                      | UNVERIFIED |
| 5   | Then the `"<portScreen>"` screen is displayed in Welsh                                  | `The "<portScreen>" screen is displayed in Welsh`                                 | `await portPage.expectLanguage('cy'); await portPage.expectOnPage()`                                                                  | UNVERIFIED |
| 6   | And `"<firstPort>"` and `"<secondPort>"` are still displayed as port options            | `"<firstPort>" and "<secondPort>" are still displayed as port options`            | `await expect(portPage.portRadio(ports.first), ...).toBeVisible(); await expect(portPage.portRadio(ports.second), ...).toBeVisible()` | Existing   |

## Page-object, flow-helper and fixture changes

```ts
// utils/i18n.ts
import i18next, { type i18n as I18nInstance, type TFunction } from 'i18next';
import { en } from '../locales/en';
import { cy } from '../locales/cy';

export type AppLanguage = 'en' | 'cy';
export type TranslationSchema = typeof en;

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    returnNull: false;
    resources: {
      translation: TranslationSchema;
    };
  }
}

export type TestI18n = {
  instance: I18nInstance;
  t: TFunction<'translation'>;
  getLanguage: () => AppLanguage;
  setLanguage: (language: AppLanguage) => Promise<void>;
};

export async function createTestI18n(initialLanguage: AppLanguage = 'en'): Promise<TestI18n> {
  const instance = i18next.createInstance();
  await instance.init({
    lng: initialLanguage,
    fallbackLng: false,
    returnNull: false,
    returnEmptyString: false,
    interpolation: { escapeValue: false },
    resources: {
      en: { translation: en },
      cy: { translation: cy }
    },
    missingKeyHandler: (_lngs, _ns, key) => {
      throw new Error(`Missing i18n translation key "${key}" for language "${instance.language}"`);
    }
  });

  return {
    instance,
    t: ((...args: Parameters<TFunction<'translation'>>) => instance.t(...args)) as TFunction<'translation'>,
    getLanguage: () => (instance.language === 'cy' ? 'cy' : 'en'),
    setLanguage: async (language: AppLanguage) => {
      await instance.changeLanguage(language);
    }
  };
}
```

```ts
// fixtures/commonfixture.ts (additions)
// 1. Add `language: ['en', { option: true }]` and `i18n` test-scoped fixture calling `createTestI18n(language)`.
// 2. Pass `i18n` into `pageObject(...)` so every page object in the same test shares that test's isolated i18next instance
//    (safe under parallel workers) and also into `CatchRecordFlow` for status/date formatting.
```

```ts
// pages/shared/basePage.ts (additions)
// Accept optional `i18n?: TestI18n` in constructor, exposing `protected t(...)` and:
//   async switchToWelsh(): Promise<void> {
//     await this.common.languageCymraeg().click();
//     await this.i18n?.setLanguage('cy');
//     await this.expectLanguage('cy');
//   }
//   async switchToEnglish(): Promise<void> {
//     await this.common.languageEnglish().click(); // verify exact selector for English toggle when already in Welsh!
//     await this.i18n?.setLanguage('en');
//     await this.expectLanguage('en');
//   }
//   async expectLanguage(language: AppLanguage): Promise<void> {
//     await expect(this.htmlRoot(), `HTML lang attribute to be ${language}`).toHaveAttribute('lang', language);
//   }
// Replace hardcoded English labels in `header`, `common`, `footer`, `DateInputPage`, and `PortSelectionPage` with `this.t(...)`.
```

## Proposed spec

> **Note:** Until live web Welsh copy and `/records?lang=cy` (OQ-11 / OQ-9) are verified on `dev` or `test` over VPN, the journeys that depend on unverified Welsh web strings remain `test.fixme` (per `.github/instructions/playwright-tests.instructions.md`) and are converted to active `test(...)` blocks immediately once `locales/cy.ts` is populated from the live frontend.

```ts
/**
 * Use Record Your Catch in Welsh.
 * Traceability: CRAR-433, UAT-31.
 *
 * @author Randhir Patel
 * @since 2026-12-01
 */
import { expect, test } from '../../../fixtures/commonfixture';
import { type Favourites, type GearCatch } from '../helpers/catchRecordFlow';
import { catchSpecies, gears, ports, vessels } from '../../../test-data/testData';

const testFavourites: Favourites = {
  ports: [ports.first, ports.second],
  gears: [gears.pots.name],
  species: [catchSpecies.cod.name]
};
const gearCatches: GearCatch[] = [{ gear: gears.pots, species: [catchSpecies.cod] }];

test.describe('Welsh Language', () => {
  test.describe('Unauthenticated language switching', () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    // UNVERIFIED: requires live web Welsh copy in locales/cy.ts and verification of switcher selector when in Welsh
    test.fixme(
      'Switch between English and Welsh on the home and sign-in pages',
      { tag: ['@ui', '@regression', '@welshLanguage'] },
      async ({ navigationFlow, homePage, signInPage, i18n }) => {
        await test.step('I am on the home page', async () => {
          await navigationFlow.openHomePage();
        });

        await test.step('I change the service language to Welsh', async () => {
          await homePage.switchToWelsh();
        });

        await test.step('The page language should be Welsh', async () => {
          await homePage.expectLanguage('cy');
        });

        await test.step('The home page should be displayed in Welsh', async () => {
          await homePage.expectOnPage();
          await expect(homePage.startNowButton(), 'Welsh Start now button to be visible').toBeVisible();
        });

        await test.step('The Welsh home page should meet WCAG 2.2 AA accessibility standards', async () => {
          await homePage.expectNoAccessibilityViolations();
        });

        await test.step('I navigate to the sign-in page', async () => {
          await homePage.startNowButton().click();
        });

        await test.step('The sign-in page should be displayed in Welsh', async () => {
          await signInPage.expectLanguage('cy');
          await signInPage.expectOnPage();
          await expect(signInPage.signInHeading(), 'Welsh Sign in heading').toHaveText(i18n.t('signIn.heading'));
        });

        await test.step('I change the service language to English', async () => {
          await signInPage.switchToEnglish();
        });

        await test.step('The page language should be English', async () => {
          await signInPage.expectLanguage('en');
        });

        await test.step('The sign-in page should be displayed in English', async () => {
          await signInPage.expectOnPage();
        });
      }
    );
  });

  test.describe('Authenticated catch-recording journey in Welsh', () => {
    test.use({ testFavourites });

    // Blocked (OQ-11): /records?lang=cy and journey Welsh copy pending live web verification
    test.fixme(
      'Use service in Welsh',
      {
        tag: ['@ui', '@regression', '@welshLanguage', '@e2e'],
        annotation: { type: 'UAT', description: 'UAT-31' }
      },
      async ({ createdRecords, catchRecordFlow, recordsPage, checkAnswersPage, confirmationPage, i18n }) => {
        await test.step('I am signed in', async () => {
          void createdRecords;
        });

        await test.step('I change the service language to Welsh', async () => {
          await recordsPage.switchToWelsh();
        });

        await test.step('The service should be displayed in Welsh', async () => {
          await recordsPage.expectLanguage('cy');
          await recordsPage.expectOnPage();
          await recordsPage.expectTitle(i18n.t('records.title'));
        });

        await test.step('I should be able to complete the catch-recording journey in Welsh', async () => {
          const reference = await catchRecordFlow.completeRecordToReview({
            vesselName: vessels.testVessel,
            departurePort: ports.first,
            returnPort: ports.second,
            gearCatches
          });
          createdRecords.push(reference);
          await checkAnswersPage.clickAcceptAndSubmit();
          await confirmationPage.expectOnPage();
        });
      }
    );
  });
});
```

## Tags

`@ui`, `@regression`, `@welshLanguage`, `@e2e`, `@favouritePorts`

## Verification plan

- `npm run typecheck`
- `npx tsc --noEmit --noUnusedLocals --noUnusedParameters`
- `npm run format:check`
- `npx playwright test tests/ui/e2e/welshLanguage.spec.ts --project=Chrome`
- `npx playwright test tests/ui/port-selection/addPortFunctionality.spec.ts --project=Chrome`
- `npm run test:smoke` (regression check confirming existing English locators via `i18next` `en` bundle remain green)

## Open questions

1. **Live environment access & OQ-11 status:** Is CRAR-433 Welsh translation deployed to `dev` or `test`, and does `/records?lang=cy` now load cleanly (instead of HTTP 400)? (Requires VPN connection so Playwright/MCP can inspect every live screen.)
2. **Web Welsh (`cy`) copy source:** Do you have the approved web translation JSON/spreadsheet for `CRAR-433`, or should we capture all live strings from the deployed `dev`/`test` frontend once VPN is connected?
3. **Language switcher `data-testid` when already in Welsh:** When the page is in Welsh, does `app-page-navigation-language-link` switch to the `English` link while `app-page-navigation-language-current` moves to `Cymraeg`? (Unverified in live DOM; `BasePage.switchToEnglish()` depends on this.)
4. **Reference data & dates in Welsh:** In Welsh mode, do `Draft`/`Submitted` status tags, `Check your details` date strings (currently formatted via `en-GB` in `catchRecordFlow.ts`), and species/gear/port labels change, or do reference-data items remain in English?
5. **Additional QA library (`eld` / `franc`):** Alongside `i18next` for structured `en`/`cy` assertions, do you also want `eld` (or `franc`) added to automatically assert that `<main>` body text on Welsh screens is detected as Welsh (no leaked English blocks)?

## Approval

| Approved by   | Date       |
| ------------- | ---------- |
| Randhir Patel | 2026-12-01 |

## Change log

| Date       | Change                                                                                |
| ---------- | ------------------------------------------------------------------------------------- |
| 2026-12-01 | Initial Draft plan created for CRAR-433 using `i18next` and isolated fixtures         |
| 2026-12-01 | Approved by user ("implement that now"); unverified Welsh web copy stays `test.fixme` |
| 2026-12-01 | Implemented `i18next` scaffolding, page objects, flow helper, and `test.fixme` specs  |

## Implementation record

| Field       | Value                            |
| ----------- | -------------------------------- |
| Implemented | 2026-12-01 by Randhir Patel      |
| Result      | Implemented (Welsh copy pending) |

### Files changed

- `package.json`, `package-lock.json`: added `i18next` (`27.2.7`) to `devDependencies`.
- `locales/en.ts`, `locales/cy.ts`, `utils/i18n.ts`, `tsconfig.json`: added typed English `i18next` bundle, empty typed Welsh `cy` bundle (`DeepPartialStrings<typeof en>`), isolated per-test `createTestI18n()` / `defaultTestI18n`, and `locales/**/*.ts` TS inclusion.
- `fixtures/commonfixture.ts`: added `language` option (`'en'` default) and `i18n` test-scoped fixture wired into all page objects and `CatchRecordFlow`.
- `pages/shared/basePage.ts` and all 24 domain page objects under `pages/`: migrated UI headings, buttons, labels, links, and regex patterns to `this.t(...)` and added `switchToWelsh()`, `switchToEnglish()`, and `expectLanguage()`.
- `tests/ui/helpers/catchRecordFlow.ts`: added `i18n` support for `recordStatuses.draft` lookup and `cy-GB`/`en-GB` date formatting helpers.
- `tests/ui/e2e/welshLanguage.spec.ts`, `tests/ui/port-selection/addPortFunctionality.spec.ts`: implemented `i18next`-backed Welsh specs remaining `test.fixme` until live web `cy` copy is verified over VPN.

### Checks

| Command                                                                             | Result                                                                 |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `npm run typecheck`                                                                 | Pass                                                                   |
| `npx tsc --noEmit --noUnusedLocals --noUnusedParameters`                            | Pass                                                                   |
| `npm run format:check`                                                              | Pass                                                                   |
| `npx playwright test --list --project=Chrome --project=api`                         | Pass (170 tests in 36 files)                                           |
| `npx playwright test tests/ui/e2e/welshLanguage.spec.ts --project=Chrome --no-deps` | 3 skipped (`test.fixme`); `test` API unreachable (`ENOTFOUND`, no VPN) |

### Plan conformance

| Check              | Result | Notes                                                                                              |
| ------------------ | ------ | -------------------------------------------------------------------------------------------------- |
| Target files       | Pass   | All planned files created/updated; no unrelated files touched                                      |
| Scenarios & steps  | Pass   | `welshLanguage.spec.ts` and `addPortFunctionality.spec.ts` match Gherkin and Step mapping          |
| Assertions & data  | Pass   | Uses `i18n.t(...)` and `testData.ts`; no invented Welsh strings (`locales/cy.ts` left unpopulated) |
| Tags & conventions | Pass   | Imports from `fixtures/commonfixture.ts`; no `.goto()`, sleeps, `test.only`, or unused code        |

### Deviations from plan

- `locales/cy.ts` is typed as `DeepPartialStrings<typeof en>` (empty `{}`) with `missingKeyHandler` throwing on missing Welsh keys instead of duplicating guessed strings, and `utils/i18n.ts` imports named `createInstance` from `i18next` for NodeNext/CommonJS compatibility.
- Live browser execution against `test`/`dev` (`addPortFunctionality.spec.ts`, `npm run test:smoke`, and unblocking `test.fixme` tests) could not run because `*.test.cdp-int.defra.cloud` does not resolve DNS (VPN disconnected).
