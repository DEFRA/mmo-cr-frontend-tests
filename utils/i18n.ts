/**
 * Isolated per-test i18next instance and typed translation helpers for English and Welsh UI tests.
 *
 * @author Randhir Patel
 * @since 2026-12-01
 */
import { createInstance, type InitOptions, type i18n as I18nInstance, type TFunction } from 'i18next';
import { cy } from '../locales/cy';
import { en } from '../locales/en';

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

const buildInitOptions = (initialLanguage: AppLanguage, instance: I18nInstance): InitOptions => ({
  lng: initialLanguage,
  fallbackLng: false,
  saveMissing: true,
  returnNull: false,
  returnEmptyString: false,
  interpolation: { escapeValue: false },
  resources: {
    en: { translation: en },
    cy: { translation: cy as TranslationSchema }
  },
  missingKeyHandler: (_languages, _namespace, key) => {
    throw new Error(
      `Missing i18n translation for key "${key}" in language "${instance.language}" — verify live web copy in locales/cy.ts`
    );
  }
});

const wrapInstance = (instance: I18nInstance): TestI18n => ({
  instance,
  t: instance.t.bind(instance),
  getLanguage: () => (instance.language === 'cy' ? 'cy' : 'en'),
  setLanguage: async (language: AppLanguage) => {
    await instance.changeLanguage(language);
  }
});

/**
 * Create an isolated i18next instance scoped to a single Playwright test so parallel workers never share mutable state.
 */
export const createTestI18n = async (initialLanguage: AppLanguage = 'en'): Promise<TestI18n> => {
  const instance = createInstance();
  await instance.init(buildInitOptions(initialLanguage, instance));
  return wrapInstance(instance);
};

const defaultSyncInstance = createInstance();
void defaultSyncInstance.init({
  ...buildInitOptions('en', defaultSyncInstance),
  initAsync: false
});

/**
 * Synchronous English-default i18n context used only when a page object is instantiated without a fixture-provided TestI18n.
 */
export const defaultTestI18n: TestI18n = wrapInstance(defaultSyncInstance);
