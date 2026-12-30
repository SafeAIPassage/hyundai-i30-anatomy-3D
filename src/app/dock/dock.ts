import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { isActive, Router, RouterLink } from '@angular/router';

import { APP_TEXTS } from '../app-texts';
import { LanguageChoice } from '../language/language-choice';
import { DOCK_TABS } from './dock-tabs';

@Component({
  selector: 'app-dock',
  imports: [RouterLink],
  templateUrl: './dock.html',
  styleUrl: './dock.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dock {
  private readonly router = inject(Router);
  private readonly dock = viewChild.required<ElementRef<HTMLElement>>('dock');
  private readonly activeTabs = DOCK_TABS.map((tab) =>
    isActive(tab.path, this.router, { paths: 'exact' }),
  );

  protected readonly texts = inject(LanguageChoice).select(APP_TEXTS);
  protected readonly tabs = DOCK_TABS;

  /** -1 until the first page is known. Before that the router reports the root address. */
  protected readonly activeIndex = computed(() =>
    this.router.lastSuccessfulNavigation() ? this.activeTabs.findIndex((active) => active()) : -1,
  );

  constructor() {
    // Matters only when the row is wider than the screen. Moves the dock, never the page.
    afterRenderEffect(() => {
      this.texts(); // Other words, other widths
      const index = this.activeIndex();
      const nav = this.dock().nativeElement;
      const link = nav.querySelectorAll<HTMLElement>('.dock__tab')[index];
      if (link) {
        nav.scrollLeft = link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2;
      }
    });
  }
}
