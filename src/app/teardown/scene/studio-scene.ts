import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

import type { ContentLoader, Quality, SceneContent, SceneState, Viewport } from './scene-types';
// Type only: three must stay out of the first page load
import type { StudioStage } from './studio-stage';

const RESTORE_TIMEOUT_MS = 5000;

/** Shows 3D content in the studio, and owns the WebGL context from first use to release. */
@Component({
  selector: 'app-studio-scene',
  templateUrl: './studio-scene.html',
  styleUrl: './studio-scene.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudioScene {
  readonly content = input.required<ContentLoader>();
  /** Describes the picture to people who cannot see it. */
  readonly label = input.required<string>();
  /** Shown in place of the picture. */
  readonly messages = input.required<Readonly<Record<'unsupported' | 'failed', string>>>();

  /**
   * Fires just before the first draw: apply pose and view at once, so no wrong picture is ever seen.
   * Also fires after a restored context.
   */
  readonly stageReady = output<StudioStage>();
  /** The last stage is gone. Forget it and its content. */
  readonly stageLost = output<void>();

  protected readonly state = signal<SceneState>('loading');
  protected readonly message = computed(() => {
    const state = this.state();
    return state === 'unsupported' || state === 'failed' ? this.messages()[state] : '';
  });

  private readonly destroyRef = inject(DestroyRef);
  private readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly safeRef = viewChild.required<ElementRef<HTMLElement>>('safe');

  private stage: StudioStage | null = null;
  /** Only the latest run may touch the scene. Raising the number ends the one in progress. */
  private run = 0;

  constructor() {
    afterNextRender(() => this.start());
  }

  /** The part of the window that header, text and dock leave free. */
  safeArea(): DOMRect {
    return this.safeRef().nativeElement.getBoundingClientRect();
  }

  private start(): void {
    const canvas = this.canvasRef().nativeElement;
    // The attributes three itself asks for. It then receives this same context.
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      depth: true,
      stencil: false,
    });
    if (!gl) {
      this.state.set('unsupported');
      return;
    }
    // Cannot be fetched any more while a context is lost
    const contextControl = gl.getExtension('WEBGL_lose_context');

    let restoreTimer: ReturnType<typeof setTimeout> | undefined;
    const onLost = (event: Event): void => {
      event.preventDefault();
      this.run++;
      this.stageLost.emit();
      // Now, not after the restore: old resources do not belong to the new context
      this.releaseStage();
      this.state.set('loading');
      clearTimeout(restoreTimer);
      restoreTimer = setTimeout(() => this.state.set('failed'), RESTORE_TIMEOUT_MS);
    };
    const onRestored = (): void => {
      clearTimeout(restoreTimer);
      void this.load();
    };
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    const stopWatchingSize = this.watchSize();

    this.destroyRef.onDestroy(() => {
      this.run++;
      clearTimeout(restoreTimer);
      stopWatchingSize();
      // Before the release below, so that leaving is not mistaken for a real loss
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      this.releaseStage();
      if (!gl.isContextLost()) {
        contextControl?.loseContext();
      }
    });

    void this.load();
  }

  private async load(): Promise<void> {
    const run = ++this.run;
    const quality = chooseQuality();
    this.state.set('loading');

    let loading: Promise<SceneContent> | undefined;
    let handedOver = false;
    try {
      loading = this.content()(quality);
      const [{ StudioStage }, content] = await Promise.all([import('./studio-stage'), loading]);
      if (run !== this.run) {
        return;
      }
      this.stage = new StudioStage(this.canvasRef().nativeElement, quality, this.readViewport());
      handedOver = true;
      await this.stage.setContent(content);
      if (run !== this.run) {
        return;
      }
      this.stageReady.emit(this.stage);
      this.stage.show();
      this.state.set('ready');
    } catch (error) {
      if (run === this.run) {
        this.releaseStage();
        this.state.set('failed');
        console.error('The 3D view could not be started.', error);
      }
    } finally {
      if (!handedOver) {
        // May still arrive, for example when only the other download failed
        loading?.then(
          (content) => content.dispose(),
          () => undefined,
        );
      }
    }
  }

  private releaseStage(): void {
    this.stage?.dispose();
    this.stage = null;
  }

  private readViewport(): Viewport {
    const canvas = this.canvasRef().nativeElement.getBoundingClientRect();
    const safe = this.safeRef().nativeElement.getBoundingClientRect();
    return {
      width: Math.max(1, canvas.width),
      height: Math.max(1, canvas.height),
      pixelRatio: devicePixelRatio,
      safe: {
        left: safe.left - canvas.left,
        top: safe.top - canvas.top,
        width: safe.width,
        height: safe.height,
      },
    };
  }

  /** Follows the size of the scene and moves between screens. Returns the function to stop. */
  private watchSize(): () => void {
    const canvas = this.canvasRef().nativeElement;
    const update = (): void => {
      if (canvas.clientWidth && canvas.clientHeight) {
        this.stage?.resize(this.readViewport());
      }
    };
    const observer = new ResizeObserver(update);
    observer.observe(canvas);
    observer.observe(this.safeRef().nativeElement);

    // The query matches one resolution only, so each change needs a new one
    let resolution: MediaQueryList;
    const watchResolution = (): void => {
      resolution = matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
      resolution.addEventListener('change', onResolution, { once: true });
    };
    const onResolution = (): void => {
      watchResolution();
      update();
    };
    watchResolution();

    return () => {
      observer.disconnect();
      resolution.removeEventListener('change', onResolution);
    };
  }
}

/** Phones get a lighter scene. */
function chooseQuality(): Quality {
  const isPhone =
    matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
  return isPhone ? 'low' : 'high';
}
