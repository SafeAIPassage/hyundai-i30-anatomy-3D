import { polishSpacing } from '../../language/polish-spacing';
import type { Teardown } from '../../teardown/model/teardown';
import { layout } from './layout';
import { textsEn } from './texts.en';
import { textsPl } from './texts.pl';

export const gearbox: Teardown = {
  id: 'gearbox',
  layout,
  texts: { en: textsEn, pl: polishSpacing(textsPl) },
};
