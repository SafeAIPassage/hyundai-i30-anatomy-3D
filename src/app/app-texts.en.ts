/** Words around the pages: header, dock, titles. */
export const appTextsEn = {
  skipToContent: 'Skip to content',
  navigation: 'Main',
  language: 'Language',
  description: 'A look inside the Hyundai i30, its engine and its gearbox.',
  titles: {
    car: 'Car Anatomy 3D',
    engine: 'Engine | Car Anatomy 3D',
    gearbox: 'Gearbox | Car Anatomy 3D',
  },
  /** `label` is short enough for a phone. `name` is read out, and must contain the label. */
  dock: {
    car: { label: 'Car', name: 'Car' },
    engine: { label: 'Engine', name: 'Engine' },
    gearbox: { label: 'Gearbox', name: 'Gearbox' },
  },
} as const;
