import { effect, inject, Injectable, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { type RouterStateSnapshot, TitleStrategy } from '@angular/router';

import { APP_TEXTS, type PageId } from '../app-texts';
import { LanguageChoice } from './language-choice';

/** The `title` of a route is the id of its page. The words follow the language. */
@Injectable()
export class PageTitles extends TitleStrategy {
  private readonly page = signal<PageId | null>(null);

  constructor() {
    super();
    const title = inject(Title);
    const texts = inject(LanguageChoice).select(APP_TEXTS);
    effect(() => {
      const page = this.page();
      if (page) {
        title.setTitle(texts().titles[page]);
      }
    });
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const page = this.buildTitle(snapshot);
    this.page.set(isPageId(page) ? page : 'car');
  }
}

function isPageId(value: string | undefined): value is PageId {
  return value !== undefined && Object.hasOwn(APP_TEXTS.en.titles, value);
}
