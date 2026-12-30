import { computed, DOCUMENT, effect, inject, Injectable, type Signal, signal } from '@angular/core';
import { Meta } from '@angular/platform-browser';

import { APP_TEXTS } from '../app-texts';
import { DEFAULT_LANGUAGE, type Language, LANGUAGES, type Localized } from './language';

/** With a prefix, because all GitHub Pages of one account share the same storage. */
const STORAGE_KEY = 'car-anatomy-3d.language';

/** The language of the whole site. A change replaces only words. */
@Injectable({ providedIn: 'root' })
export class LanguageChoice {
  private readonly document = inject(DOCUMENT);
  private readonly chosen = signal<Language>(this.read());

  readonly current = this.chosen.asReadonly();

  constructor() {
    const meta = inject(Meta);
    const texts = this.select(APP_TEXTS);
    effect(() => {
      this.document.documentElement.lang = this.current();
      meta.updateTag({ name: 'description', content: texts().description });
    });
    if (this.current() === 'pl') {
      this.preparePolish();
    }
  }

  use(language: Language): void {
    this.chosen.set(language);
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Storage is blocked: the choice lasts until the page is closed
    }
  }

  select<T>(texts: Localized<T>): Signal<T> {
    return computed(() => texts[this.current()]);
  }

  /** Fetches the Polish letters ahead of time, so that the first switch does not change typeface. */
  preparePolish(): void {
    this.document.fonts.load('1em "Inter Variable"', 'ł').catch(() => undefined);
  }

  private read(): Language {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return LANGUAGES.find((language) => language === stored) ?? DEFAULT_LANGUAGE;
    } catch {
      return DEFAULT_LANGUAGE;
    }
  }
}
