import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Injector,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map, pairwise } from 'rxjs';

import { APP_TEXTS } from './app-texts';
import { Dock } from './dock/dock';
import { LanguageChoice } from './language/language-choice';
import { LanguageSwitch } from './language/language-switch';

@Component({
  selector: 'app-root',
  imports: [Dock, LanguageSwitch, RouterLink, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly texts = inject(LanguageChoice).select(APP_TEXTS);

  private readonly page = viewChild.required<ElementRef<HTMLElement>>('page');

  constructor() {
    const injector = inject(Injector);
    // Screen readers read the heading of the new page, and Tab goes on from there.
    // The first page is left alone: the browser announces it itself.
    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationEnd),
        map(({ urlAfterRedirects }) => urlAfterRedirects.split(/[?#]/)[0]),
        pairwise(),
        filter(([before, now]) => before !== now),
        takeUntilDestroyed(),
      )
      .subscribe(() => afterNextRender(() => this.focusHeading(), { injector }));
  }

  /** A button calls this instead of a "#" link, which the router would read as an address. */
  protected focusPage(): void {
    this.page().nativeElement.focus();
  }

  /** Without scrolling, because Back returns to an earlier place on the page. */
  private focusHeading(): void {
    this.page().nativeElement.querySelector('h1')?.focus({ preventScroll: true });
  }
}
