import type {
  Destination,
  MaterialName,
  Piece,
  Point,
  Pose,
  Shape,
  StepLayout,
  TeardownLayout,
  Vec3,
} from '../teardown/model/teardown';

export const RAD = Math.PI / 180;
/** Points on a circle, in degrees; 0 points to +X, 90 up. */
export const arc = (
  cx: number,
  cy: number,
  r: number,
  from: number,
  to: number,
  parts = 18,
): Point[] =>
  Array.from({ length: parts + 1 }, (_, i) => {
    const a = (from + ((to - from) * i) / parts) * RAD;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
export const circle = (r: number, parts = 48, cx = 0, cy = 0): Point[] =>
  arc(cx, cy, r, 0, 360 - 360 / parts, parts - 1);
/** Cylinder along Z. `topRadius` is at the +Z end. */
export const rod = (
  material: MaterialName,
  position: Vec3,
  radius: number,
  length: number,
  topRadius = radius,
): Shape => ({
  kind: 'cylinder',
  material,
  position,
  radius,
  topRadius,
  length,
  rotation: [90, 0, 0],
});
/** Cylinder along Y, optionally turned. */
export const post = (
  material: MaterialName,
  position: Vec3,
  radius: number,
  length: number,
  rotation?: Vec3,
  topRadius = radius,
): Shape => ({
  kind: 'cylinder',
  material,
  position,
  radius,
  topRadius,
  length,
  ...(rotation && { rotation }),
});
export const block = (
  material: MaterialName,
  position: Vec3,
  size: Vec3,
  radius: number,
  rotation?: Vec3,
): Shape => ({
  kind: 'box',
  material,
  position,
  size,
  radius,
  ...(rotation && { rotation }),
});
/** Outline [x, y], from z1 to z2. */
export const along = (
  material: MaterialName,
  outline: readonly Point[],
  z1: number,
  z2: number,
  bevel = 0,
  holes: readonly (readonly Point[])[] = [],
): Shape => ({
  kind: 'profile',
  material,
  outline,
  holes,
  depth: z2 - z1,
  bevel,
  position: [0, 0, (z1 + z2) / 2],
});
/** Outline [x, z] seen from above, from y1 to y2. */
export const layer = (
  material: MaterialName,
  outline: readonly Point[],
  y1: number,
  y2: number,
  bevel = 0,
  holes: readonly (readonly Point[])[] = [],
): Shape => ({
  kind: 'profile',
  material,
  outline,
  holes,
  depth: y2 - y1,
  bevel,
  position: [0, (y1 + y2) / 2, 0],
  rotation: [90, 0, 0],
});
export const roundedRect = (halfX: number, halfY: number, r: number): Point[] => [
  ...arc(halfX - r, halfY - r, r, 0, 90, 6),
  ...arc(r - halfX, halfY - r, r, 90, 180, 6),
  ...arc(r - halfX, r - halfY, r, 180, 270, 6),
  ...arc(halfX - r, r - halfY, r, 270, 360, 6),
];
export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** Teeth around a circle. `turn` puts the middle of one tooth in that direction. */
export const toothed = (teeth: number, pitchRadius: number, turn = 0, fine = true): Point[] => {
  const m = (2 * pitchRadius) / teeth;
  const step = 360 / teeth;
  const profile = fine
    ? [
        [-0.37, -1.15],
        [-0.225, 0],
        [-0.11, 0.9],
        [0.11, 0.9],
        [0.225, 0],
        [0.37, -1.15],
      ]
    : [
        [-0.33, -1.15],
        [-0.12, 0.9],
        [0.12, 0.9],
        [0.33, -1.15],
      ];
  return Array.from({ length: teeth }, (_, i) => i * step + turn).flatMap((a) =>
    profile.map(([w, h]): Point => {
      const r = pitchRadius + h * m;
      return [r * Math.cos((a + w * step) * RAD), r * Math.sin((a + w * step) * RAD)];
    }),
  );
};
/** Hexagon, `r` to its corners. */
export const hex = (r: number, cx = 0, cy = 0): Point[] => circle(r, 6, cx, cy);
/** Moves an outline. */
export const shift = (points: readonly Point[], dx: number, dy: number): Point[] =>
  points.map(([x, y]) => [x + dx, y + dy]);

/** The tightest outline around some circles [x, y, radius], like a rubber band. */
export const hull = (circles: readonly Vec3[]): Point[] => {
  const points = circles
    .flatMap(([x, y, r]) => circle(r, 72, x, y))
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: readonly Point[]): Point[] => {
    const line: Point[] = [];
    for (const p of list) {
      while (line.length > 1) {
        const [a, b] = line.slice(-2);
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 1e-9) break;
        line.pop();
      }
      line.push(p);
    }
    return line.slice(0, -1);
  };
  return [...half(points), ...half([...points].reverse())];
};

/** Leaves out points that lie closer than `gap` to the line between their neighbours. */
export const simpler = (points: readonly Point[], gap: number): Point[] => {
  const reduce = (list: readonly Point[]): Point[] => {
    const [a, b] = [list[0], list[list.length - 1]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const off = list.map(
      ([x, y]) => Math.abs((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / l,
    );
    const far = off.indexOf(Math.max(...off));
    return off[far] <= gap
      ? [a, b]
      : [...reduce(list.slice(0, far + 1)).slice(0, -1), ...reduce(list.slice(far))];
  };
  const half = Math.floor(points.length / 2);
  return points.length < 5
    ? [...points]
    : [
        ...reduce(points.slice(0, half + 1)).slice(0, -1),
        ...reduce([...points.slice(half), points[0]]).slice(0, -1),
      ];
};

/** The same shape, `k` times as large. */
export const resize = (s: Shape, k: number): Shape => {
  const v = (p: Vec3): Vec3 => [p[0] * k, p[1] * k, p[2] * k];
  const line = (points: readonly Point[]): Point[] => points.map(([x, y]) => [x * k, y * k]);
  const at = s.position ? { position: v(s.position) } : {};
  switch (s.kind) {
    case 'box':
      return { ...s, ...at, size: v(s.size), radius: (s.radius ?? 0) * k };
    case 'cylinder':
      return {
        ...s,
        ...at,
        radius: s.radius * k,
        topRadius: (s.topRadius ?? s.radius) * k,
        length: s.length * k,
      };
    case 'ball':
      return { ...s, ...at, radius: s.radius * k };
    case 'skin':
      throw new Error('Skins are written in metres already');
    case 'ring':
      return { ...s, ...at, radius: s.radius * k, thickness: s.thickness * k };
    case 'coil':
      return {
        ...s,
        ...at,
        radius: s.radius * k,
        thickness: s.thickness * k,
        length: s.length * k,
      };
    case 'profile':
      return {
        ...s,
        ...at,
        outline: line(s.outline),
        holes: s.holes?.map(line),
        depth: s.depth * k,
        bevel: (s.bevel ?? 0) * k,
        ...(s.widths && { widths: s.widths.map(([x, share]): Point => [x * k, share]) }),
      };
  }
};

/**
 * These teardowns are written in real millimetres. The studio is made for something as large
 * as a car, so its light and shadows need them enlarged. `k` is studio units per millimetre.
 */
export const enlarge = <S extends string, P extends string>(
  layout: TeardownLayout<S, P>,
  k: number,
): TeardownLayout<S, P> => {
  const v = (p: Vec3): Vec3 => [p[0] * k, p[1] * k, p[2] * k];
  const pose = <T extends Pose>(p: T): T => ({ ...p, position: v(p.position) });
  const move = <T extends Destination>(d: T): T => ({
    ...pose(d),
    ...(d.via && { via: pose(d.via) }),
  });
  const shape = (s: Shape): Shape => resize(s, k);
  const piece = (p: Piece<S>): Piece<S> => ({
    ...p,
    shapes: p.shapes.map(shape),
    start: pose(p.start),
    end: move(p.end),
    alsoMoves: p.alsoMoves?.map(move),
  });
  const each = <T extends object>(object: T, change: (value: T[keyof T]) => T[keyof T]): T =>
    Object.fromEntries(Object.entries(object).map(([key, value]) => [key, change(value)])) as T;
  return {
    steps: each(layout.steps, (s: StepLayout) => ({
      ...s,
      view: { ...s.view, min: v(s.view.min), max: v(s.view.max) },
    })),
    parts: each(layout.parts, (p) => ({ ...p, pieces: p.pieces.map(piece) })),
  };
};
