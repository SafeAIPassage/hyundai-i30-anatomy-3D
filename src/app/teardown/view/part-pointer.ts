import type { Rect, WindowPoint } from './place-popup';

/** One piece of a part, such as the left front door. */
export interface PartHit {
  readonly id: string;
  readonly piece: number;
}

export interface PartPointerOptions {
  /** The part at this point of the window, if it can be explored now. */
  readonly pickAt: (x: number, y: number) => PartHit | null;
  readonly boxOf: (hit: PartHit) => Rect | null;
  /** Called only when the part changes. */
  readonly onHover: (hit: PartHit | null) => void;
  /** A click or tap. Null if it met nothing that can be explored. */
  readonly onPress: (hit: PartHit | null, point: WindowPoint) => void;
  /** Nothing has moved for a moment. Runs before the part under a resting mouse is reported. */
  readonly onCalm: () => void;
}

/** A click further from where it began was a drag. */
const CLICK_SLOP = 10;
/** Parts must rest this long before the pointer finds them again. */
const CALM_MS = 150;
/** A finger is less precise than a mouse: small parts within this distance count as well. */
const FINGER_RADIUS = 16;
/** A finger on a part larger than `EASY_TARGET` in both directions means that part ... */
const EASY_TARGET = 88;
/** ... unless one that is at most this narrow lies this close. */
const HARD_TARGET = 44;
const CLOSE_RADIUS = 8;

/**
 * Turns pointer events on the scene into parts. It only listens: scrolling and pinching
 * work as if it were not there.
 */
export class PartPointer {
  /** Where the mouse rests. Null when it is not on the scene. */
  private mouse: WindowPoint | null = null;
  private hovered: PartHit | null = null;
  private pressed: (WindowPoint & { readonly scrollY: number; readonly touch: boolean }) | null =
    null;
  private frame = 0;
  private calmTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly element: HTMLElement,
    private readonly options: PartPointerOptions,
  ) {
    element.addEventListener('pointermove', this.onMove, { passive: true });
    element.addEventListener('pointerleave', this.onLeave, { passive: true });
    element.addEventListener('pointerdown', this.onDown, { passive: true });
    element.addEventListener('click', this.onClick, { passive: true });
  }

  /** The mouse on the scene, or null. */
  get point(): WindowPoint | null {
    return this.mouse;
  }

  /** Parts, camera or page are moving: forget the hovered part and look again once they rest. */
  pause(): void {
    this.hovered = null;
    this.element.style.cursor = '';
    clearTimeout(this.calmTimer);
    this.calmTimer = setTimeout(() => {
      this.calmTimer = undefined;
      this.options.onCalm();
      this.look();
    }, CALM_MS);
  }

  dispose(): void {
    clearTimeout(this.calmTimer);
    cancelAnimationFrame(this.frame);
    this.element.style.cursor = '';
    this.element.removeEventListener('pointermove', this.onMove);
    this.element.removeEventListener('pointerleave', this.onLeave);
    this.element.removeEventListener('pointerdown', this.onDown);
    this.element.removeEventListener('click', this.onClick);
  }

  private readonly onMove = (event: PointerEvent): void => {
    if (event.pointerType === 'touch' || event.buttons) {
      return;
    }
    this.mouse = { x: event.clientX, y: event.clientY };
    // At most one search per picture
    this.frame ||= requestAnimationFrame(() => {
      this.frame = 0;
      this.look();
    });
  };

  private readonly onLeave = (): void => {
    this.mouse = null;
    this.setHovered(null);
  };

  private readonly onDown = (event: PointerEvent): void => {
    this.pressed = {
      x: event.clientX,
      y: event.clientY,
      scrollY: window.scrollY,
      touch: event.pointerType === 'touch',
    };
  };

  /** Browsers send no click after a scroll or pinch. */
  private readonly onClick = ({ clientX: x, clientY: y }: MouseEvent): void => {
    const { pressed } = this;
    this.pressed = null;
    if (
      !pressed ||
      pressed.scrollY !== window.scrollY ||
      Math.hypot(x - pressed.x, y - pressed.y) > CLICK_SLOP
    ) {
      return;
    }
    this.options.onPress(pressed.touch ? this.pickNear(x, y) : this.options.pickAt(x, y), { x, y });
  };

  private look(): void {
    if (this.calmTimer === undefined) {
      this.setHovered(this.mouse && this.options.pickAt(this.mouse.x, this.mouse.y));
    }
  }

  private setHovered(hit: PartHit | null): void {
    this.element.style.cursor = hit ? 'pointer' : '';
    if (hit?.id !== this.hovered?.id) {
      this.hovered = hit;
      this.options.onHover(hit);
    }
  }

  private pickNear(x: number, y: number): PartHit | null {
    const { pickAt, boxOf } = this.options;
    const direct = pickAt(x, y);
    const sizeOf = (hit: PartHit): { readonly width: number; readonly height: number } => {
      const box = boxOf(hit);
      return box
        ? { width: box.right - box.left, height: box.bottom - box.top }
        : { width: Infinity, height: Infinity };
    };
    if (direct) {
      const { width, height } = sizeOf(direct);
      if (width <= EASY_TARGET || height <= EASY_TARGET) {
        return direct;
      }
    }

    let best = direct;
    let bestArea = Infinity;
    const radius = direct ? CLOSE_RADIUS : FINGER_RADIUS;
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      const hit = pickAt(x + radius * Math.cos(angle), y + radius * Math.sin(angle));
      if (hit && hit.id !== direct?.id) {
        const { width, height } = sizeOf(hit);
        const allowed = !direct || Math.min(width, height) <= HARD_TARGET;
        if (allowed && width * height < bestArea) {
          best = hit;
          bestArea = width * height;
        }
      }
    }
    return best;
  }
}
