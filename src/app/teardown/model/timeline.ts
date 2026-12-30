import type { CameraView, Destination, Piece, Pose, Shape, TeardownLayout, Vec3 } from './teardown';

/** Pace of every step, as shares of its length: pieces travel, then rest, then the view moves on. */
const SEPARATED = 0.35;
const HELD = 0.7;

const ZERO: Vec3 = [0, 0, 0];

export type Phase = 'separate' | 'hold' | 'move-on';

/** Rotation in degrees. */
export interface SolidPose {
  readonly position: Vec3;
  readonly rotation: Vec3;
}

export interface PartFrame {
  /** One pose for each piece that `expandPieces` returns, in the same order. */
  readonly poses: readonly SolidPose[];
  /** 1 is full colour, 0 is faded back. */
  readonly focus: number;
}

export interface TeardownFrame {
  readonly stepIndex: number;
  /** The step whose text to show: the next one from the middle of `move-on`. */
  readonly captionIndex: number;
  readonly stepId: string;
  readonly phase: Phase;
  readonly view: CameraView;
  readonly parts: ReadonlyMap<string, PartFrame>;
}

interface TimedStep {
  readonly id: string;
  readonly from: number;
  readonly separated: number;
  readonly held: number;
  readonly to: number;
  readonly turn: number;
  readonly view: CameraView;
  readonly hasParts: boolean;
}

interface Leg {
  readonly from: number;
  readonly to: number;
  readonly end: Destination;
}

interface TimedPiece {
  readonly start: Pose;
  readonly legs: readonly Leg[];
}

interface TimedPart {
  readonly id: string;
  readonly stepIndex: number;
  readonly pieces: readonly TimedPiece[];
}

/** A layout with every moment worked out as progress from 0 to 1. */
export interface Timeline {
  /** Total scroll length in screen heights. */
  readonly screens: number;
  readonly steps: readonly TimedStep[];
  readonly parts: readonly TimedPart[];
}

/** Adds the matching copy after each mirrored piece. */
export function expandPieces(pieces: readonly Piece[]): readonly Piece[] {
  return pieces.flatMap((piece) => (piece.mirrored ? [piece, mirrorPiece(piece)] : [piece]));
}

export function createTimeline(layout: TeardownLayout): Timeline {
  const parts = Object.entries(layout.parts);
  parts.forEach(([id, part]) => checkMoves(id, part.step, part.pieces));

  const steps = timeSteps(layout);
  const indexOf = (stepId: string): number => steps.findIndex((step) => step.id === stepId);

  const timePiece = (piece: Piece, ownStep: string): TimedPiece => ({
    start: piece.start,
    legs: [{ ...piece.end, step: ownStep }, ...(piece.alsoMoves ?? [])]
      .map((end): Leg => {
        const { from, separated } = steps[indexOf(end.step)];
        const [begin, finish] = end.during ?? [0, 1];
        return { from: mix(from, separated, begin), to: mix(from, separated, finish), end };
      })
      .sort((a, b) => a.from - b.from),
  });

  return {
    screens: totalLength(layout),
    steps,
    parts: parts.map(([id, part]) => ({
      id,
      stepIndex: indexOf(part.step),
      pieces: expandPieces(part.pieces).map((piece) => timePiece(piece, part.step)),
    })),
  };
}

/**
 * Everything about one scroll point. It depends on nothing but its arguments,
 * so the same point looks the same however the visitor got there.
 */
export function frameAt(timeline: Timeline, progress: number): TeardownFrame {
  const { steps } = timeline;
  const last = steps.length - 1;
  const p = Math.min(1, Math.max(0, progress || 0));
  const found = steps.findIndex((step) => p < step.to);
  const stepIndex = found < 0 ? last : found;
  const nextIndex = Math.min(stepIndex + 1, last);
  const step = steps[stepIndex];

  const phase = phaseAt(step, stepIndex === last, p);
  const blend = phase === 'move-on' ? ease((p - step.held) / (step.to - step.held)) : 0;
  const turned =
    step.turn * (1 - ease(Math.min(1, (p - step.from) / (step.separated - step.from))));
  const view = { ...step.view, azimuth: step.view.azimuth - turned };
  const focusIn = (part: TimedPart, index: number): number =>
    !steps[index].hasParts || part.stepIndex === index ? 1 : 0;

  return {
    stepIndex,
    captionIndex: blend >= 0.5 ? nextIndex : stepIndex,
    stepId: step.id,
    phase,
    view: mixViews(view, steps[nextIndex].view, blend),
    parts: new Map(
      timeline.parts.map((part): [string, PartFrame] => [
        part.id,
        {
          poses: part.pieces.map((piece) => poseAt(piece, p)),
          focus: mix(focusIn(part, stepIndex), focusIn(part, nextIndex), blend),
        },
      ]),
    ),
  };
}

/** The middle of a step's hold: for still steps, and for scrolling to a step. */
export function holdProgress(timeline: Timeline, stepIndex: number): number {
  const { separated, held } = timeline.steps[stepIndex];
  return (separated + held) / 2;
}

/**
 * The parts a visitor can ask about while this step is shown, in the order of the data.
 * A step without own parts, such as a finale, offers everything taken off before it.
 */
export function explorableParts(layout: TeardownLayout, stepIndex: number): readonly string[] {
  const steps = Object.keys(layout.steps);
  const parts = Object.entries(layout.parts);
  const own = parts.filter(([, { step }]) => step === steps[stepIndex]);
  const shown = own.length ? own : parts.filter(([, { step }]) => steps.indexOf(step) < stepIndex);
  return shown.map(([id]) => id);
}

export function mixViews(a: CameraView, b: CameraView, t: number): CameraView {
  return {
    min: mixVec3(a.min, b.min, t),
    max: mixVec3(a.max, b.max, t),
    azimuth: mix(a.azimuth, b.azimuth, t),
    elevation: mix(a.elevation, b.elevation, t),
  };
}

function totalLength(layout: TeardownLayout): number {
  return Object.values(layout.steps).reduce((sum, step) => sum + step.length, 0);
}

function timeSteps(layout: TeardownLayout): readonly TimedStep[] {
  const screens = totalLength(layout);
  const entries = Object.entries(layout.steps);
  const usedSteps = new Set(Object.values(layout.parts).map((part) => part.step));
  let before = 0;
  return entries.map(([id, { length, turn = 0, view }], index) => {
    const start = before;
    before += length;
    const at = (share: number): number => (start + length * share) / screens;
    const isLast = index === entries.length - 1;
    return {
      id,
      from: at(0),
      separated: at(SEPARATED),
      held: isLast ? 1 : at(HELD),
      to: isLast ? 1 : at(1),
      turn,
      view,
      hasParts: usedSteps.has(id),
    };
  });
}

function checkMoves(partId: string, ownStep: string, pieces: readonly Piece[]): void {
  for (const { end, alsoMoves = [] } of pieces) {
    const used = [ownStep, ...alsoMoves.map((move) => move.step)];
    const repeated = used.find((step, index) => used.indexOf(step) !== index);
    if (repeated !== undefined) {
      throw new Error(`Part "${partId}" has a piece that moves twice in step "${repeated}".`);
    }
    for (const { during } of [end, ...alsoMoves]) {
      // Written so that NaN fails as well
      if (during && !(during[0] >= 0 && during[0] < during[1] && during[1] <= 1)) {
        throw new Error(`Part "${partId}" has an invalid \`during\`: ${during.join(' to ')}.`);
      }
    }
  }
}

function phaseAt(step: TimedStep, isLast: boolean, p: number): Phase {
  if (p < step.separated) {
    return 'separate';
  }
  return isLast || p < step.held ? 'hold' : 'move-on';
}

function poseAt({ start, legs }: TimedPiece, p: number): SolidPose {
  let pose = mixPoses(start, start, 0);
  for (const { from, to, end } of legs) {
    if (p <= from) {
      break;
    }
    const t = Math.min(1, (p - from) / (to - from));
    if (!end.via) {
      pose = mixPoses(pose, end, ease(t));
    } else if (t < 0.5) {
      pose = mixPoses(pose, end.via, ease(t * 2));
    } else {
      pose = mixPoses(mixPoses(pose, end.via, 1), end, ease(t * 2 - 1));
    }
  }
  return pose;
}

/** Mirrors at the plane z = 0, without a negative scale that would turn surfaces inside out. */
function mirrorPiece(piece: Piece): Piece {
  return {
    shapes: piece.shapes.map(mirrorShape),
    start: mirrorPose(piece.start),
    end: mirrorDestination(piece.end),
    alsoMoves: piece.alsoMoves?.map((move) => mirrorDestination(move)),
  };
}

export function mirrorShape(shape: Shape): Shape {
  const mirrored = mirrorPose(shape);
  if (mirrored.kind === 'skin') {
    const { net, flip } = mirrored;
    const rows = net.rows.map((row) => row.map(([x, y, z]): Vec3 => [x, y, -z]));
    return { ...mirrored, net: { ...net, rows }, flip: !flip };
  }
  if (mirrored.kind !== 'profile') {
    return mirrored;
  }
  const { twist, ends } = mirrored;
  return {
    ...mirrored,
    ...(twist && { twist: -twist }),
    ...(ends && { ends: [ends[1], ends[0]] }),
  };
}

function mirrorDestination<T extends Destination>(end: T): T {
  return { ...mirrorPose(end), ...(end.via && { via: mirrorPose(end.via) }) };
}

function mirrorPose<T extends Partial<Pose>>(pose: T): T {
  const { position, rotation } = pose;
  return {
    ...pose,
    ...(position && { position: [position[0], position[1], -position[2]] }),
    ...(rotation && { rotation: [-rotation[0], -rotation[1], rotation[2]] }),
  };
}

/** A left-out rotation stays as it was. */
function mixPoses(a: Pose, b: Pose, t: number): SolidPose {
  const rotation = a.rotation ?? ZERO;
  return {
    position: mixVec3(a.position, b.position, t),
    rotation: mixVec3(rotation, b.rotation ?? rotation, t),
  };
}

function mixVec3(a: Vec3, b: Vec3, t: number): Vec3 {
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
}

/** Ends exactly on `b`, without a rounding error. */
function mix(a: number, b: number, t: number): number {
  return t === 1 ? b : a + (b - a) * t;
}

function ease(t: number): number {
  return t * t * (3 - 2 * t);
}
