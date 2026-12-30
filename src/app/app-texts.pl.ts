import type { appTextsEn } from './app-texts.en';
import type { Translation } from './language/language';

export const appTextsPl: Translation<typeof appTextsEn> = {
  skipToContent: 'Przejdź do treści',
  navigation: 'Menu główne',
  language: 'Język',
  description: 'Hyundai i30 od środka: samochód, jego silnik i skrzynia biegów.',
  titles: {
    car: 'Car Anatomy 3D',
    engine: 'Silnik | Car Anatomy 3D',
    gearbox: 'Skrzynia biegów | Car Anatomy 3D',
  },
  dock: {
    car: { label: 'Auto', name: 'Auto' },
    engine: { label: 'Silnik', name: 'Silnik' },
    gearbox: { label: 'Skrzynia', name: 'Skrzynia biegów' },
  },
};
