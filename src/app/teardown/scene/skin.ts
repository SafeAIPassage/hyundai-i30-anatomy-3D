import { BufferAttribute, BufferGeometry, ShapeUtils, Vector2 } from 'three';

import type { Point, Shape, Vec3 } from '../model/teardown';

type SkinShape = Extract<Shape, { readonly kind: 'skin' }>;
type Polygon = readonly Point[];
/** A corner: where it is, and which way the surface faces there. */
type Corner = readonly [Vec3, Vec3];

/**
 * A thin curved panel. The outline is cut along the lines of the net, and every point is then laid
 * on the smooth surface through it. Normals come from the surface, not from the triangles, so
 * neighbouring panels cut from one surface share one unbroken reflection.
 */
export function createSkin(shape: SkinShape, coarse: boolean): BufferGeometry {
  const { outline, holes = [], depth, flip = false } = shape;
  const [us, vs] = coarse ? shape.net.coarse : shape.net.lines;
  const place = surface(shape);

  const positions: number[] = [];
  const normals: number[] = [];
  const triangle = (corners: readonly Corner[], reverse: boolean): void => {
    const [a, b, c] = corners;
    for (const [p, n] of reverse !== flip ? [a, c, b] : [a, b, c]) {
      positions.push(...p);
      normals.push(...n);
    }
  };

  const rings = [outline, ...holes].map((ring, i) => {
    const ccw = ShapeUtils.area(ring.map(toVector)) > 0;
    return ccw === (i === 0) ? [...ring] : [...ring].reverse();
  });
  // The outline, divided wherever it crosses a line of the net
  const edges = rings.map((ring) =>
    ring.flatMap((a, i): Point[] => {
      const b = ring[(i + 1) % ring.length];
      const stops = [
        ...us.map((u) => (u - a[0]) / (b[0] - a[0])),
        ...vs.map((v) => (v - a[1]) / (b[1] - a[1])),
      ]
        .filter((t) => t > 1e-4 && t < 1 - 1e-4)
        .sort((x, y) => x - y);
      return [a, ...stops.map((t): Point => between(a, b, t))];
    }),
  );
  const both = (polygon: Polygon): void => {
    const corners = polygon.map(place);
    for (let i = 2; i < polygon.length; i++) {
      const front = [corners[0], corners[i - 1], corners[i]];
      triangle(front, false);
      if (!depth) continue;
      triangle(
        front.map(([p, n]): Corner => [inwards(p, n, depth), scale(n, -1)]),
        true,
      );
    }
  };

  // Cells the outline does not touch need only two triangles
  const cell = ([u, v]: Point): string =>
    `${us.findIndex((x) => x > u)},${vs.findIndex((x) => x > v)}`;
  const cut = new Set(
    edges.flatMap((ring) => ring.map((a, i) => cell(between(a, ring[(i + 1) % ring.length], 0.5)))),
  );
  const whole = new Map<string, readonly [from: Point, to: Point]>();
  for (let i = 1; i < us.length; i++) {
    for (let j = 1; j < vs.length; j++) {
      const middle: Point = [(us[i - 1] + us[i]) / 2, (vs[j - 1] + vs[j]) / 2];
      const inside = rings.reduce((odd, ring) => odd !== contains(ring, middle), false);
      if (inside && !cut.has(cell(middle))) {
        whole.set(cell(middle), [
          [us[i - 1], vs[j - 1]],
          [us[i], vs[j]],
        ]);
      }
    }
  }
  const corners: Point[] = [];
  const flat = rings.flat();
  const faces = ShapeUtils.triangulateShape(
    rings[0].map(toVector),
    rings.slice(1).map((ring) => ring.map(toVector)),
  );
  for (const face of faces) {
    let pieces: Polygon[] = [face.map((i) => flat[i])];
    for (const u of us) pieces = pieces.flatMap((piece) => split(piece, 0, u));
    for (const v of vs) pieces = pieces.flatMap((piece) => split(piece, 1, v));
    for (const piece of pieces) {
      if (!whole.has(cell(centre(piece)))) {
        both(piece);
        corners.push(...piece);
      }
    }
  }
  for (const [a, b] of whole.values()) {
    // A corner of a neighbour in the middle of a side is used here too, or a fine crack would show
    const on = (axis: 0 | 1, value: number, [from, to]: readonly [Point, Point]): Point[] => {
      const other = axis ? 0 : 1;
      const [start, end] = [from[other], to[other]];
      const along = (p: Point): number => (p[other] - start) / (end - start);
      const between = corners
        .filter((p) => Math.abs(p[axis] - value) < 1e-7 && along(p) > 1e-4 && along(p) < 1 - 1e-4)
        .sort((p, q) => along(p) - along(q))
        .filter((p, i, all) => !i || along(p) - along(all[i - 1]) > 1e-4);
      return [from, ...between];
    };
    const [c, d]: [Point, Point] = [
      [b[0], a[1]],
      [a[0], b[1]],
    ];
    const ring = [
      ...on(1, a[1], [a, c]),
      ...on(0, b[0], [c, b]),
      ...on(1, b[1], [b, d]),
      ...on(0, a[0], [d, a]),
    ];
    if (ring.length === 4) both(ring);
    else ring.forEach((p, i) => both([centre([a, b]), p, ring[(i + 1) % ring.length]]));
  }

  // The folded edge starts with the normal of the surface, so it catches light like a rounded one
  for (const points of depth ? edges : []) {
    const corners = points.map(place);
    corners.forEach(([pa, na], i) => {
      const [pb, nb] = corners[(i + 1) % corners.length];
      const across = cross(minus(pb, pa), na);
      if (Math.hypot(...across) < 1e-12) {
        return;
      }
      const side = scale(unit(across), flip ? -1 : 1);
      const inner: Corner[] = [
        [inwards(pa, na, depth), side],
        [inwards(pb, nb, depth), side],
      ];
      triangle([[pa, na], inner[0], inner[1]], false);
      triangle([[pa, na], inner[1], [pb, nb]], false);
    });
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  return geometry;
}

const centre = (polygon: Polygon): Point => [
  polygon.reduce((sum, p) => sum + p[0], 0) / polygon.length,
  polygon.reduce((sum, p) => sum + p[1], 0) / polygon.length,
];

function contains(ring: Polygon, [x, y]: Point): boolean {
  return ring.reduce((odd, [ax, ay], i) => {
    const [bx, by] = ring[(i + 1) % ring.length];
    return ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay) ? !odd : odd;
  }, false);
}

/** Cuts a convex polygon where `axis` has this value. */
function split(polygon: Polygon, axis: 0 | 1, value: number): Polygon[] {
  const d = polygon.map((p) => (Math.abs(p[axis] - value) < 1e-7 ? 0 : p[axis] - value));
  if (d.every((x) => x >= 0) || d.every((x) => x <= 0)) {
    return [polygon];
  }
  const sides: [Point[], Point[]] = [[], []];
  polygon.forEach((a, i) => {
    const j = (i + 1) % polygon.length;
    if (d[i] >= 0) sides[0].push(a);
    if (d[i] <= 0) sides[1].push(a);
    if (d[i] * d[j] < 0) {
      const p = between(a, polygon[j], d[i] / (d[i] - d[j]));
      sides[0].push(p);
      sides[1].push(p);
    }
  });
  return sides;
}

/** Position and normal for a point of the outline: a soft surface through all points of the net. */
function surface({ net, flip = false }: SkinShape): (p: Point) => Corner {
  const { lines, rows } = net;
  /** Which four lines count, how much each of them, and the same for the slope. */
  const weights = (
    t: number,
    at: readonly number[],
  ): { first: number; at: number[]; slope: number[] } => {
    const above = at.findIndex((x) => x > t);
    const i = Math.min(at.length - 2, Math.max(0, above < 0 ? at.length : above - 1));
    const h = at[i + 1] - at[i];
    const s = (t - at[i]) / h;
    // The lines are not evenly spaced, so the slope at a line leans towards its closer neighbour
    const before = i > 0 ? at[i] - at[i - 1] : h;
    const after = i < at.length - 2 ? at[i + 2] - at[i + 1] : h;
    const mix = (h00: number, h10: number, h01: number, h11: number): number[] => {
      const a = h10 / (before + h);
      const b = h11 / (h + after);
      return [
        (-a * h * h) / before,
        h00 + a * ((h * h) / before - before) - b * after,
        h01 + a * before + b * (after - (h * h) / after),
        (b * h * h) / after,
      ];
    };
    return {
      first: i - 1,
      at: mix((1 + 2 * s) * (1 - s) ** 2, s * (1 - s) ** 2, s * s * (3 - 2 * s), s * s * (s - 1)),
      slope: mix(6 * s * s - 6 * s, 1 - 4 * s + 3 * s * s, 6 * s - 6 * s * s, 3 * s * s - 2 * s),
    };
  };
  const inside = (i: number, count: number): number => Math.min(count - 1, Math.max(0, i));
  return ([u, v]) => {
    const a = weights(u, lines[0]);
    const b = weights(v, lines[1]);
    const sum = (wa: readonly number[], wb: readonly number[]): Vec3 => {
      const total: [number, number, number] = [0, 0, 0];
      wa.forEach((x, i) => {
        const row = rows[inside(a.first + i, rows.length)];
        wb.forEach((y, j) => {
          const p = row[inside(b.first + j, row.length)];
          total[0] += x * y * p[0];
          total[1] += x * y * p[1];
          total[2] += x * y * p[2];
        });
      });
      return total;
    };
    const normal = unit(cross(sum(a.slope, b.at), sum(a.at, b.slope)));
    return [sum(a.at, b.at), flip ? scale(normal, -1) : normal];
  };
}

const toVector = ([x, y]: Point): Vector2 => new Vector2(x, y);
const between = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const inwards = (p: Vec3, n: Vec3, depth: number): Vec3 => minus(p, scale(n, depth));
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Vec3): Vec3 => scale(a, 1 / Math.hypot(...a));
