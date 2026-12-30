/** A one-letter word must not end a line. */
const SHORT_WORD = /(?<![\p{L}\p{N}])([aiouwz]) /giu;
/** A number stays with its unit. Names such as i30 and R16 are left alone. */
const NUMBER = /(?<![\p{L}\d])(\d[\d,.]*) (?=\p{L})/gu;

/** Adds the non-breaking spaces of Polish typesetting to every text in an object. */
export function polishSpacing<T>(texts: T): T {
  if (typeof texts === 'string') {
    return texts.replace(SHORT_WORD, '$1\u00a0').replace(NUMBER, '$1\u00a0') as T;
  }
  if (Array.isArray(texts)) {
    return texts.map(polishSpacing) as T;
  }
  if (texts && typeof texts === 'object') {
    return Object.fromEntries(
      Object.entries(texts).map(([key, value]) => [key, polishSpacing(value)]),
    ) as T;
  }
  return texts;
}
