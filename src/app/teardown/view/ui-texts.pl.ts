import type { Translation } from '../../language/language';
import type { uiTextsEn } from './ui-texts.en';

export const uiTextsPl: Translation<typeof uiTextsEn> = {
  goToStep: 'Przejdź do etapu',
  lookInside: 'Zajrzyj do środka',
  reassemble: 'Złóż z powrotem',
  partsInStep: 'Części do obejrzenia',
  pointAtParts: 'Wskaż jasną część, by zobaczyć, do czego służy.',
  tapParts: 'Dotknij jasnej części, by zobaczyć, do czego służy.',
  clickForMore: 'Więcej po kliknięciu',
  enterForMore: 'Więcej po naciśnięciu klawisza Enter',
  technical: 'Szczegóły',
  sources: 'Źródła',
  source: 'Źródło',
  opensInNewTab: 'otwiera się w nowej karcie',
  close: 'Zamknij',
  previousPart: 'Poprzednia część',
  nextPart: 'Następna część',
  sceneUnsupported:
    'To urządzenie nie może wyświetlić widoku 3D. Może pomóc inna przeglądarka lub włączenie akceleracji grafiki.',
  sceneFailed: 'Nie udało się wczytać widoku 3D. Odśwież stronę, by spróbować ponownie.',
};
