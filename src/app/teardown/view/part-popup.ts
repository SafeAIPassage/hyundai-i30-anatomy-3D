import { LocationStrategy } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

import { LanguageChoice } from '../../language/language-choice';
import type { PartText, Source } from '../model/teardown';
import type { OpenPart } from './part-explorer';
import { type Placement, placePopup, type Position, replacePopup } from './place-popup';
import { UI_TEXTS } from './ui-texts';

interface NumberedSource extends Source {
  /** A web address. Printed documents have none. */
  readonly href: string | null;
}

/** The name is measured in this size, with the letter spacing of the styles. */
const WORD_TEST_SIZE = 100;
const LETTER_SPACING = -0.02;

/** Tells what one part is for. As a preview it only shows; once pinned it can be used. */
@Component({
  selector: 'app-part-popup',
  templateUrl: './part-popup.html',
  styleUrl: './part-popup.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    tabindex: '-1',
    '[class.pinned]': 'part().pinned',
    '[class.docked]': 'docked()',
    '(keydown)': 'onKeydown($event)',
    '[attr.role]': "part().pinned ? 'dialog' : null",
    '[attr.aria-labelledby]': "part().pinned ? 'part-popup-name' : null",
    '[attr.aria-describedby]': "part().pinned ? 'part-popup-sentence' : null",
    '[attr.aria-hidden]': "part().pinned ? null : 'true'",
    '[style.max-width.px]': 'docked() ? null : placement().area.right - placement().area.left',
  },
})
export class PartPopup {
  readonly part = input.required<OpenPart>();
  readonly text = input.required<PartText>();
  /** Page behind "Look inside". */
  readonly opens = input<string>();
  /** A new one places the popup afresh. Otherwise it stays on its side. */
  readonly placement = input.required<Placement>();
  /** Sits in its fixed place above the dock instead of beside the part. */
  readonly docked = input.required<boolean>();

  readonly closed = output<MouseEvent>();
  readonly expandedChange = output<boolean>();
  readonly step = output<-1 | 1>();
  /** Tab moves on past the last control, or back before the first. */
  readonly tabbedOut = output<KeyboardEvent>();
  /** Asks for the page behind `opens`. */
  readonly lookInside = output<void>();

  protected readonly ui = inject(LanguageChoice).select(UI_TEXTS);
  protected readonly hasTechnical = computed(
    () => !!this.text().technical?.length || !!this.text().factSource,
  );
  /** A real address, so it also opens in a new tab. */
  protected readonly address = computed(() => {
    const path = this.opens();
    return path && this.location.prepareExternalUrl(path);
  });
  /** Each source once, numbered in the order of use. */
  protected readonly sources = computed((): readonly NumberedSource[] => {
    const { factSource, technical = [] } = this.text();
    const used = [...(factSource ? [factSource] : []), ...technical.map(({ source }) => source)];
    return used
      .filter((source, index) => used.findIndex(({ where }) => where === source.where) === index)
      .map((source) => ({
        ...source,
        href: /^https:\/\//.test(source.where) ? source.where : null,
      }));
  });

  /** Width of the longest word of the name, in units of its font size. */
  protected readonly longestWord = computed(() => {
    this.resized(); // The font may have arrived
    const context = document.createElement('canvas').getContext('2d');
    if (!context) {
      return 1;
    }
    context.font = `650 ${WORD_TEST_SIZE}px ${getComputedStyle(this.element).fontFamily}`;
    const widths = this.text()
      // Neither a non-breaking space nor a soft hyphen splits a word here
      .name.replaceAll('\u00ad', '')
      .split(/[^\S\u00a0]+/)
      .map(
        (word) => context.measureText(word).width + word.length * LETTER_SPACING * WORD_TEST_SIZE,
      );
    // A trace more, for rounding
    return Math.max(...widths) / WORD_TEST_SIZE + 0.05;
  });

  /** A preview that is too low for its text. */
  protected readonly cutOff = computed(() => !this.part().pinned && this.overflows());

  private readonly body = viewChild.required<ElementRef<HTMLElement>>('body');
  private readonly actions = viewChild<ElementRef<HTMLElement>>('actions');
  private readonly location = inject(LocationStrategy);
  private readonly injector = inject(Injector);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** Counts changes of the size, for example when fonts or the text size change. */
  private readonly resized = signal(0);
  private readonly overflows = signal(false);
  private placed: (Position & { placement: Placement; width: number; height: number }) | null =
    null;

  constructor() {
    const observer = new ResizeObserver(() => this.resized.update((count) => count + 1));
    observer.observe(this.element);
    // A font may arrive without changing the size, for example the one with the Polish letters
    const onFonts = (): void => this.resized.update((count) => count + 1);
    document.fonts.addEventListener('loadingdone', onFonts);
    inject(DestroyRef).onDestroy(() => {
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', onFonts);
    });

    // The text of the next part starts at its beginning
    afterRenderEffect({
      write: () => {
        this.text();
        this.body().nativeElement.scrollTop = 0;
      },
    });

    // Before the browser paints, so it never shows up in the wrong place first
    afterRenderEffect({
      earlyRead: () => {
        this.part();
        this.text();
        this.resized();
        const { scrollHeight, clientHeight } = this.body().nativeElement;
        const shown = this.element.offsetHeight;
        return {
          width: this.element.offsetWidth,
          // As if nothing had to scroll
          height: shown + scrollHeight - clientHeight,
          shown,
        };
      },
      write: (measured) => {
        const { shown, ...size } = measured();
        const placement = this.placement();
        if (this.docked()) {
          this.placed = null;
          this.element.style.transform = '';
          this.element.style.maxHeight = '';
          this.overflows.set(size.height > shown);
          return;
        }
        const { placed } = this;
        const same = placed?.placement === placement;
        if (same && placed.width === size.width && placed.height === size.height) {
          return;
        }
        const { expanded } = this.part();
        const position = same
          ? replacePopup(placement, placed, size, expanded)
          : placePopup(placement, size, expanded);
        this.placed = { ...position, ...size, placement };
        this.element.style.transform = `translate(${position.left}px, ${position.top}px)`;
        this.element.style.maxHeight = `${position.maxHeight}px`;
        this.overflows.set(size.height > position.maxHeight);
      },
    });
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Tab' || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    const controls = [...this.element.querySelectorAll<HTMLElement>('button, a[href]')];
    const body = this.body().nativeElement;
    if (body.scrollHeight > body.clientHeight && !body.querySelector('button, a[href]')) {
      controls.push(body); // The browser then lets the keyboard scroll it
    }
    const { target } = event;
    const leaves = event.shiftKey
      ? target === this.element || target === controls[0]
      : target === controls.at(-1);
    if (leaves) {
      this.tabbedOut.emit(event);
    }
  }

  protected toggleTechnical(): void {
    const expanded = !this.part().expanded;
    this.expandedChange.emit(expanded);
    if (expanded) {
      afterNextRender(() => this.revealTechnical(), { injector: this.injector });
    }
  }

  /** Where the popup is too low for all its text, the lines just asked for come first. */
  private revealTechnical(): void {
    const body = this.body().nativeElement;
    const actions = this.actions()?.nativeElement;
    if (actions && body.scrollHeight > body.clientHeight) {
      body.scrollTo({
        // Leaves the button in view, to close them again
        top: actions.offsetTop - 4,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    }
  }

  protected onLookInside(event: MouseEvent): void {
    if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
      return; // The browser opens a new tab or window
    }
    event.preventDefault();
    this.lookInside.emit();
  }

  protected numberOf(source: Source): number {
    return this.sources().findIndex(({ where }) => where === source.where) + 1;
  }
}
