export const LANGUAGES = ['pl', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];

/** For a first visit. The language and description in `src/index.html` must match it. */
export const DEFAULT_LANGUAGE: Language = 'pl';

/** A text in every language. Leaving one out does not compile. */
export type Localized<T> = Readonly<Record<Language, T>>;

/** The same shape as the English texts: no line missing or added, and the same source addresses. */
export type Translation<T> = T extends string
  ? string
  : { readonly [K in keyof T]: K extends 'where' ? T[K] : Translation<T[K]> };
