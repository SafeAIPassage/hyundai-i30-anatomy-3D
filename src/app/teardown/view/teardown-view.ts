import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, Scroll } from '@angular/router';
import { filter } from 'rxjs';

import { LanguageChoice } from '../../language/language-choice';
import type { CameraView, Teardown } from '../model/teardown';
import {
  createTimeline,
  explorableParts,
  frameAt,
  holdProgress,
  mixViews,
  type TeardownFrame,
} from '../model/timeline';
// Types only: three and gsap must stay out of the first page load
import type { BuiltTeardown } from '../scene/build-teardown';
import type { ContentLoader, SceneView } from '../scene/scene-types';
import { StudioScene } from '../scene/studio-scene';
import type { ScreenBox, StudioStage } from '../scene/studio-stage';
import type { ScrollDriver } from '../scroll/scroll-driver';
import { CaptionFit } from './caption-fit';
import { Flight } from './flight';
import { type ExplorableScene, PartExplorer } from './part-explorer';
import { PartPopup } from './part-popup';
import { TeardownFinale } from './teardown-finale';
import { UI_TEXTS } from './ui-texts';

interface Scene {
  readonly built: BuiltTeardown;
  readonly toSceneView: (view: CameraView) => SceneView;
}

/** Takes any object apart while the visitor scrolls. */
@Component({
  selector: 'app-teardown-view',
  imports: [PartPopup, StudioScene, TeardownFinale],
  templateUrl: './teardown-view.html',
  styleUrl: './teardown-view.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeardownView {
  readonly teardown = input.required<Teardown>();

  private readonly language = inject(LanguageChoice);
  protected readonly ui = this.language.select(UI_TEXTS);
  /** The layout never changes with the language, so scene and scroll do not notice a switch. */
  protected readonly texts = computed(() => this.teardown().texts[this.language.current()]);
  protected readonly messages = computed(() => ({
    unsupported: this.ui().sceneUnsupported,
    failed: this.ui().sceneFailed,
  }));
  protected readonly timeline = computed(() => createTimeline(this.teardown().layout));
  protected readonly steps = computed(() => {
    const { layout } = this.teardown();
    const texts = this.texts();
    return this.timeline().steps.map(({ id }, index) => ({
      id,
      text: texts.steps[id],
      explorable: explorableParts(layout, index).length > 0,
    }));
  });
  /** The finale then has cards for them. */
  protected readonly opensPages = computed(() =>
    Object.values(this.teardown().layout.parts).some(({ opens }) => opens),
  );
  protected readonly captionIndex = signal(0);
  /** Those that can be asked about now. */
  protected readonly parts = computed(() =>
    explorableParts(this.teardown().layout, this.captionIndex()),
  );
  protected readonly explorer = signal<PartExplorer | null>(null);
  /** False until the router has settled the scroll position, so Back never flashes the first text. */
  protected readonly captionsReady = signal(false);
  /** Read out after a step button was used, never while scrolling. A new language clears it. */
  protected readonly status = linkedSignal({
    source: this.language.current,
    computation: () => '',
  });

  /** The camera has almost reached a part, and its page is about to open. */
  protected readonly leaving = signal(false);
  /** No room for the finale's button below the last text. */
  protected readonly crowded = signal(false);

  protected readonly content: ContentLoader = async (quality) => {
    const { buildTeardown, toSceneView } = await import('../scene/build-teardown');
    const built = buildTeardown(this.teardown().layout, quality);
    this.loaded = { built, toSceneView };
    return built;
  };

  private readonly section = viewChild.required<ElementRef<HTMLElement>>('section');
  private readonly rem = viewChild.required<ElementRef<HTMLElement>>('rem');
  private readonly captions = viewChild.required<ElementRef<HTMLElement>>('captions');
  private readonly finale = viewChild.required(TeardownFinale, { read: ElementRef });
  private readonly track = viewChild.required<ElementRef<HTMLElement>>('track');
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private readonly bar = viewChild.required<ElementRef<HTMLElement>>('bar');
  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');
  private readonly studio = viewChild.required(StudioScene);
  private readonly studioElement = viewChild.required(StudioScene, { read: ElementRef });
  private readonly partList = viewChild<ElementRef<HTMLElement>>('partList');
  private readonly popup = viewChild(PartPopup, { read: ElementRef });
  private readonly injector = inject(Injector);
  private readonly router = inject(Router);

  private loaded: Scene | null = null;
  private stage: StudioStage | null = null;
  /** What the scene shows now. Null means that it has to be set in full. */
  private shown: TeardownFrame | null = null;
  private driver: ScrollDriver | null = null;
  /** While it lasts, the camera belongs to it. Scrolling calls it off. */
  private flight: Flight | null = null;
  /** Only the latest driver may start. Raising the number ends a download in progress. */
  private driverRun = 0;
  private progress = 0;
  private reducedMotion = false;
  private rendered = false;
  private positioned = false;

  constructor() {
    const destroyRef = inject(DestroyRef);
    const visit = this.router.currentNavigation()?.id ?? 0;

    // Back restores the scroll position just after this event: show the right moment at once.
    // An event of an earlier, interrupted navigation says nothing about this visit.
    this.router.events
      .pipe(
        filter((event) => event instanceof Scroll && event.routerEvent.id >= visit),
        takeUntilDestroyed(),
      )
      .subscribe(() =>
        queueMicrotask(() => {
          this.positioned = true;
          if (this.rendered) {
            this.syncWithPage();
            this.captionsReady.set(true);
          }
        }),
      );

    afterNextRender(() => {
      const captionFit = this.createCaptionFit();
      const explorer = this.createExplorer();
      this.explorer.set(explorer);
      const query = matchMedia('(prefers-reduced-motion: reduce)');
      const onMotionChange = (): void => {
        this.reducedMotion = query.matches;
        this.syncWithPage();
        void this.startDriver();
      };
      query.addEventListener('change', onMotionChange);
      window.addEventListener('scroll', this.onScroll, { passive: true });
      destroyRef.onDestroy(() => {
        this.flight?.dispose();
        this.stopDriver();
        explorer.dispose();
        captionFit.dispose();
        query.removeEventListener('change', onMotionChange);
        window.removeEventListener('scroll', this.onScroll);
        this.onStageLost();
      });
      onMotionChange();
      this.rendered = true;
      this.captionsReady.set(this.positioned);
    });
  }

  protected onStageReady(stage: StudioStage): void {
    this.stage = stage;
    this.shown = null;
    this.render(this.driver ? this.progress : this.readProgress());
    this.explorer()?.setScene(this.explorableScene(stage));
  }

  protected onStageLost(): void {
    this.stage = null;
    this.loaded = null;
    this.shown = null;
    this.explorer()?.setScene(null);
    this.flight?.cancel();
  }

  protected isPinned(id: string): boolean {
    const open = this.explorer()?.open();
    return open?.id === id && open.pinned;
  }

  protected pinFromList(id: string): void {
    if (!this.flight) {
      this.explorer()?.pinFromList(id);
    }
  }

  /** Moves the camera to a part, then opens its page. The page never scrolls, so Back finds this place. */
  protected lookInside(id: string): void {
    const { opens, approach } = this.teardown().layout.parts[id];
    if (!opens || this.flight) {
      return;
    }
    const { stage, loaded } = this;
    const from = this.shown?.view;
    const to =
      from &&
      loaded?.built.viewOf(id, {
        azimuth: approach ?? from.azimuth,
        elevation: from.elevation,
      });
    if (this.reducedMotion || !stage || !loaded || !from || !to) {
      void this.router.navigateByUrl(opens);
      return;
    }
    this.explorer()?.dismiss();
    const flight = new Flight({
      onMove: (share) => stage.setView(loaded.toSceneView(mixViews(from, to, share))),
      onFade: () => this.leaving.set(true),
      onArrive: () => {
        this.router.navigateByUrl(opens).then((opened) => {
          if (!opened) {
            flight.cancel();
          }
        }, flight.cancel);
      },
      onCancel: () => {
        this.flight = null;
        this.leaving.set(false);
        this.shown = null;
        this.render(this.progress);
      },
    });
    this.flight = flight;
  }

  protected goToStep(index: number): void {
    this.status.set('');
    this.driver?.glideTo(holdProgress(this.timeline(), index), () => {
      const { title, sentence } = this.steps()[index].text;
      this.status.set(`${title}. ${sentence}`);
    });
  }

  protected reassemble(): void {
    this.driver?.glideTo(0, () => this.title().nativeElement.focus({ preventScroll: true }));
  }

  /** The only place that shows a moment of the teardown. It depends on nothing but its argument. */
  private render(progress: number): void {
    this.progress = progress;
    if (this.flight) {
      return;
    }
    const timeline = this.timeline();
    const last = timeline.steps.length - 1;
    let frame = frameAt(timeline, progress);
    let bar = progress;
    if (this.reducedMotion) {
      // Whole steps only, each at rest
      bar = last ? frame.captionIndex / last : 0;
      frame = frameAt(timeline, holdProgress(timeline, frame.captionIndex));
    }
    if (frame.captionIndex !== this.captionIndex()) {
      this.explorer()?.stepChanging();
      this.captionIndex.set(frame.captionIndex);
    }
    this.bar().nativeElement.style.transform = `scaleY(${bar})`;
    this.renderScene(frame);
  }

  private renderScene(frame: TeardownFrame): void {
    if (!this.stage || !this.loaded) {
      return;
    }
    const { shown } = this;
    const atRest =
      shown?.stepIndex === frame.stepIndex && shown.phase === 'hold' && frame.phase === 'hold';
    if (atRest) {
      return;
    }
    this.shown = frame;

    const moved = this.loaded.built.apply(frame);
    this.stage.setView(this.loaded.toSceneView(frame.view));
    this.stage.invalidate(moved ? 'content' : 'view');
    this.explorer()?.sceneMoved();
  }

  private createCaptionFit(): CaptionFit {
    return new CaptionFit({
      root: this.section().nativeElement,
      panel: this.panel().nativeElement,
      rem: this.rem().nativeElement,
      captions: this.captions().nativeElement,
      sceneTop: () => this.studio().safeArea().top,
      button: () =>
        this.opensPages() ? null : this.finale().nativeElement.querySelector('.finale__button'),
      onCrowded: (crowded) => this.crowded.set(crowded),
    });
  }

  private createExplorer(): PartExplorer {
    return new PartExplorer(
      {
        scene: this.studioElement().nativeElement,
        panel: this.panel().nativeElement,
        title: this.title().nativeElement,
        list: () => this.partList()?.nativeElement,
        popup: () => this.popup()?.nativeElement,
        area: () => this.studio().safeArea(),
        parts: this.parts,
      },
      this.injector,
    );
  }

  private explorableScene(stage: StudioStage): ExplorableScene | null {
    const built = this.loaded?.built;
    if (!built) {
      return null;
    }
    const areaOf = ({ left, top, right, bottom }: ScreenBox): number =>
      (right - left) * (bottom - top);
    const boxesOf = (id: string, piece?: number): readonly ScreenBox[] => {
      const pieces = built.parts.get(id)?.pieces ?? [];
      return (piece === undefined ? pieces : pieces.slice(piece, piece + 1))
        .flatMap((group) => stage.screenBox(group) ?? [])
        .sort((a, b) => areaOf(b) - areaOf(a));
    };
    return {
      pickAt: (x, y) => (this.flight ? null : built.pieceOf(stage.pick(x, y))),
      boxOf: (id, piece) => boxesOf(id, piece)[0] ?? null,
      boxesOf: (id) => boxesOf(id),
      highlight: (id, amount) => {
        built.highlight(id, amount);
        stage.invalidate('view');
      },
    };
  }

  private async startDriver(): Promise<void> {
    this.stopDriver();
    const run = this.driverRun;
    try {
      const { ScrollDriver } = await import('../scroll/scroll-driver');
      if (run === this.driverRun) {
        this.driver = new ScrollDriver(this.track().nativeElement, this.panel().nativeElement, {
          smooth: !this.reducedMotion,
          onProgress: (progress) => this.render(progress),
        });
      }
    } catch (error) {
      // The page still follows the scrollbar, only without smoothing
      console.error('Smooth scrolling could not be started.', error);
    }
  }

  private stopDriver(): void {
    this.driverRun++;
    this.driver?.dispose();
    this.driver = null;
  }

  private syncWithPage(): void {
    if (this.driver) {
      this.driver.settle();
    } else {
      this.render(this.readProgress());
    }
  }

  /** Until the driver has arrived. */
  private readonly onScroll = (): void => {
    if (!this.driver) {
      this.render(this.readProgress());
    }
  };

  private readProgress(): number {
    const track = this.track().nativeElement;
    const range = track.offsetHeight - this.panel().nativeElement.offsetHeight;
    const scrolled = -track.getBoundingClientRect().top;
    return range > 0 ? Math.min(1, Math.max(0, scrolled / range)) : 0;
  }
}
