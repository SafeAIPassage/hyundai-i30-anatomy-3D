const DURATION_MS = 800;
/** The picture goes dark over the last part of the way. The CSS transition takes just as long. */
const FADE_MS = 250;
/** Presses right after the start belong to a double click, not to a change of mind. */
const DOUBLE_CLICK_MS = 350;

export interface FlightOptions {
  /** From 0 to 1, already eased. */
  readonly onMove: (share: number) => void;
  readonly onFade: () => void;
  /** Not called after `cancel` or `dispose`. */
  readonly onArrive: () => void;
  readonly onCancel: () => void;
}

/** A short camera move that ends on another page. Any input of the visitor calls it off. */
export class Flight {
  private frame = 0;
  private start: number | null = null;
  private fading = false;
  private ended = false;
  private readonly scrollY = window.scrollY;

  constructor(private readonly options: FlightOptions) {
    window.addEventListener('wheel', this.cancel, { passive: true });
    window.addEventListener('scroll', this.onScroll, { passive: true });
    window.addEventListener('touchstart', this.onPress, { passive: true });
    window.addEventListener('pointerdown', this.onPress, { passive: true });
    window.addEventListener('keydown', this.onKeydown);
    this.frame = requestAnimationFrame(this.step);
  }

  /** Also works after the arrival, when the other page cannot be opened. */
  readonly cancel = (): void => {
    if (!this.ended) {
      this.dispose();
      this.options.onCancel();
    }
  };

  /** Ends without a word, because the page itself is going. */
  dispose(): void {
    this.ended = true;
    cancelAnimationFrame(this.frame);
    this.stopListening();
  }

  private readonly step = (now: number): void => {
    this.start ??= now;
    this.onScroll();
    if (this.ended) {
      return;
    }
    const elapsed = now - this.start;
    const t = Math.min(1, elapsed / DURATION_MS);
    this.options.onMove(t * t * (3 - 2 * t));
    if (!this.fading && elapsed >= DURATION_MS - FADE_MS) {
      this.fading = true;
      this.options.onFade();
    }
    if (t < 1) {
      this.frame = requestAnimationFrame(this.step);
    } else {
      this.stopListening();
      this.options.onArrive();
    }
  };

  private readonly onPress = (): void => {
    if (this.start !== null && performance.now() - this.start > DOUBLE_CLICK_MS) {
      this.cancel();
    }
  };

  /** By keyboard, scrollbar or anything else. Also the last word before the page is left. */
  private readonly onScroll = (): void => {
    if (Math.abs(window.scrollY - this.scrollY) >= 1) {
      this.cancel();
    }
  };

  private readonly onKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
      this.cancel();
    } else if (
      event.key === ' ' &&
      event.target instanceof HTMLButtonElement &&
      // The language switch works as usual, and the flight goes on
      !event.target.closest('[data-keeps-popup]')
    ) {
      // The page does not scroll from here, and the button must not open its popup again
      event.preventDefault();
      this.cancel();
    }
  };

  private stopListening(): void {
    window.removeEventListener('wheel', this.cancel);
    window.removeEventListener('scroll', this.onScroll);
    window.removeEventListener('touchstart', this.onPress);
    window.removeEventListener('pointerdown', this.onPress);
    window.removeEventListener('keydown', this.onKeydown);
  }
}
