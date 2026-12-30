/** Text size for which the layout is drawn. Enlarged text may give up some of its growth, but never goes below. */
const NORMAL_REM = 16;
/** Share of the screen that stays free for the parts when the text stands below them. */
const PARTS_SHARE = 0.22;
/** At normal size, text may reach this far up into the dark foot of the picture. */
const TOLERANCE = 48;
/** Enlarged text stays this far below the parts, where its ground fades out. */
const CLEARANCE = 32;
/** Between the last text and the button of the short finale. */
const BUTTON_GAP = 18;
/** Share of its size that a heading may give up. The styles keep it larger than the sentence. */
const SMALLEST_HEADING = 0.6;

export interface CaptionFitPage {
  /** Gets the results as CSS variables. */
  readonly root: HTMLElement;
  readonly panel: HTMLElement;
  /** As wide as the text size of the page, 1rem. */
  readonly rem: HTMLElement;
  /** Its children are the step texts, all in one place. */
  readonly captions: HTMLElement;
  /** Top of the space for the parts, in pixels of the window. */
  readonly sceneTop: () => number;
  /** The button of a short finale, which shares the screen with the last text. */
  readonly button: () => HTMLElement | null;
  /** There is no room below the last text, so the button takes its place. */
  readonly onCrowded: (crowded: boolean) => void;
}

/**
 * Finds room for step texts of any length and size by measuring them, so that neither the parts
 * nor the finale's button and the text cover each other. At normal size it changes nothing that fits.
 *
 * It measures only after a change of the window, the text size, the texts or the fonts. Nothing that
 * it sets has an influence on those, so a result can never cause the next measurement.
 */
export class CaptionFit {
  private readonly sizes = new ResizeObserver(() => this.schedule());
  private readonly texts = new MutationObserver(() => this.schedule());
  private frame = 0;

  constructor(private readonly page: CaptionFitPage) {
    this.update();
    this.sizes.observe(page.panel);
    this.sizes.observe(page.rem);
    this.texts.observe(page.captions, { characterData: true, childList: true, subtree: true });
    document.fonts.addEventListener('loadingdone', this.schedule);
  }

  dispose(): void {
    this.sizes.disconnect();
    this.texts.disconnect();
    document.fonts.removeEventListener('loadingdone', this.schedule);
    cancelAnimationFrame(this.frame);
  }

  private readonly schedule = (): void => {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => this.update());
  };

  private update(): void {
    const { root, panel, captions, rem } = this.page;
    const full = rem.getBoundingClientRect().width;
    // Forget the previous result first: the new one must not depend on it
    this.set('--text-lift', 0);
    this.setTextSize(full);
    this.setHeading(1);

    const beside = getComputedStyle(root).getPropertyValue('--text-beside').trim() === '1';
    const page = panel.getBoundingClientRect();
    const place = captions.getBoundingClientRect();
    const room = beside
      ? place.height
      : page.height * (1 - PARTS_SHARE) -
        (this.page.sceneTop() - page.top) -
        (page.bottom - place.bottom) -
        CLEARANCE;
    const size = this.fitText(full, room, beside);

    const tallest = this.tallest();
    const strip = Math.min(14 * size, 0.42 * page.height);
    const needsRoom = !beside && (size > NORMAL_REM || tallest > strip + TOLERANCE);
    this.set('--text-room', needsRoom ? tallest + CLEARANCE : 0);
    this.makeRoomForButton(beside, place.height, tallest);
  }

  /** The heading gives way first, then the sentence. Whatever is left over goes back to the heading. */
  private fitText(full: number, room: number, beside: boolean): number {
    const fits = (): boolean => this.tallest() <= room;
    if (fits() || (full <= NORMAL_REM && !beside)) {
      return full;
    }
    this.setHeading(SMALLEST_HEADING);
    const size = fits()
      ? full
      : largest(Math.min(NORMAL_REM, full), full, 0.5, (value) => {
          this.setTextSize(value);
          return fits();
        });
    largest(SMALLEST_HEADING, 1, 0.05, (value) => {
      this.setHeading(value);
      return fits();
    });
    return size;
  }

  private makeRoomForButton(beside: boolean, column: number, tallest: number): void {
    const button = this.page.button();
    const last = this.page.captions.lastElementChild?.getBoundingClientRect().height ?? 0;
    const needed = (button?.offsetHeight ?? 0) + BUTTON_GAP;
    // The text stands in the middle of its column
    const lift = Math.max(0, 2 * needed - (column - last));
    const crowded = !!button && beside && (last + needed > column || tallest + lift > column);
    const usual = parseFloat(
      getComputedStyle(this.page.root).getPropertyValue('--text-lift-usual'),
    );
    const lifted = Math.min(Math.max(lift, usual), column - tallest);
    this.set('--text-lift', button && beside && !crowded ? lifted : 0);
    this.set('--finale-text', crowded ? column + 8 : beside ? 0 : last);
    this.page.onCrowded(crowded);
  }

  /** Without the line that hints at scrolling, which may cross the picture. */
  private tallest(): number {
    return Math.max(
      ...[...this.page.captions.children].map((caption) => {
        const lines = [...caption.children].filter((line) => !line.matches('[data-decoration]'));
        const bottom = Math.max(...lines.map((line) => line.getBoundingClientRect().bottom));
        return bottom - caption.getBoundingClientRect().top;
      }),
    );
  }

  private set(name: string, pixels: number): void {
    this.page.root.style.setProperty(name, `${Math.ceil(pixels)}px`);
  }

  private setTextSize(pixels: number): void {
    this.page.root.style.setProperty('--text-rem', `${pixels}px`);
  }

  private setHeading(share: number): void {
    this.page.root.style.setProperty('--heading-fit', `${share}`);
  }
}

/** Tries values by halves and leaves the largest that fits in place, or the smallest if none does. */
function largest(min: number, max: number, step: number, fits: (value: number) => boolean): number {
  const valueAt = (index: number): number => Math.min(max, min + index * step);
  let low = 0;
  let high = Math.ceil((max - min) / step);
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (fits(valueAt(middle))) {
      low = middle;
    } else {
      high = middle - 1;
    }
  }
  fits(valueAt(low));
  return valueAt(low);
}
