import { appTextsEn } from './app-texts.en';
import { appTextsPl } from './app-texts.pl';
import type { Localized, Translation } from './language/language';

export type PageId = keyof typeof appTextsEn.titles;

/** Without Polish spacing: titles and labels never wrap. */
export const APP_TEXTS: Localized<Translation<typeof appTextsEn>> = {
  en: appTextsEn,
  pl: appTextsPl,
};
