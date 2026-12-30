import { afterNextRender, type Injector, signal } from '@angular/core';

import { PartGlow } from './part-glow';
import { type PartHit, PartPointer } from './part-pointer';
import type { Placement, Rect, WindowPoint } from './place-popup';

/** The part whose popup is open. */
export interface OpenPart {
  readonly id: string;
  /** Opened by a press, so it stays. Otherwise it is only a preview. */
  readonly pinned: boolean;
  /** Shows the technical lines. */
  readonly expanded: boolean;
  readonly from: 'pointer' | 'list';
}

/** What the explorer needs from the 3D scene. */
export interface ExplorableScene {
  /** The nearest piece at this point of the window. */
  pickAt(x: number, y: number): PartHit | null;
  /** Without a piece: the one that looks largest. */
  boxOf(id: string, piece?: number): Rect | null;
  /** All pieces that can be seen, the largest first. */
  boxesOf(id: string): readonly Rect[];
  /** From 0, its own colour, to 1, fully lit. */
  highlight(id: string, amount: number): void;
}

export interface ExplorerPage {
  readonly scene: HTMLElement;
  readonly panel: HTMLElement;
  readonly list: () => HTMLElement | undefined;
  readonly popup: () => HTMLElement | undefined;
  /** Takes the focus when there is no list. */
  readonly title: HTMLElement;
  /** The part of the window that header, text and dock leave free. */
  readonly area: () => Rect;
  /** Parts that can be explored now. */
  readonly parts: () => readonly string[];
}

/** No room for a popup beside the parts: a phone, upright or sideways. */
const DOCKED = '(max-width: 559.98px), (min-width: 560px) and (max-height: 480px)';
const MIN_AREA = { width: 300, height: 220 };
/** Text this large needs a popup that would hide its part. The place of the step text is free of parts. */
const LARGE_REM = 20;
const EDGE = 8;

const OPEN_DELAY_MS = 80;
/** Bridges the small gaps between pieces. */
const CLOSE_DELAY_MS = 120;
/** A pinned popup survives the jitter of a finger, but not scrolling on. */
const SCROLL_TO_CLOSE = 24;
/** A part that moved less than this keeps its popup where it is. */
const MOVED = 8;

/** Decides which part is lit and whose popup is open, for mouse, touch and keyboard alike. */
export class PartExplorer {
  readonly open = signal<OpenPart | null>(null);
  readonly placement = signal<Placement | null>(null);
  readonly docked = signal(false);
  /** The visitor knows how it works, so the hint can go. */
  readonly discovered = signal(false);

  private readonly glow = new PartGlow((id, amount) => this.scene?.highlight(id, amount));
  private readonly query = matchMedia(DOCKED);
  private readonly pointer: PartPointer;

  private scene: ExplorableScene | null = null;
  /** Closed on purpose under a resting mouse: stays off until the mouse goes elsewhere. */
  private dismissed: string | null = null;
  private piece: number | undefined;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private openedAt = 0;
  private pageSize: string;
  private resizing = false;
  private returningFocus = false;

  constructor(
    private readonly page: ExplorerPage,
    private readonly injector: Injector,
  ) {
    this.pageSize = this.readPageSize();
    this.pointer = new PartPointer(page.scene, {
      pickAt: (x, y) => this.pickAt(x, y),
      boxOf: ({ id, piece }) => this.scene?.boxOf(id, piece) ?? null,
      onHover: (hit) => this.onHover(hit),
      onPress: (hit, point) => this.onPress(hit, point),
      onCalm: () => this.onCalm(),
    });
    window.addEventListener('scroll', this.onScroll, { passive: true });
    window.addEventListener('resize', this.onResize);
    document.addEventListener('click', this.onDocumentClick);
    document.addEventListener('keydown', this.onKeydown);
  }

  dispose(): void {
    this.setScene(null);
    this.pointer.dispose();
    window.removeEventListener('scroll', this.onScroll);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('click', this.onDocumentClick);
    document.removeEventListener('keydown', this.onKeydown);
  }

  /** Null when the scene is gone. The list works without it. */
  setScene(scene: ExplorableScene | null): void {
    this.close();
    this.glow.reset();
    this.scene = scene;
    this.pointer.pause();
  }

  /** Parts or camera have moved. */
  sceneMoved(): void {
    this.pointer.pause();
    this.closeHoverPreview();
  }

  /** Call it before the list of parts changes, while the old buttons still exist. */
  stepChanging(): void {
    const { list, title } = this.page;
    const hadFocus = contains(list(), document.activeElement);
    this.close();
    if (hadFocus || contains(list(), document.activeElement)) {
      // The focused button is about to go
      (list() ?? title).focus({ preventScroll: true });
      afterNextRender(
        () => {
          if (!list()) {
            title.focus({ preventScroll: true });
          }
        },
        { injector: this.injector },
      );
    }
  }

  previewFromList(id: string): void {
    if (!this.returningFocus && !this.open()?.pinned) {
      this.show({ id, pinned: false, expanded: false, from: 'list' }, undefined, null);
    }
  }

  leaveList(): void {
    const open = this.open();
    if (open && !open.pinned && open.from === 'list') {
      this.close();
    }
  }

  pinFromList(id: string): void {
    this.pin(id, 'list', undefined, null);
    afterNextRender(() => this.page.popup()?.focus({ preventScroll: true }), {
      injector: this.injector,
    });
  }

  /** The part before or after the open one, in a loop. */
  step(by: -1 | 1): void {
    const open = this.open();
    if (open) {
      const parts = this.page.parts();
      const index = (parts.indexOf(open.id) + by + parts.length) % parts.length;
      this.show({ ...open, id: parts[index] }, undefined, null);
    }
  }

  setExpanded(expanded: boolean): void {
    this.open.update((open) => open && { ...open, expanded });
  }

  /** Closed on purpose, with the button or Escape. */
  dismiss(click?: MouseEvent): void {
    // The part behind the close button would otherwise light up at once
    this.dismissed = click?.detail
      ? (this.pickAt(click.clientX, click.clientY)?.id ?? null)
      : this.partUnderMouse();
    this.close();
  }

  /**
   * Tab has left the popup, which stands at the end of the page. Focus goes on from the button
   * of the open part: forwards to the next part, backwards to that button itself. After the last
   * part it stops there too, because the next control would scroll the page to its end.
   */
  leaveByTab(event: KeyboardEvent): void {
    this.open.update((open) => open && { ...open, from: 'list' });
    this.dismiss();
    // From there the browser goes on to the next button by itself
    if (event.shiftKey || this.page.list()?.lastElementChild === document.activeElement) {
      event.preventDefault();
    }
  }

  /** Looked up afresh, because the page may have moved since the last pointer event. */
  private partUnderMouse(): string | null {
    const { point } = this.pointer;
    return point && (this.pickAt(point.x, point.y)?.id ?? null);
  }

  private pickAt(x: number, y: number): PartHit | null {
    const hit = this.scene?.pickAt(x, y) ?? null;
    // Whatever stands in front hides the rest, even if it has nothing to say itself
    return hit && this.page.parts().includes(hit.id) ? hit : null;
  }

  private onHover(hit: PartHit | null): void {
    if (hit?.id !== this.dismissed) {
      this.dismissed = null;
    }
    const open = this.open();
    if (open?.pinned) {
      return;
    }
    clearTimeout(this.timer);
    if (!hit || hit.id === this.dismissed) {
      this.timer = setTimeout(() => this.close(), CLOSE_DELAY_MS);
      return;
    }
    this.glow.show(hit.id);
    if (open?.id === hit.id) {
      return;
    }
    const preview = (): void =>
      this.show(
        { id: hit.id, pinned: false, expanded: false, from: 'pointer' },
        hit.piece,
        this.pointer.point,
      );
    if (open) {
      preview();
    } else {
      this.timer = setTimeout(preview, OPEN_DELAY_MS);
    }
  }

  private onPress(hit: PartHit | null, point: WindowPoint): void {
    if (hit) {
      this.pin(hit.id, 'pointer', hit.piece, point);
    } else {
      this.close();
    }
  }

  private pin(
    id: string,
    from: OpenPart['from'],
    piece: number | undefined,
    point: WindowPoint | null,
  ): void {
    const open = this.open();
    this.dismissed = null;
    if (open?.id === id) {
      // Stays where it is, so nothing jumps under the mouse
      clearTimeout(this.timer);
      this.setOpen({ ...open, pinned: true, from });
      this.openedAt = window.scrollY;
    } else {
      this.show({ id, pinned: true, expanded: false, from }, piece, point);
    }
  }

  private show(part: OpenPart, piece: number | undefined, point: WindowPoint | null): void {
    clearTimeout(this.timer);
    this.piece = piece;
    this.openedAt = window.scrollY;
    this.setOpen(part);
    this.glow.show(part.id);
    this.place(this.scene?.boxOf(part.id, piece) ?? null, point);
    this.discovered.set(true);
  }

  /**
   * The page follows a moment later. Until then a quick Tab must not reach buttons of a popup
   * that is closing or turning into a preview: the focus would vanish with them.
   */
  private setOpen(part: OpenPart | null): void {
    const popup = this.page.popup();
    if (popup) {
      popup.inert = !part?.pinned;
    }
    this.open.set(part);
  }

  private place(anchor: Rect | null, pointer: WindowPoint | null): void {
    const free = this.page.area();
    const area: Rect = {
      left: Math.max(free.left, 0) + EDGE,
      top: Math.max(free.top, 0) + EDGE,
      right: Math.min(free.right, document.documentElement.clientWidth) - EDGE,
      bottom: Math.min(free.bottom, window.innerHeight) - EDGE,
    };
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    this.docked.set(
      this.query.matches ||
        rem >= LARGE_REM ||
        area.right - area.left < MIN_AREA.width ||
        area.bottom - area.top < MIN_AREA.height,
    );
    const open = this.open();
    const pieces = (open && this.scene?.boxesOf(open.id)) ?? [];
    this.placement.set({ anchor, pieces, pointer, area });
  }

  private close(): void {
    clearTimeout(this.timer);
    this.glow.show(null);
    const open = this.open();
    if (!open) {
      return;
    }
    if (contains(this.page.popup(), document.activeElement)) {
      this.returnFocus(open);
    }
    this.setOpen(null);
  }

  private returnFocus({ id, from }: OpenPart): void {
    const list = this.page.list();
    // Someone who used the mouse expects the space bar to scroll, not to press a button
    const button =
      from === 'list'
        ? list?.querySelector<HTMLElement>(`[data-part="${CSS.escape(id)}"]`)
        : undefined;
    this.returningFocus = true;
    (button ?? list ?? this.page.title).focus({ preventScroll: true });
    this.returningFocus = false;
  }

  private closeHoverPreview(): void {
    const open = this.open();
    if (!open || (!open.pinned && open.from === 'pointer')) {
      this.dismissed = null;
      this.close();
    }
  }

  /** Everything rests again: a part that moved takes its popup along. */
  private onCalm(): void {
    const { resizing } = this;
    this.resizing = false;
    if (this.pointer.point && this.partUnderMouse() !== this.dismissed) {
      // Something else has come to rest under the mouse
      this.dismissed = null;
    }
    const open = this.open();
    const before = this.placement()?.anchor;
    if (!open) {
      return;
    }
    const anchor = this.scene?.boxOf(open.id, this.piece) ?? null;
    if (resizing || movedFar(before ?? null, anchor)) {
      this.place(anchor, null);
    }
  }

  private readonly onScroll = (): void => {
    this.pointer.pause();
    this.closeHoverPreview();
    if (this.resizing) {
      // The page itself keeps the visitor in the same step
      this.openedAt = window.scrollY;
    } else if (this.open()?.pinned && Math.abs(window.scrollY - this.openedAt) >= SCROLL_TO_CLOSE) {
      this.close();
    }
  };

  private readonly onResize = (): void => {
    // A phone's address bar also resizes the window, but not the page
    const size = this.readPageSize();
    if (size !== this.pageSize) {
      this.pageSize = size;
      this.resizing = true;
    }
    this.pointer.pause();
    this.closeHoverPreview();
    if (this.open()) {
      // Inside the new window at once. It finds its part again when everything rests.
      this.place(this.placement()?.anchor ?? null, null);
    }
  };

  private readonly onDocumentClick = (event: MouseEvent): void => {
    const path = event.composedPath();
    const { scene, list, popup } = this.page;
    const own = [scene, list(), popup()];
    const keepsPopup = path.some(
      (element) => element instanceof Element && element.matches('[data-keeps-popup]'),
    );
    if (this.open() && !keepsPopup && !own.some((element) => element && path.includes(element))) {
      this.close();
    }
  };

  private readonly onKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && !event.defaultPrevented && this.open()) {
      this.dismiss();
    }
  };

  private readPageSize(): string {
    return `${window.innerWidth} ${this.page.panel.offsetHeight}`;
  }
}

function contains(element: HTMLElement | undefined, target: Element | null): boolean {
  return element?.contains(target) ?? false;
}

function movedFar(a: Rect | null, b: Rect | null): boolean {
  if (!a || !b) {
    return a !== b;
  }
  return (['left', 'top', 'right', 'bottom'] as const).some(
    (side) => Math.abs(a[side] - b[side]) > MOVED,
  );
}
