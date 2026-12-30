import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/** Seconds the picture needs to catch up with the scrollbar. */
const CATCH_UP = 0.5;
/** Seconds for a glide: one step takes about 1.5, the whole way about 5. */
const GLIDE = { min: 0.8, max: 5, base: 0.8, perScreen: 0.33 };
const INTERRUPTIONS = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;

export interface ScrollDriverOptions {
  /** False: the picture follows the scrollbar at once, and glides become jumps. */
  readonly smooth: boolean;
  /** Progress from 0 to 1. The last call after any movement depends on the scroll position alone. */
  readonly onProgress: (progress: number) => void;
}

/**
 * Turns the scroll position of a sticky panel into smooth progress.
 * The only place that knows GSAP. It reports numbers and never touches the page itself.
 */
export class ScrollDriver {
  private readonly playhead = { value: 0 };
  private readonly tween: gsap.core.Tween;
  private readonly trigger: ScrollTrigger;
  private glide: gsap.core.Tween | null = null;
  /** Scroll length in pixels, as ScrollTrigger last measured it. */
  private range: number;
  /** Progress while the page still had that length. A rotation may scroll before it reports the new size. */
  private steadyProgress = 0;
  private disposed = false;

  constructor(
    private readonly track: HTMLElement,
    private readonly panel: HTMLElement,
    private readonly options: ScrollDriverOptions,
  ) {
    this.range = this.measureRange();
    this.tween = gsap.to(this.playhead, {
      value: 1,
      duration: 1,
      ease: 'none',
      onUpdate: () => this.report(this.playhead.value),
    });
    this.trigger = ScrollTrigger.create({
      animation: this.tween,
      trigger: track,
      start: 'top top',
      end: () => `+=${this.measureRange()}`,
      scrub: options.smooth ? CATCH_UP : true,
      // Tween values are rounded, so the final word belongs to the scroll position
      onScrubComplete: (trigger) => this.report(trigger.progress),
      onUpdate: ({ progress }) => {
        if (this.measureRange() === this.range) {
          this.steadyProgress = progress;
        }
      },
    });
    window.addEventListener('resize', this.onResize);
    this.settle();
    this.steadyProgress = this.trigger.progress;
  }

  /** Skips the catching up, for example after Back has restored the position. */
  settle(): void {
    if (this.disposed) {
      return;
    }
    this.trigger.update();
    this.finishCatchUp(this.trigger);
  }

  /** Scrolls the page. Any input of the visitor stops it, and then `onArrive` is not called. */
  glideTo(progress: number, onArrive?: () => void): void {
    if (this.disposed) {
      return;
    }
    this.stopGlide();
    const { start, end } = this.trigger;
    const position = { y: window.scrollY };
    const target = Math.round(start + progress * (end - start));
    if (!this.options.smooth) {
      window.scrollTo(0, target);
      this.settle();
      onArrive?.();
      return;
    }
    const screens = Math.abs(target - position.y) / Math.max(1, this.panel.offsetHeight);
    this.glide = gsap.to(position, {
      y: target,
      duration: Math.min(GLIDE.max, Math.max(GLIDE.min, GLIDE.base + screens * GLIDE.perScreen)),
      ease: 'power1.inOut',
      onUpdate: () => window.scrollTo(0, position.y),
      onComplete: () => {
        this.stopGlide();
        onArrive?.();
      },
    });
    for (const type of INTERRUPTIONS) {
      window.addEventListener(type, this.stopGlide, { passive: true });
    }
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.stopGlide();
    window.removeEventListener('resize', this.onResize);
    this.trigger.kill();
    this.tween.kill();
  }

  private readonly stopGlide = (): void => {
    this.glide?.kill();
    this.glide = null;
    for (const type of INTERRUPTIONS) {
      window.removeEventListener(type, this.stopGlide);
    }
  };

  private report(progress: number): void {
    if (!this.disposed) {
      this.options.onProgress(progress);
    }
  }

  private measureRange(): number {
    return Math.max(0, this.track.offsetHeight - this.panel.offsetHeight);
  }

  /**
   * After a resize or a rotation the visitor stays in the same step. Measures again at once:
   * ScrollTrigger itself waits, and on touch devices it ignores small changes of the height.
   */
  private readonly onResize = (): void => {
    const range = this.measureRange();
    if (range === this.range) {
      return;
    }
    this.range = range;
    const { trigger, steadyProgress: progress } = this;
    trigger.refresh();
    // Below the teardown, at 1, only a page that is now longer needs a push
    if (progress > 0 && (progress < 1 || trigger.scroll() < trigger.end)) {
      this.stopGlide();
      trigger.scroll(trigger.start + progress * (trigger.end - trigger.start));
    }
    this.settle();
    // Not the rounded scroll position, so turning back and forth never drifts
    this.steadyProgress = progress > 0 ? progress : trigger.progress;
  };

  private finishCatchUp(trigger: ScrollTrigger): void {
    // It is 0, not undefined, when nothing smooths the movement
    const catchUp = trigger.getTween();
    if (catchUp) {
      catchUp.progress(1);
    }
    // The next movement starts from here
    this.tween.totalProgress(trigger.progress, true);
    this.report(trigger.progress);
  }
}
