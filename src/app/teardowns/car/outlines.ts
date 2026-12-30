import type { MaterialName, Point, Shape, Vec3 } from '../../teardown/model/teardown';
import { add } from '../shapes';

/** A soft curve through the given points. */
export const curve = (points: readonly Point[], parts = 5): Point[] =>
  points.flatMap((b, i) => {
    const c = points[i + 1];
    if (!c) return [b];
    const a = points[i - 1] ?? b;
    const d = points[i + 2] ?? c;
    const at = (k: 0 | 1, t: number) =>
      0.5 *
      (2 * b[k] +
        (c[k] - a[k]) * t +
        (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
        (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
    return Array.from({ length: parts }, (_, n): Point => [at(0, n / parts), at(1, n / parts)]);
  });

// Shape helpers: everything below is written in car coordinates

/** A cross-car panel written as a side outline. */
export const across = (
  material: MaterialName,
  outline: readonly Point[],
  depth: number,
  bevel: number,
  widths?: readonly Point[],
): Shape => ({
  kind: 'profile',
  material,
  outline,
  depth,
  bevel,
  ...(widths && { widths }),
});

export const box = (
  material: MaterialName,
  position: Vec3,
  size: Vec3,
  radius = 0.01,
  rotation?: Vec3,
): Shape => ({
  kind: 'box',
  material,
  position,
  size,
  radius,
  ...(rotation && { rotation }),
});

export const from = (centre: Vec3, shapes: readonly Shape[]): Shape[] =>
  shapes.map((s): Shape => ({
    ...s,
    position: add(s.position ?? [0, 0, 0], [-centre[0], -centre[1], -centre[2]]),
  }));
