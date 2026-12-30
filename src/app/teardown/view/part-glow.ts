const FADE_IN_MS = 160;
const FADE_OUT_MS = 200;

/** Fades the light on parts in and out. It runs only while something changes. */
export class PartGlow {
  private readonly amounts = new Map<string, number>();
  private lit: string | null = null;
  private frame = 0;
  private last = 0;

  /** `paint` gets amounts from 0 to 1. */
  constructor(private readonly paint: (id: string, amount: number) => void) {}

  /** Lights up this part and lets every other go dark. */
  show(id: string | null): void {
    if (id === this.lit) {
      return;
    }
    this.lit = id;
    if (id !== null && !this.amounts.has(id)) {
      this.amounts.set(id, 0);
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.advance(Infinity);
    } else if (!this.frame) {
      this.last = performance.now();
      this.frame = requestAnimationFrame(this.step);
    }
  }

  /** Forgets everything without painting, because the parts themselves are gone. */
  reset(): void {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.lit = null;
    this.amounts.clear();
  }

  private readonly step = (now: number): void => {
    this.frame = 0;
    this.advance(Math.max(0, now - this.last));
    this.last = now;
    if ([...this.amounts].some(([id, amount]) => id !== this.lit || amount < 1)) {
      this.frame = requestAnimationFrame(this.step);
    }
  };

  private advance(ms: number): void {
    for (const [id, before] of this.amounts) {
      const amount =
        id === this.lit
          ? Math.min(1, before + ms / FADE_IN_MS)
          : Math.max(0, before - ms / FADE_OUT_MS);
      if (amount !== before) {
        this.paint(id, amount);
      }
      if (amount === 0 && id !== this.lit) {
        this.amounts.delete(id);
      } else {
        this.amounts.set(id, amount);
      }
    }
  }
}
