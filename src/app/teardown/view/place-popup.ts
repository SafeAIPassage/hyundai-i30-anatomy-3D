/** In pixels of the window. */
export interface Rect {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export interface WindowPoint {
  readonly x: number;
  readonly y: number;
}

export interface Placement {
  /** What the popup is about. Null if it cannot be seen. */
  readonly anchor: Rect | null;
  /** Every piece of the part. They stay in view as well, if there is a choice. */
  readonly pieces: readonly Rect[];
  /** Null if the part was not chosen with a pointer. */
  readonly pointer: WindowPoint | null;
  /** Where the popup may be. */
  readonly area: Rect;
}

interface Size {
  readonly width: number;
  readonly height: number;
}

export interface Position {
  readonly left: number;
  readonly top: number;
  /** Beyond this the popup scrolls inside. */
  readonly maxHeight: number;
}

type Corner = Pick<Position, 'left' | 'top'>;

/** Between the popup and what it describes. */
const GAP = 16;
/** Stays free on every side of the pointer. */
const POINTER_ROOM = 24;
/** A popup that may scroll is never pressed flatter than this. */
const MIN_HEIGHT = 220;
/** Hidden share of a part. Above the first it looks for a clearly better place, above the second for any better one. */
const SOME = 1 / 3;
const TOO_MUCH = 1 / 2;
/** Clearly better: hides less than this share of what it hid before. */
const CLEAR_GAIN = 0.65;

/**
 * Beside the part if there is room. If not, a popup that `mayScroll` becomes lower to leave
 * the part in view. The last resort is the corner that covers the least of it. If the
 * popup would hide much of a part in many pieces, it goes to a corner or beside the pointer, lower if it `mayScroll`.
 */
export function placePopup(
  { anchor, pieces, pointer, area }: Placement,
  size: Size,
  mayScroll = false,
): Position {
  const { width } = size;
  const maxHeight = area.bottom - area.top;
  const height = Math.min(size.height, maxHeight);
  const lastLeft = Math.max(area.left, area.right - width);
  const lastTop = Math.max(area.top, area.bottom - height);
  if (!anchor) {
    return { left: Math.round(lastLeft), top: Math.round(area.top), maxHeight };
  }

  const x = pointer?.x ?? (anchor.left + anchor.right) / 2;
  const y = pointer?.y ?? (anchor.top + anchor.bottom) / 2;
  const left = clamp(x - width / 2, area.left, lastLeft);
  const top = clamp(y - height / 2, area.top, lastTop);
  const pointerRoom = pointer && {
    left: x - POINTER_ROOM,
    top: y - POINTER_ROOM,
    right: x + POINTER_ROOM,
    bottom: y + POINTER_ROOM,
  };

  const clearOfPointer = (at: Corner, tall = height): boolean =>
    !pointerRoom || overlap(rectAt(at, { width, height: tall }), pointerRoom) === 0;
  const fits = (at: Corner): boolean =>
    at.left >= area.left && at.left <= lastLeft && at.top >= area.top && at.top <= lastTop;

  const beside: readonly Corner[] = [
    { left: anchor.right + GAP, top },
    { left: anchor.left - GAP - width, top },
    { left, top: anchor.top - GAP - height },
    { left, top: anchor.bottom + GAP },
  ];
  const corners = (tall: number): readonly Corner[] => {
    const low = Math.max(area.top, area.bottom - tall);
    return [
      { left: lastLeft, top: area.top },
      { left: area.left, top: area.top },
      { left: lastLeft, top: low },
      { left: area.left, top: low },
    ];
  };
  /** At the upper or lower edge, as close to the pointer as it may be. */
  const besidePointer = (tall: number): readonly Corner[] =>
    pointer
      ? [x + POINTER_ROOM, x - POINTER_ROOM - width]
          .filter((at) => at >= area.left && at <= lastLeft)
          .flatMap((at) => [
            { left: at, top: area.top },
            { left: at, top: Math.max(area.top, area.bottom - tall) },
          ])
      : [];
  const covered = (at: Corner): number =>
    overlap(rectAt(at, { width, height }), anchor) +
    (clearOfPointer(at) ? 0 : Number.MAX_SAFE_INTEGER / 2);

  const hidden = (at: Corner): number => overlapAll(rectAt(at, { width, height }), pieces);

  const place = (at: Corner, tall = maxHeight): Position => ({
    left: Math.round(at.left),
    top: Math.round(at.top),
    maxHeight: tall,
  });
  const lowered = (): Position | null => {
    const above = anchor.top - GAP - area.top;
    const below = area.bottom - anchor.bottom - GAP;
    const room = Math.floor(Math.max(above, below));
    const at = { left, top: above >= below ? area.top : anchor.bottom + GAP };
    return mayScroll && room >= MIN_HEIGHT && clearOfPointer(at, room) ? place(at, room) : null;
  };

  const [free] = beside
    .filter((at) => fits(at) && clearOfPointer(at))
    .sort((a, b) => hidden(a) - hidden(b));
  const chosen =
    (free ? place(free) : lowered()) ??
    place(corners(height).reduce((a, b) => (covered(b) < covered(a) ? b : a)));

  // Beside one piece it may still stand in front of all the others
  const lost = (at: Position): number => hiddenShare(shownAt(at, size), anchor, pieces);
  const heights = mayScroll && height > MIN_HEIGHT ? [height, MIN_HEIGHT] : [height];
  return heights.reduce((best, tall) => {
    if (lost(best) <= SOME) {
      return best;
    }
    const [other] = [...corners(tall), ...besidePointer(tall)]
      .filter((at) => clearOfPointer(at, tall))
      .map((at) => place(at, tall === height ? maxHeight : tall))
      .sort((a, b) => overlapAll(shownAt(a, size), pieces) - overlapAll(shownAt(b, size), pieces));
    if (!other) {
      return best;
    }
    const share =
      overlapAll(shownAt(other, size), pieces) / overlapAll(shownAt(best, size), pieces);
    return share < (lost(best) > TOO_MUCH ? 1 : CLEAR_GAIN) ? other : best;
  }, chosen);
}

/**
 * After the popup has grown or shrunk: stays on its side and moves only up or down,
 * unless it would then hide more of the piece it describes, or too much of the whole part.
 */
export function replacePopup(
  placement: Placement,
  before: Position & Size,
  size: Size,
  mayScroll: boolean,
): Position {
  const { anchor, pieces, area } = placement;
  const maxHeight = area.bottom - area.top;
  const height = Math.min(size.height, maxHeight);
  const top = Math.round(clamp(before.top, area.top, Math.max(area.top, area.bottom - height)));
  const kept = { left: before.left, top, maxHeight };
  if (!anchor) {
    return kept;
  }
  const now = shownAt(kept, size);
  const earlier = shownAt(before, before);
  const worse =
    overlap(now, anchor) > overlap(earlier, anchor) ||
    (hiddenShare(now, anchor, pieces) > TOO_MUCH &&
      overlapAll(now, pieces) > overlapAll(earlier, pieces));
  return worse ? placePopup(placement, size, mayScroll) : kept;
}

/** Of the piece it describes or of all pieces together, whichever is hidden more. */
function hiddenShare(popup: Rect, anchor: Rect, pieces: readonly Rect[]): number {
  const all = pieces.reduce((sum, piece) => sum + overlap(piece, piece), 0);
  return Math.max(
    overlap(popup, anchor) / (overlap(anchor, anchor) || 1),
    overlapAll(popup, pieces) / (all || 1),
  );
}

function shownAt(at: Position, { width, height }: Size): Rect {
  return rectAt(at, { width, height: Math.min(height, at.maxHeight) });
}

function overlapAll(a: Rect, others: readonly Rect[]): number {
  return others.reduce((sum, b) => sum + overlap(a, b), 0);
}

function rectAt({ left, top }: Corner, { width, height }: Size): Rect {
  return { left, top, right: left + width, bottom: top + height };
}

function overlap(a: Rect, b: Rect): number {
  const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return width > 0 && height > 0 ? width * height : 0;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
