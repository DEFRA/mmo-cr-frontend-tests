import { type en } from './en';

type DeepPartialStrings<T> = {
  [K in keyof T]?: T[K] extends string ? string : DeepPartialStrings<T[K]>;
};

/**
 * Welsh (cy) UI copy resource bundle for i18next.
 * Populate each section from the live web frontend (dev/test) or approved CRAR-433 copy;
 * unverified keys stay omitted so i18next fails loudly rather than matching guessed strings.
 *
 * @author Randhir Patel
 * @since 2026-12-01
 */
export const cy: DeepPartialStrings<typeof en> = {};
