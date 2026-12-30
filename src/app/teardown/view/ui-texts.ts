import type { Localized, Translation } from '../../language/language';
import { polishSpacing } from '../../language/polish-spacing';
import { uiTextsEn } from './ui-texts.en';
import { uiTextsPl } from './ui-texts.pl';

export const UI_TEXTS: Localized<Translation<typeof uiTextsEn>> = {
  en: uiTextsEn,
  pl: polishSpacing(uiTextsPl),
};
